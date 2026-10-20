"""Дані застосунку для експериментів — зі знімка бази, а не з живої.

Жива база (`yt-content-builder.sqlite` у корені репозиторію) працює під
сервером у режимі WAL. Знімок знімається штатним `backup` SQLite з
з'єднання лише на читання: це узгоджена копія, і експеримент нічого не
пише в робочу базу.

Знімок лежить у теці експерименту (`data/`, поза git) і лишається, доки його
не перезняти: експеримент завжди повторюється на тих самих даних.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from urllib.parse import urlparse

import numpy as np
import pandas as pd

# experiments/01_story_fit/lib/data.py → корінь репозиторію.
ROOT = Path(__file__).resolve().parents[3]
LIVE_DB = ROOT / "yt-content-builder.sqlite"

DAY_MS = 86_400_000


def snapshot(folder: Path, refresh: bool = False) -> Path:
    """Знімок робочої бази в теку експерименту; є — той самий, щоб прогони були відтворювані."""
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / "snapshot.sqlite"
    if target.exists() and not refresh:
        return target
    source = sqlite3.connect(f"file:{LIVE_DB.as_posix()}?mode=ro", uri=True)
    copy = sqlite3.connect(target)
    with copy:
        source.backup(copy)
    source.close()
    copy.close()
    return target


def snapshot_time(path: Path) -> int:
    """Коли знято знімок, мілісекундами: «зараз» для віку відео й статей."""
    return int(path.stat().st_mtime * 1000)


def connect(path: Path) -> sqlite3.Connection:
    return sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True)


def domain(url: str | None) -> str:
    host = urlparse(url or "").hostname or ""
    return host.removeprefix("www.")


_STORY_COLUMNS = """
    s.id, s.source_id AS source, src.kind, s.title, s.url, s.discussion,
    s.published_at, s.first_seen
"""


def labeled_stories(conn: sqlite3.Connection, owner: str) -> pd.DataFrame:
    """
    Статті з оцінкою «під канал» від великої моделі. `viral` і `access` — з
    того самого виклику: лише для довідки, ознаками вони бути не можуть.
    """
    return pd.read_sql_query(
        f"""
        SELECT {_STORY_COLUMNS}, f.score AS fit, f.viral, f.access
        FROM news_fits f
        JOIN news_stories s ON s.id = f.story_id
        JOIN news_sources src ON src.id = s.source_id
        WHERE f.owner = ?
        """,
        conn,
        params=(owner,),
    )


def stories_from_jobs(conn: sqlite3.Connection, owner: str) -> pd.DataFrame:
    """Статті, які стоять у джерелах задач каналу, — з них зроблено відео."""
    urls: set[str] = set()
    for (raw,) in conn.execute("SELECT refs_json FROM jobs WHERE channel_id = ? OR channel_id IS NULL", (owner,)):
        try:
            urls.update(ref["url"] for ref in json.loads(raw or "[]") if ref.get("url"))
        except (ValueError, TypeError):
            continue
    if not urls:
        return pd.DataFrame(columns=["id", "source", "kind", "title", "url", "discussion", "published_at", "first_seen", "fit"])
    marks = ",".join("?" * len(urls))
    return pd.read_sql_query(
        f"""
        SELECT {_STORY_COLUMNS}, NULL AS fit
        FROM news_stories s JOIN news_sources src ON src.id = s.source_id
        WHERE s.url IN ({marks})
        """,
        conn,
        params=tuple(urls),
    )


def recent_stories(conn: sqlite3.Connection, owner: str, since: int) -> pd.DataFrame:
    """Свіжі статті з джерел каналу — без оглядки на оцінку."""
    return pd.read_sql_query(
        f"""
        SELECT {_STORY_COLUMNS}
        FROM news_stories s
        JOIN news_sources src ON src.id = s.source_id
        JOIN news_follows nf ON nf.source_id = s.source_id AND nf.owner = ?
        WHERE s.first_seen >= ?
        """,
        conn,
        params=(owner, since),
    )


def own_videos(conn: sqlite3.Connection, owner: str, now: int) -> pd.DataFrame:
    """
    Власні відео каналу з темпом — переглядів за добу життя — проти медіани
    каналу. Як на сторінці аналітики, лише простіше: тут треба знати не точне
    число, а котрі відео вистрілили й котрі провалились. Наймолодші (до тижня)
    до жодних не зараховуються — темп у них ще не устоявся.
    """
    df = pd.read_sql_query(
        "SELECT id, title, views, published_at FROM channel_videos WHERE channel_id = ?",
        conn,
        params=(owner,),
    )
    df["age_days"] = (now - df.published_at) / DAY_MS
    df["per_day"] = df.views / df.age_days.clip(lower=1)
    mature = df.age_days >= 7
    pace = df.per_day[mature].median() if mature.any() else np.nan
    df["outlier"] = df.per_day / pace
    df["top"] = mature & (df.outlier >= df.outlier[mature].quantile(0.75)) if mature.any() else False
    df["flop"] = mature & (df.outlier <= df.outlier[mature].quantile(0.25)) if mature.any() else False
    return df


def niche_videos(conn: sqlite3.Connection, owner: str, now: int, min_outlier: float = 3.0) -> pd.DataFrame:
    """Відео каналів ніші, що набрали незвично багато для свого автора."""
    df = pd.read_sql_query(
        """
        SELECT v.id, v.title, v.views, v.published_at, c.median
        FROM trend_videos v
        JOIN trend_channels c ON c.id = v.channel_id
        JOIN trend_follows tf ON tf.channel_id = v.channel_id AND tf.owner = ?
        WHERE c.median IS NOT NULL AND c.median > 0
        """,
        conn,
        params=(owner,),
    )
    df["outlier"] = df["views"] / df["median"]
    df["age_days"] = (now - df.published_at) / DAY_MS
    return df[df.outlier >= min_outlier].reset_index(drop=True)


def interest_topics(conn: sqlite3.Connection, owner: str) -> list[str]:
    return [row[0] for row in conn.execute("SELECT title FROM interest_topics WHERE owner = ?", (owner,))]


def channel_niche(conn: sqlite3.Connection, owner: str) -> str | None:
    row = conn.execute("SELECT niche FROM youtube_channels WHERE id = ?", (owner,)).fetchone()
    return (row[0] or "").strip() or None if row else None
