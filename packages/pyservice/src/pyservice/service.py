from __future__ import annotations

import argparse
import asyncio
import gc
import io
import json
import os
import queue
import sys
import threading
import time
import traceback
from pathlib import Path
from typing import Any, Callable

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse


#: Через скільки секунд тиші в стрімі слати `ping`.
HEARTBEAT_SEC = 10.0


class Cancelled(Exception):
    """Клієнт відʼєднався або попросив зупинку — задачу треба покинути."""


# ── поточна задача ──────────────────────────────────────────────────────────


class _Job:
    def __init__(self, op: str) -> None:
        self.op = op
        self.events: queue.Queue[str | None] = queue.Queue()
        self.cancelled = threading.Event()
        self.started = time.time()

    def put(self, event: dict) -> None:
        self.events.put(json.dumps(event, ensure_ascii=False, default=str))


_current: _Job | None = None


def _console(stream: Any, text: str) -> None:
    """Консоль сервісу — лише копія журналу, і валити задачу вона не має права.

    Сервіс переживає оркестратор, що його підняв (вікно закрили, сервер упав), а
    новий оркестратор знаходить його на порту. Читача труби вже нема, і на Windows
    запис у неї кидає `OSError: [Errno 22] Invalid argument` — так падала озвучка.
    """
    try:
        stream.write(text)
        stream.flush()
    except (OSError, ValueError):
        pass


def emit(event: str, **fields: Any) -> None:
    """Подія поточної задачі. Поза задачею — просто рядок у консоль сервісу."""
    payload = {"event": event, **fields}
    job = _current
    if job is None:
        # `log` сам друкує себе людською мовою; решта подій поза задачею — рідкість.
        if event != "log":
            _console(_real_stdout, json.dumps(payload, ensure_ascii=False, default=str) + "\n")
        return
    job.put(payload)


def log(message: str, level: str = "info") -> None:
    emit("log", message=message, level=level)
    # Консоль сервісу — теж журнал: коли щось піде не так без оркестратора,
    # дивитимуться саме туди.
    _console(_real_stdout, f"[{level}] {message}\n")


def check_cancel() -> None:
    """Точка відміни. Кликати між чанками, кадрами, кроками."""
    job = _current
    if job is not None and job.cancelled.is_set():
        raise Cancelled("перервано")


# ── перехоплення print() ────────────────────────────────────────────────────
#
# Пакети всередині (qwen3tts, diffusers, acestep) друкують свій прогрес звичайним
# print() — це найдетальніший лог, який узагалі є. Раніше він ішов у stdout
# підпроцесу й оркестратор бачив його рядками; тепер кожен повний рядок під час
# задачі стає подією `line` з тим самим змістом, а в консоль сервісу йде як був.

_real_stdout = sys.__stdout__
_real_stderr = sys.__stderr__


class _Tee(io.TextIOBase):
    def __init__(self, real: Any, stream: str) -> None:
        self._real = real
        self._stream = stream
        self._buf = ""
        self._lock = threading.Lock()

    @property
    def encoding(self) -> str:  # type: ignore[override]
        return "utf-8"

    def writable(self) -> bool:
        return True

    def isatty(self) -> bool:
        return False

    def fileno(self) -> int:
        return self._real.fileno()

    def write(self, s: str) -> int:
        try:
            self._real.write(s)
        except Exception:
            pass
        job = _current
        if job is None:
            return len(s)
        with self._lock:
            self._buf += s
            # `\r` — це смужки tqdm: кожне оновлення смужки окремим рядком
            # засмітило б журнал сотнями записів, тож лишаємо лише останній стан.
            *lines, self._buf = self._buf.replace("\r\n", "\n").split("\n")
        for line in lines:
            text = line.rsplit("\r", 1)[-1]
            if text.strip():
                job.put({"event": "line", "stream": self._stream, "text": text})
        return len(s)

    def flush(self) -> None:
        try:
            self._real.flush()
        except Exception:
            pass


def _install_tee() -> None:
    global _real_stdout, _real_stderr
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass
    _real_stdout, _real_stderr = sys.stdout, sys.stderr
    sys.stdout = _Tee(_real_stdout, "stdout")
    sys.stderr = _Tee(_real_stderr, "stderr")


# ── сервіс ──────────────────────────────────────────────────────────────────


class Service:
    """Один процес — одна модель — одна задача за раз."""

    def __init__(
        self,
        name: str,
        *,
        load: Callable[[], Any] | None = None,
        unload: Callable[[Any], None] | None = None,
    ) -> None:
        self.name = name
        self._load = load
        self._unload = unload
        self._model: Any = None
        self._model_lock = threading.Lock()
        self._job_lock = threading.Lock()
        self._ops: dict[str, Callable[[dict], Any]] = {}
        self._last_used = time.time()
        self.data: Path = Path.cwd()
        self.idle_unload_sec = 0.0
        self._setup: list[Callable[[argparse.Namespace], None]] = []
        self._args: list[tuple[tuple, dict]] = []

    # ── реєстрація ──────────────────────────────────────────────────────────

    def op(self, name: str) -> Callable[[Callable[[dict], Any]], Callable[[dict], Any]]:
        def deco(fn: Callable[[dict], Any]) -> Callable[[dict], Any]:
            self._ops[name] = fn
            return fn

        return deco

    def setup(self, fn: Callable[[argparse.Namespace], None]) -> Callable[[argparse.Namespace], None]:
        """Викликається після розбору аргументів, до старту сервера."""
        self._setup.append(fn)
        return fn

    def argument(self, *args: Any, **kwargs: Any) -> None:
        self._args.append((args, kwargs))

    # ── модель ──────────────────────────────────────────────────────────────

    @property
    def loaded(self) -> bool:
        return self._model is not None

    def model(self) -> Any:
        """Модель у памʼяті; перший виклик після старту чи вивантаження — вантажить."""
        with self._model_lock:
            if self._model is None:
                if self._load is None:
                    raise RuntimeError(f"{self.name}: модель не описана")
                t0 = time.monotonic()
                self._model = self._load()
                log(f"модель у памʼяті за {time.monotonic() - t0:.0f} с")
            self._last_used = time.time()
            return self._model

    def unload(self) -> bool:
        with self._model_lock:
            if self._model is None:
                return False
            model, self._model = self._model, None
            if self._unload is not None:
                try:
                    self._unload(model)
                except Exception as exc:  # noqa: BLE001
                    log(f"вивантаження: {exc}", level="warn")
            del model
            gc.collect()
            if "torch" in sys.modules:
                torch = sys.modules["torch"]
                try:
                    if torch.cuda.is_available():
                        torch.cuda.empty_cache()
                except Exception:
                    pass
            log("модель вивантажено")
            return True

    def _idle_watch(self) -> None:
        while True:
            time.sleep(15)
            if self.idle_unload_sec <= 0 or self._model is None or _current is not None:
                continue
            if time.time() - self._last_used >= self.idle_unload_sec:
                self.unload()

    # ── виконання задачі ────────────────────────────────────────────────────

    def _run(self, job: _Job, fn: Callable[[dict], Any], body: dict) -> None:
        global _current
        try:
            result = fn(body)
            if result is not None:
                job.put({"event": "result", **result})
        except Cancelled:
            job.put({"event": "error", "message": "перервано"})
        except Exception as exc:  # noqa: BLE001
            detail = str(exc).strip()
            message = f"{type(exc).__name__}: {detail}" if detail else type(exc).__name__
            job.put({"event": "error", "message": message})
            tb = traceback.format_exc()
            _console(_real_stderr, tb)
            for line in tb.rstrip().split("\n"):
                job.put({"event": "line", "stream": "stderr", "text": line})
        finally:
            _current = None
            self._last_used = time.time()
            self._job_lock.release()
            job.events.put(None)

    def app(self) -> FastAPI:
        app = FastAPI(title=self.name)

        @app.get("/health")
        def health() -> dict:
            job = _current
            return {
                "ok": True,
                "name": self.name,
                "pid": os.getpid(),
                "loaded": self.loaded,
                "busy": job is not None,
                "op": job.op if job else None,
            }

        @app.post("/unload")
        def unload() -> dict:
            if _current is not None:
                return JSONResponse({"ok": False, "busy": True}, status_code=409)
            return {"ok": True, "unloaded": self.unload()}

        @app.post("/cancel")
        def cancel() -> dict:
            job = _current
            if job is not None:
                job.cancelled.set()
            return {"ok": True, "cancelled": job is not None}

        @app.post("/run/{op}")
        async def run(op: str, request: Request):
            global _current
            fn = self._ops.get(op)
            if fn is None:
                return JSONResponse({"event": "error", "message": f"невідома операція {op}"}, 404)
            body = await request.json() if await request.body() else {}

            if not self._job_lock.acquire(blocking=False):
                busy = _current.op if _current else "?"
                return JSONResponse(
                    {"event": "error", "message": f"{self.name} зайнятий задачею {busy}"},
                    status_code=409,
                )

            job = _Job(op)
            _current = job
            threading.Thread(target=self._run, args=(job, fn, body), daemon=True).start()

            async def stream():
                finished = False
                last = time.monotonic()
                try:
                    while True:
                        try:
                            item = job.events.get_nowait()
                        except queue.Empty:
                            # Оркестратор обірвав зʼєднання — це і є відміна: раніше
                            # на цьому місці він убивав підпроцес.
                            if await request.is_disconnected():
                                return
                            # Завантаження ваг із першою генерацією йде хвилинами, і весь
                            # цей час задачі нема чого сказати. Мовчазне зʼєднання клієнт
                            # (fetch у Bun) через пʼять хвилин закриває як зависле,
                            # тож тишу заповнюємо пінгами.
                            if time.monotonic() - last >= HEARTBEAT_SEC:
                                last = time.monotonic()
                                yield '{"event": "ping"}\n'
                            await asyncio.sleep(0.05)
                            continue
                        if item is None:
                            finished = True
                            return
                        last = time.monotonic()
                        yield item + "\n"
                finally:
                    if not finished:
                        job.cancelled.set()

            return StreamingResponse(stream(), media_type="application/x-ndjson")

        return app

    # ── запуск ──────────────────────────────────────────────────────────────

    def main(self) -> None:
        ap = argparse.ArgumentParser(description=f"сервіс {self.name}")
        ap.add_argument("--host", default="127.0.0.1")
        ap.add_argument("--port", type=int, required=True)
        ap.add_argument("--data", required=True, help="тека з даними: виходи, голоси, кеші")
        ap.add_argument("--idle-unload-sec", type=float, default=900.0,
                        help="через скільки секунд простою вивантажити модель; 0 — ніколи")
        for args, kwargs in self._args:
            ap.add_argument(*args, **kwargs)
        a = ap.parse_args()

        _install_tee()
        self.data = Path(a.data).resolve()
        self.data.mkdir(parents=True, exist_ok=True)
        self.idle_unload_sec = a.idle_unload_sec
        for fn in self._setup:
            fn(a)

        threading.Thread(target=self._idle_watch, daemon=True).start()

        import uvicorn

        log(f"{self.name}: http://{a.host}:{a.port} | data {self.data}")
        uvicorn.run(self.app(), host=a.host, port=a.port, log_level="warning")
