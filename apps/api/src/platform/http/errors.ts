import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";
import { logger } from "../logging";

/**
 * Помилка з тим самим тілом, що й раніше: `{ "error": "…" }`.
 *
 * Інтерфейс читає саме це поле (`shared/api/http.ts`), тому формат відповіді —
 * частина договору, а не деталь реалізації. Nest за замовчуванням складає
 * `{statusCode, message, error}`, і кожна така відповідь показалась би на
 * екрані як «запит не вдався» без жодного пояснення.
 */
export function bad(message: string, status = 400): HttpException {
  return new HttpException({ error: message }, status);
}

/**
 * Усе, що не спіймали маршрути.
 *
 * Bun віддавав тут 500 з текстом винятку — включно з поламаним JSON у тілі
 * запиту. Поведінка збережена: інакше розбіжність побачили б не тут, а в
 * журналі задачі, де замість причини стояв би порожній рядок.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const status = exception.getStatus();

      /*
       * Адреса, якої немає в жодному контролері.
       *
       * Раніше це був окремий маршрут-зірочка, але він мусив стояти останнім,
       * і будь-який новий контекст, підключений модулем, опинявся ЗА ним — і
       * мовчки зникав. Тут порядок не має значення: сюди потрапляє те, що не
       * розібрав ніхто.
       */
      /*
       * Своя помилка — це рівно `{error}`. Усе інше складає сам Nest
       * (`{statusCode, message, error}`), і тіло запиту з поламаним JSON
       * прилітає саме так — як і відмова «такого маршруту немає», у якій
       * `error` означає «Not Found», а не текст для людини. Формат у
       * відповіді має лишатись один: інтерфейс читає єдине поле `error`.
       */
      const ours =
        typeof body === "object" && body !== null && "error" in body && !("statusCode" in body);

      const req = host.switchToHttp().getRequest<{ originalUrl?: string }>();
      if (!ours && status === 404 && String(req.originalUrl ?? "").startsWith("/api/")) {
        res.status(404).json({ error: "невідомий ендпоінт" });
        return;
      }

      const payload = ours
        ? body
        : { error: typeof body === "string" ? body : exception.message };

      res.status(status).json(payload);
      return;
    }

    const message = exception instanceof Error ? exception.message : String(exception);
    logger.error(String(exception), undefined, "HTTP");
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ error: message });
  }
}
