import { Global, Injectable, Module } from "@nestjs/common";

type EventClass<T> = abstract new (...args: never[]) => T;
type Handler = (event: unknown) => void;

/**
 * Синхронна шина подій між контекстами: той, хто публікує, не знає, хто
 * слухає, — і не тягне їх у свої залежності.
 */
@Injectable()
export class DomainEvents {
  private readonly handlers = new Map<unknown, Handler[]>();

  on<T>(type: EventClass<T>, handler: (event: T) => void): void {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler as Handler]);
  }

  emit(event: object): void {
    for (const handler of this.handlers.get(event.constructor) ?? []) handler(event);
  }
}

@Global()
@Module({ providers: [DomainEvents], exports: [DomainEvents] })
export class EventsModule {}
