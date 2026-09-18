"""HTML-таблиці й плеєри для ноутбука.

Аудіо вбудовується як base64-mp3, тому грає всюди: VSCode, JupyterLab, classic,
експортований HTML.
"""
from __future__ import annotations

import base64
import html as html_mod
from pathlib import Path

import numpy as np
from IPython.display import HTML, display

from . import store
from .audio import HAS_FFMPEG, hhmmss, mmss, to_mp3
from .studio import estimate
from .text import head_tail

_TABLE = 'style="border-collapse:collapse;font-family:system-ui" border="1" cellpadding="4"'


def player(cfg, path) -> str:
    """<audio> з вбудованим вмістом файлу."""
    path = Path(path)
    if not path.exists():
        return f'<span style="color:#c00">немає файлу {path.name}</span>'
    src, mime = path, "audio/wav"
    if HAS_FFMPEG:
        mp3 = cfg.preview_dir / (path.stem + ".mp3")
        if to_mp3(path, mp3, cfg.preview_bitrate) and mp3.stat().st_size > 0:
            src, mime = mp3, "audio/mpeg"
    b64 = base64.b64encode(src.read_bytes()).decode("ascii")
    return (f'<audio controls preload="metadata" style="width:260px;height:32px" '
            f'src="data:{mime};base64,{b64}"></audio>')


def show_plan(cfg, chunks: list) -> None:
    """Що вийде з нарізки — до того, як витрачати GPU."""
    e = estimate(cfg, chunks)
    # Короткий чанк — головна причина «чанки звучать по-різному»: на 20-секундних
    # заміряно розкид темпу ±15% і 4.8 dB по true peak. Найчастіше це зайвий `---`.
    short = [c for c in chunks if c.chars / cfg.chars_per_sec < cfg.min_chunk_sec]
    warn = (f'<p style="font-family:system-ui;color:#a60">⚠️ Коротші за '
            f'{cfg.min_chunk_sec:.0f} c: {", ".join(f"#{c.id:04d}" for c in short)} — '
            f'кожен стик це перезапуск подачі. Прибери зайві <code>'
            f'{html_mod.escape(cfg.split_marker)}</code>, лиши їх лише на смислових '
            f'переходах.</p>') if short else ""
    rows = "".join(
        f'<tr><td>{c.id:04d}{" ¶" if c.para_break else ""}</td>'
        f'<td style="text-align:right">{c.chars}</td>'
        f'<td style="text-align:right">{mmss(c.chars / cfg.chars_per_sec)}</td>'
        f'<td style="font-size:12px;max-width:640px">{html_mod.escape(head_tail(c.text))}</td>'
        f'</tr>' for c in chunks)
    display(HTML(
        f'<p style="font-family:system-ui"><b>{e["chunks"]} чанків</b>, {e["chars"]} символів, '
        f'{sum(1 for c in chunks if c.para_break)} абзаців<br>'
        f'тривалість ≈ <b>{mmss(e["total"])}</b> (мовлення {e["speech"] / 60:.1f} хв + '
        f'паузи {e["pauses"]:.0f} c) при {cfg.chars_per_sec:.1f} симв/с<br>'
        f'генерація ≈ {e["gen_sec"] / 60:.0f} хв — {e["chunks"]} проходів моделі</p>'
        + warn +
        f'<table {_TABLE}><thead><tr><th>#</th><th>симв.</th><th>~трив.</th>'
        f'<th style="text-align:left">текст</th></tr></thead><tbody>{rows}</tbody></table>'))


def _context_label(m: dict) -> str:
    ctx = m.get("context") or dict(source="anchor")
    src = ctx.get("source", "anchor")
    if src == "anchor":
        return "⚠️ anchor" if ctx.get("fallback") else "anchor"
    return f'←{src}<br>{ctx.get("tail_sec", "?")} c'


def show_chunks(cfg, chunks: list, players: bool = True,
                only_problems: bool = False) -> None:
    """Таблиця фрагментів: тривалість, similarity з anchor, джерело контексту, плеєр."""
    rows, sims, total = [], [], 0.0
    for c in chunks:
        m = store.read_meta(cfg, c.id)
        if m is None:
            if not only_problems:
                rows.append(f'<tr style="background:#fff6f6"><td>{c.id:04d}</td>'
                            f'<td colspan="5" style="color:#a00">не згенеровано</td>'
                            f'<td style="font-size:12px">{html_mod.escape(c.text[:110])}…</td></tr>')
            continue
        if only_problems and not m.get("problems"):
            continue
        total += m["duration"]
        sims.append(m["similarity"])
        status = "⚠️ " + ", ".join(m["problems"]) if m["problems"] else "✅"
        color = "#0a0" if m["similarity"] >= cfg.sim_threshold else "#c00"
        cell = player(cfg, cfg.chunk_paths(c.id)[0]) if players \
            else f'<code>{cfg.chunk_paths(c.id)[0].name}</code>'
        st = m.get("pitch_st")
        pitch = ("—" if st is None
                 else f'<span style="color:'
                      f'{"#0a0" if abs(st) <= cfg.max_pitch_drift_st else "#c00"}">'
                      f'{st:+.1f}</span>')
        rows.append(
            f'<tr style="background:{"#fffaf0" if m["problems"] else ""}">'
            f'<td>{m["id"]:04d}{" ¶" if m["para_break"] else ""}</td>'
            f'<td style="text-align:right">{mmss(m["duration"])}</td>'
            f'<td style="text-align:right;color:{color}"><b>{m["similarity"]:.3f}</b></td>'
            f'<td style="text-align:right">{pitch}</td>'
            f'<td style="text-align:right">{m["ratio"]:.2f}</td>'
            f'<td style="font-size:11px">{_context_label(m)}</td>'
            f'<td>{cell}</td>'
            f'<td style="font-size:12px;max-width:520px">{html_mod.escape(head_tail(m["text"]))}'
            f'<div style="color:#888">{status}</div></td></tr>')
    done = sum(1 for c in chunks if store.read_meta(cfg, c.id))
    display(HTML(
        f'<p style="font-family:system-ui"><b>{cfg.project_name}</b> · голос '
        f'<b>{cfg.voice_name}</b> · готово {done}/{len(chunks)} · сумарно {hhmmss(total)}'
        + (f' · similarity: сер. {np.mean(sims):.3f}, мін. {min(sims):.3f}' if sims else '')
        + f'<br><code>{cfg.chunk_dir}</code></p>'
        f'<table {_TABLE}><thead><tr><th>#</th><th>трив.</th><th>sim</th><th>тон</th>'
        f'<th>ratio</th><th>контекст</th><th>прослухати</th>'
        f'<th style="text-align:left">текст / статус</th></tr></thead>'
        f'<tbody>{"".join(rows)}</tbody></table>'
        f'<p style="font-family:system-ui;font-size:12px;color:#666">'
        f'sim — схожість голосу з anchor (≥{cfg.sim_threshold:.2f} добре). '
        f'тон — висота відносно anchor у півтонах (норма ±{cfg.max_pitch_drift_st:g}); '
        f'sim до висоти майже сліпа, тому це окрема колонка. '
        f'ratio — фактична/очікувана тривалість. ¶ — кінець абзацу. '
        f'контекст: <code>←N</code> = хвіст чанка N, <code>anchor</code> = з нуля, '
        f'<code>⚠️ anchor</code> = відкат. Переробити: <code>studio.regen(N, chunks)</code>.</p>'))
