"""Текст: нормалізація вимови, речення, нарізка сценарію на чанки."""
from __future__ import annotations

import hashlib
import math
import re
from dataclasses import dataclass

# Заміни для термінів. Ключ шукається як ціле слово (з урахуванням регістру).
# Мета — щоб модель читала термін однаково у КОЖНОМУ чанку.
PRONUNCIATION = {
    "CI/CD": "C I C D",
    "CI": "C I",
    "CD": "C D",
    "k8s": "Kubernetes",
    "K8s": "Kubernetes",
    "kubectl": "cube control",
    "IaC": "infrastructure as code",
    "YAML": "yamel",
    "JSON": "jason",
    "SQL": "sequel",
    "PostgreSQL": "post gres Q L",
    "nginx": "engine X",
    "PyTorch": "pie torch",
    "MLOps": "M L Ops",
    "DevOps": "dev ops",
    "LLM": "L L M",
    "LLMs": "L L Ms",
    "GPU": "G P U",
    "GPUs": "G P Us",
    "CPU": "C P U",
    "API": "A P I",
    "APIs": "A P Is",
    "CLI": "C L I",
    "SDK": "S D K",
    "AWS": "A W S",
    "S3": "S three",
    "EC2": "E C two",
    "PR": "pull request",
    "PRs": "pull requests",
    "repo": "repository",
    "repos": "repositories",
    "env": "environment",
    "regex": "reg ex",
    "e.g.": "for example,",
    "i.e.": "that is,",
    "etc.": "and so on.",
    "vs.": "versus",
    "&": "and",
    "%": " percent",
}

# Скорочення, після яких точка НЕ означає кінець речення
_ABBREV = ["Mr", "Mrs", "Ms", "Dr", "Prof", "Inc", "Ltd", "Fig", "No", "vs",
           "approx", "min", "max", "sec", "e.g", "i.e", "etc", "a.m", "p.m", "U.S"]

# Пара «як пишеться | як читається»: `{GPT-5.5|G P T five point five}`. Голосу — права
# половина, субтитрам — ліва. Той самий шаблон — `SpeechPairs` у `packages/contracts`.
_SPEECH_PAIR = re.compile(r"\{([^{}|\n]+)\|([^{}|\n]+)\}")

_SMART = {"’": "'", "‘": "'", "“": '"', "”": '"',
          "—": " - ", "–": " - ", "…": "...", " ": " "}


def sha1(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:16]


def spoken(text: str) -> str:
    """Від кожної пари — те, що читає голос."""
    return _SPEECH_PAIR.sub(lambda m: m.group(2).strip(), text)


@dataclass
class Chunk:
    """Один фрагмент озвучки: текст + детермінований seed."""
    id: int
    text: str
    chars: int
    para_break: bool          # чанк закінчує абзац → довша пауза при склейці
    seed: int


def normalize_text(text: str, pronunciation: dict = None) -> str:
    """Пари → вимова, «розумна» пунктуація геть, далі словник вимови."""
    t = spoken(text.replace("\r\n", "\n").replace("\r", "\n"))
    for a, b in _SMART.items():
        t = t.replace(a, b)
    # Тире, набране дефісами. Маркер секцій уже вирізаний у build_chunks, тож сюди
    # доходять лише ті, що всередині рядка — це тире, а не розділювач.
    t = re.sub(r"-{2,}", " - ", t)
    table = PRONUNCIATION if pronunciation is None else pronunciation
    for key in sorted(table, key=len, reverse=True):   # довші першими: "CI/CD" ≠ "CI"
        pat = r"\b" + re.escape(key) + r"\b" if key.isalnum() else re.escape(key)
        t = re.sub(pat, table[key].replace("\\", r"\\"), t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" *\n *", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()


def split_sentences(paragraph: str) -> list:
    p = paragraph.strip()
    if not p:
        return []
    for a in _ABBREV:                                  # захист скорочень
        p = p.replace(a + ".", a + "\x00")
    parts = re.split(r"(?<=[.!?])[\"')\]]?\s+", p)
    return [s.replace("\x00", ".").strip() for s in parts if s.strip()]


def _section_re(marker: str) -> "re.Pattern":
    """Маркер секції — це окремий РЯДОК, порожні рядки навколо не обов'язкові.

    Раніше він шукався серед абзаців, тому `текст\\n---\\nтекст` не спрацьовував, а сам
    `---` мовчки їхав у текст на озвучку. Довша риска теж приймається — і в «----»,
    і в «<---->»: людина й модель пишуть розділювач на око, а не рахують символи.
    Саме так «<---->» від моделі колись злив увесь сценарій в одну секцію, а сам
    роздільник поїхав в озвучку як «< - >». Той самий допуск — у TypeScript
    (`SCRIPT_BLOCK_SPLIT` у `packages/contracts`): блоки там мають збігатися з секціями тут.
    """
    # Кожен повтор символу (риски) може бути довшим; решта — буква в букву.
    body = "".join(re.escape(run[0]) + ("{" + str(len(run)) + ",}" if len(run) > 1 else "")
                   for run in (m.group() for m in re.finditer(r"(.)\1*", marker)))
    return re.compile(rf"(?m)^[ \t]*{body}[ \t]*$")


def _split_long(sentence: str, limit: int) -> list:
    """Ріже надто довге речення по комах/двокрапках, не по словах."""
    if len(sentence) <= limit:
        return [sentence]
    pieces, buf = [], ""
    for part in re.split(r"(?<=[,;:])\s+", sentence):
        cand = (buf + " " + part).strip()
        if buf and len(cand) > limit:
            pieces.append(buf)
            buf = part
        else:
            buf = cand
    if buf:
        pieces.append(buf)
    return pieces


def _pack(units: list, aim: float, max_chars: int) -> list:
    """Складає одиниці у групи ~aim символів, ніколи не перевищуючи max_chars."""
    groups, buf = [], []
    for u in units:
        buf_len = sum(len(x) for x in buf) + max(len(buf) - 1, 0)
        cand_len = sum(len(x) for x in buf) + len(buf) + len(u)      # +роздільники
        if buf and (cand_len > max_chars or abs(cand_len - aim) > abs(buf_len - aim)):
            groups.append(buf)
            buf = [u]
        else:
            buf.append(u)
    if buf:
        groups.append(buf)
    return groups


def tail_sentences(text: str, sec: float, sec_per_char: float) -> str:
    """Речення з КІНЦЯ чанка, поки оцінена тривалість не досягне sec.

    Речення, а не N символів: `ref_text` для ICL мусить бути осмисленим фрагментом,
    а межа речення — це ще й пауза, яку легко знайти в аудіо (див. audio.tail_audio).
    """
    out, total = [], 0.0
    for s in reversed(split_sentences(text)):
        # +1 символ на пробіл-роздільник: міряємо саме той рядок, який повернемо
        cand = total + (len(s) + (1 if out else 0)) * sec_per_char
        # Беремо суфікс, НАЙБЛИЖЧИЙ до цілі. Правило «перший, що перевищив» ламається
        # на довгому реченні: хвіст стрибав з <12 c одразу на 20 c і вилітав за межу.
        if out and abs(cand - sec) > abs(total - sec):
            break
        out.insert(0, s)
        total = cand
    return " ".join(out)


def build_chunks(script: str, *, target_chars: int, max_chars: int, min_chars: int,
                 hard_chars: int, marker: str, seed: int,
                 pronunciation: dict = None) -> list:
    """Текст → чанки по 2-2.5 хв. Стик між чанками завжди падає на межу абзацу.

    Чанк складається з ЦІЛИХ абзаців. Абзац ріжеться на речення, тільки якщо він сам
    не влазить у max_chars. Рядок `marker` («---») задає межу секції: там стик буде
    обов'язково, і сусідні секції не зливаються — так шви опиняються на смислових
    переходах, де пауза доречна за змістом.

    Абзаци ВСЕРЕДИНІ чанка з'єднуються пробілом: паузу між ними робить сама модель
    (природніше), а керовані паузи лишаються тільки на стиках.
    """
    # Спершу розмітка, потім нормалізація тексту: інакше `---` встигає перетворитись
    # на тире й перестає бути маркером.
    script = script.replace("\r\n", "\n").replace("\r", "\n")
    sections = []
    for part in _section_re(marker).split(script):
        part = normalize_text(part, pronunciation)
        paras = [p.strip() for p in part.split("\n\n") if p.strip()]
        if paras:
            sections.append(paras)

    chunks: list = []
    for paras in sections:
        units, ends = [], []                    # ends[i] — чи це кінець абзацу
        for para in paras:
            pieces = []
            for s in split_sentences(para.replace("\n", " ")):
                pieces.extend(_split_long(s, hard_chars))
            for i, p in enumerate(pieces):
                units.append(p)
                ends.append(i == len(pieces) - 1)
        total = sum(len(u) for u in units) + len(units) - 1
        n = max(math.ceil(total / max_chars), round(total / target_chars) or 1)
        groups = _pack(units, total / n, max_chars)
        if len(groups) > 1:                     # надто короткий хвіст — до сусіда
            tail, prev = " ".join(groups[-1]), " ".join(groups[-2])
            if len(tail) < min_chars and len(prev) + len(tail) + 1 <= max_chars:
                # Не `groups[-2] += groups.pop()`: індекс -2 береться ДО pop, а
                # присвоєння — ПІСЛЯ, тож склеєна група лягала на чуже місце й
                # дублювалась (а з двох груп — IndexError на присвоєнні).
                last = groups.pop()
                groups[-1].extend(last)
        pos = 0
        for g in groups:
            pos += len(g)
            body = " ".join(g)
            cid = len(chunks) + 1
            chunks.append(Chunk(id=cid, text=body, chars=len(body),
                                para_break=ends[pos - 1], seed=int(seed) + cid * 17))
    return chunks


def tail_pause(text: str, para_break: bool, *, sentence: float, clause: float,
               paragraph: float) -> float:
    """Пауза ПІСЛЯ фрагмента. Одне правило і для оцінки тривалості, і для склейки."""
    if para_break:
        return paragraph
    t = text.rstrip()
    if t.endswith((",", ";", ":", "-")):
        return clause
    return sentence


def head_tail(text: str, head: int = 170, tail: int = 120) -> str:
    """Початок і кінець довгого тексту — для таблиць. Кінець важливий: там стик."""
    t = " ".join(text.split())
    if len(t) <= head + tail + 5:
        return t
    return f"{t[:head]} […] {t[-tail:]}"
