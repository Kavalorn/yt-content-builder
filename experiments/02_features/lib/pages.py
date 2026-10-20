"""Опис сторінки статті — заголовок і meta-опис, без жодної моделі.

Назва в стрічці часто коротка й незрозуміла («The Brain Sandwich», «Tiny Little
Office»). Сама сторінка зазвичай має опис для прев'ю (`og:description`,
`description`) — пару речень про суть. Застосунок і так уміє читати сторінки
статей (читач для «коротко»), тож у роботі цей сигнал дістається без моделі —
одним запитом на статтю.

Прочитане кладеться в кеш у `data/`: повторний прогін нічого не качає.
"""

from __future__ import annotations

import html
import ipaddress
import json
import re
import socket
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
MAX_BYTES = 400_000
DESCRIPTION_MAX = 400

_META = re.compile(
    r"<meta\s[^>]*?(?:property|name)\s*=\s*[\"'](?:og:description|description|twitter:description)[\"'][^>]*?>",
    re.I | re.S,
)
_CONTENT = re.compile(r"content\s*=\s*([\"'])(.*?)\1", re.I | re.S)
_PARAGRAPH = re.compile(r"<p[^>]*>(.*?)</p>", re.I | re.S)
_TAGS = re.compile(r"<[^>]+>")


def _public(url: str) -> bool:
    """Лише звичайні адреси інтернету: ні локальної мережі, ні самої машини."""
    host = urlparse(url).hostname
    if not host or urlparse(url).scheme not in ("http", "https"):
        return False
    try:
        for info in socket.getaddrinfo(host, None):
            address = ipaddress.ip_address(info[4][0])
            if address.is_private or address.is_loopback or address.is_link_local or address.is_reserved:
                return False
    except (socket.gaierror, ValueError):
        return False
    return True


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(_TAGS.sub(" ", text))).strip()


def describe(page: str) -> str:
    """Опис для прев'ю, а нема — перший змістовний абзац."""
    for tag in _META.findall(page):
        match = _CONTENT.search(tag)
        if match and len(_clean(match.group(2))) >= 30:
            return _clean(match.group(2))[:DESCRIPTION_MAX]
    for paragraph in _PARAGRAPH.findall(page):
        text = _clean(paragraph)
        if len(text) >= 80:
            return text[:DESCRIPTION_MAX]
    return ""


def _fetch(url: str, timeout: float) -> str:
    if not _public(url):
        return ""
    try:
        with urlopen(Request(url, headers={"User-Agent": UA, "Accept": "text/html"}), timeout=timeout) as res:
            if "html" not in (res.headers.get("content-type") or ""):
                return ""
            raw = res.read(MAX_BYTES)
            charset = res.headers.get_content_charset() or "utf-8"
        return describe(raw.decode(charset, errors="replace"))
    except Exception:  # мертва сторінка, стіна оплати, заборона — опису просто немає
        return ""


def descriptions(urls: list[str], cache: Path, workers: int = 12, timeout: float = 10.0) -> dict[str, str]:
    """Опис кожної адреси; невдале читання — порожній рядок, і в кеші теж (вдруге не смикаємо)."""
    known: dict[str, str] = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else {}
    missing = sorted({u for u in urls if u and u not in known})
    if missing:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            for url, text in zip(missing, pool.map(lambda u: _fetch(u, timeout), missing)):
                known[url] = text
        cache.write_text(json.dumps(known, ensure_ascii=False, indent=0), encoding="utf-8")
    return {u: known.get(u, "") for u in urls}
