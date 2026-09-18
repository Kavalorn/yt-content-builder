"""TOON — компактна серіалізація під згодовування LLM.

Замість JSON з повторенням ключів у кожному об'єкті — таблиця: ключі один раз у
заголовку, далі рядки значень. На списку з тисяч слів це втричі менше токенів.

    words[3]{start,end,word}:
      0,0.42,Hello
      0.46,0.81,there
      0.9,1.34,friend

Підтримується рівно те, що треба тут: словник, скаляри, список однорідних словників
(таблиця) і список скалярів. Неоднорідний список — помилка, а не мовчазний JSON.
"""
from __future__ import annotations

INDENT = "  "
_NEED_QUOTE = set(',":\n')


def _num(v, nd: int) -> str:
    """Число без хвостових нулів: 12.40 → 12.4, 3.00 → 3."""
    return f"{round(float(v), nd):g}"


def _scalar(v, nd: int) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        return _num(v, nd)
    s = str(v)
    if s == "" or s != s.strip() or any(c in _NEED_QUOTE for c in s):
        return '"' + s.replace('\\', '\\\\').replace('"', '\\"').replace("\n", "\\n") + '"'
    return s


def _is_table(v) -> bool:
    return (isinstance(v, list) and v and all(isinstance(x, dict) for x in v)
            and all(list(x.keys()) == list(v[0].keys()) for x in v))


def dumps(data: dict, *, decimals: int = 2, _level: int = 0) -> str:
    """Словник → TOON. Вкладені словники й таблиці — рекурсивно."""
    pad = INDENT * _level
    out = []
    for key, v in data.items():
        if isinstance(v, dict):
            out.append(f"{pad}{key}:")
            out.append(dumps(v, decimals=decimals, _level=_level + 1))
        elif _is_table(v):
            fields = list(v[0].keys())
            out.append(f"{pad}{key}[{len(v)}]{{{','.join(map(str, fields))}}}:")
            for row in v:
                cells = [_scalar(row[f], decimals) for f in fields]
                out.append(INDENT * (_level + 1) + ",".join(cells))
        elif isinstance(v, list):
            if any(isinstance(x, (dict, list)) for x in v):
                raise TypeError(f"{key}: неоднорідний список — TOON так не вміє")
            out.append(f"{pad}{key}[{len(v)}]: "
                       + ",".join(_scalar(x, decimals) for x in v))
        else:
            out.append(f"{pad}{key}: {_scalar(v, decimals)}")
    return "\n".join(out)
