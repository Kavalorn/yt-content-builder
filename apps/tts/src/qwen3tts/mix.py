"""Склейка фрагментів у фінальний файл + timeline.csv (+ опційна зміна темпу)."""
from __future__ import annotations

import time
from pathlib import Path

import numpy as np

from . import store
from .audio import SR, dur, hhmmss, load_wav, report_loudness, save_wav, to_mp3
from .text import tail_pause


def gap_after(cfg, chunk, next_meta) -> float:
    """Пауза після чанка. Наступний згенерований як його продовження → коротша пауза,
    інакше «безшовний» стик звучить як обрив.

    Одне джерело правди про таймлайн: цим же користується timing.py, щоб часові мітки
    слів збігалися з фінальним файлом до семпла."""
    if next_meta and (next_meta.get("context") or {}).get("source", "anchor") != "anchor":
        return cfg.pause_rolling
    return tail_pause(chunk.text, chunk.para_break, sentence=cfg.pause_sentence,
                      clause=cfg.pause_clause, paragraph=cfg.pause_paragraph)


def assemble(cfg, chunks: list, name: str = None, make_mp3: bool = True) -> Path:
    """Фрагменти з диска → final/<name>.wav + .mp3 + timeline.csv.

    Склейка НІЧОГО не обробляє: семпли чанків лягають у фінал байт у байт, між ними —
    тиша. Фінал звучить рівно так, як звучать фрагменти (-23 LUFS, вирівняні ще при
    генерації). Гучність тут лише міряється й друкується.
    """
    name = name or cfg.project_name
    metas = store.read_all(cfg, chunks)
    missing = [c.id for c, m in zip(chunks, metas) if m is None]
    if missing:
        print(f"⚠️  Немає {len(missing)} чанків: {missing[:20]}"
              f"{'…' if len(missing) > 20 else ''} — склейка йде тільки з наявних.")

    pieces, timeline, cursor = [], [], 0.0
    for i, (c, m) in enumerate(zip(chunks, metas)):
        if m is None:
            continue
        x = load_wav(cfg.chunk_paths(c.id)[0])
        pieces.append(x)
        timeline.append(dict(id=c.id, start=cursor, end=cursor + dur(x),
                             similarity=m["similarity"], text=c.text))
        cursor += dur(x)
        if i < len(chunks) - 1:
            gap = gap_after(cfg, c, metas[i + 1])
            pieces.append(np.zeros(int(SR * gap), dtype=np.float32))
            cursor += gap
    if not pieces:
        raise RuntimeError("Немає жодного готового чанка.")

    final = np.concatenate(pieces)
    wav_path = cfg.final_dir / f"{name}.wav"
    save_wav(wav_path, final)

    csv_path = cfg.final_dir / "timeline.csv"
    with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
        f.write("id,start,end,start_hhmmss,end_hhmmss,similarity,text\n")
        for t in timeline:
            safe = t["text"].replace('"', "'")
            f.write(f'{t["id"]},{t["start"]:.3f},{t["end"]:.3f},'
                    f'{hhmmss(t["start"])},{hhmmss(t["end"])},{t["similarity"]:.4f},"{safe}"\n')

    mp3_path = cfg.final_dir / f"{name}.mp3"
    if make_mp3:
        to_mp3(wav_path, mp3_path, cfg.mp3_bitrate)

    sims = [t["similarity"] for t in timeline]
    rep = report_loudness(wav_path)
    print(f"Фрагментів : {len(timeline)}")
    print(f"Тривалість : {hhmmss(dur(final))}")
    print(f"Гучність   : {rep['lufs']:.1f} LUFS | true peak {rep['true_peak']:.1f} dBTP "
          f"(як у чанках, {cfg.chunk_lufs:g} LUFS — склейка не обробляє)")
    if "ffmpeg_lufs" in rep:
        print(f"             перевірка ffmpeg: {rep['ffmpeg_lufs']:.1f} LUFS | "
              f"{rep['ffmpeg_true_peak']:.1f} dBTP | LRA {rep.get('ffmpeg_lra', 0):.1f} LU")
    print(f"             кліпнутих відліків {np.mean(np.abs(final) >= 0.999) * 100:.3f}%")
    print(f"Голос      : similarity сер. {np.mean(sims):.3f}, мін. {min(sims):.3f} "
          f"(поріг {cfg.sim_threshold})")
    print(f"wav : {wav_path}")
    if mp3_path.exists():
        print(f"mp3 : {mp3_path}")
    print(f"csv : {csv_path}")
    return wav_path


def time_stretch(cfg, wav_path, tempo: float) -> Path:
    """Темп без зміни тону (pyrubberband). Застосовувати до ФІНАЛЬНОГО файлу,
    щоб темп був однаковий по всьому відео. <1 повільніше, >1 швидше.

    Гучність не чіпається — на виході той самий рівень, що й на вході.
    """
    import pyrubberband as pyrb

    wav_path = Path(wav_path)
    src = load_wav(wav_path)
    t0 = time.perf_counter()
    out_x = pyrb.time_stretch(src, SR, tempo)
    out = cfg.final_dir / f"{wav_path.stem}_tempo{tempo:g}.wav"
    save_wav(out, out_x)
    to_mp3(out, out.with_suffix(".mp3"), cfg.mp3_bitrate)
    print(f"{hhmmss(dur(src))} → {hhmmss(dur(out_x))} за {time.perf_counter() - t0:.1f} c")
    print("Файл:", out)
    return out
