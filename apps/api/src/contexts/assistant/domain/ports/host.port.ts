import type { StepKey } from "../../../../platform/config";
import type { LiveCall } from "../live-call";

/**
 * Чого контекст помічника просить у виробництва.
 *
 * Сам він уміє одне: покликати модель, порахувати, скільки це коштувало, і
 * зрозуміти, що впёрлись у ліміт. Усе інше — чия це була задача, в який журнал
 * писати, коли її повернути в чергу — належить виробництву, і саме тому
 * описане портами, а не імпортами.
 *
 * Поки виробництво не переїхало у свій контекст, порти реалізує тимчасовий
 * адаптер поверх перенесеного коду (`infrastructure/host`). Коли переїде,
 * зміниться рівно один файл — цей опис лишиться тим самим.
 */

/**
 * Модель і глибина міркування для конкретного виду виклику.
 *
 * Тип спільний із інтерфейсом: той самий обʼєкт, який панель показує людині,
 * їде сюди й вирішує, кого кликати.
 */
import type { Profile } from "@ycb/contracts";

export type { Profile };

/** Види викликів, яким задача може задати свою модель. */
export type ProfileKey = "script" | "scenes" | "thumb" | "publish";

/** Фаза, чия стрічка розмови продовжується між викликами. */
export type SessionPhase = "script" | "scenes";

export interface Profiles {
  /** Профіль задачі; без задачі — типовий із конфігу. */
  resolve(jobId: string | null, key: ProfileKey): Profile;
  /** Завести (або взяти вже заведений) ідентифікатор стрічки розмови. */
  ensureSession(jobId: string, phase: SessionPhase): string;
  /** Чи ввімкнене продовження стрічок узагалі. */
  sessionsOn(): boolean;
  /**
   * Чи заводила якась задача таку стрічку розмови.
   *
   * Це половина відповіді на питання «чи наша ця стрічка»; друга половина — у
   * книзі викликів. Разом вони — єдиний ключ до перегляду файлів у `~/.claude`.
   */
  knowsSession(sessionId: string): boolean;
}

export interface Journal {
  log(jobId: string, stepKey: StepKey | null, message: string, level?: string): void;
  /** Знімок виклику, що триває: у базу не пишеться, живе лише у стрічці. */
  live(jobId: string, stepKey: StepKey | null, call: LiveCall | null): void;
  stateChanged(jobId: string): void;
}

/** Мінімум про задачі, потрібний вартовому лімітів. */
export interface JobsForLimits {
  failed(): { id: string; createdAt: number; title: string }[];
  state(jobId: string): Record<string, unknown>;
  patchState(jobId: string, patch: Record<string, unknown>): void;
  enqueue(jobId: string): void;
}
