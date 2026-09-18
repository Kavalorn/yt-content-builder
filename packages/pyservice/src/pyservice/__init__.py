"""Спільний каркас Python-сервісів yt-content-builder.

Раніше кожна обгортка була скриптом, який оркестратор запускав підпроцесом і
читав JSON-події з його stdout. Протокол подій лишився той самий — `log`,
`progress`, `artifact`, `result`, `error`, — змінився лише транспорт: тепер це
HTTP-відповідь `application/x-ndjson`, а процес живе довго й тримає модель у
пам'яті між викликами. Саме заради цього все й переїхало: Krea вантажить ваги
півтори хвилини, і платити їх за кожну серію кадрів — марнотратство.

    svc = Service("thumbs", load=load_model, unload=unload_model)

    @svc.op("generate")
    def generate(body: dict) -> dict:
        maker = svc.model()          # ліниво піднімає модель
        ...
        emit("progress", done=1, total=2)
        check_cancel()               # точка, де задачу можна перервати
        return {"paths": [...]}      # стає подією `result`

    if __name__ == "__main__":
        svc.main()

Код задачі кличе модульні `emit` / `log` / `check_cancel`, як і раніше кликав
свої `emit` у скриптах: задача в сервісі завжди одна, тож «поточна» однозначна.
"""
from .service import Cancelled, Service, check_cancel, emit, log

__all__ = ["Cancelled", "Service", "check_cancel", "emit", "log"]
