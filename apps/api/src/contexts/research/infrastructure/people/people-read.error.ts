/**
 * Чому не прочиталась людина. Від виду залежить, що робити далі: `limited` —
 * зупинити обхід, бо X уже рахує запити з нашої адреси, решта — лише позначка
 * біля акаунта.
 */
export type PeopleReadKind = "missing" | "closed" | "limited" | "broken";

export class PeopleReadError extends Error {
  constructor(
    message: string,
    readonly kind: PeopleReadKind,
  ) {
    super(message);
    this.name = "PeopleReadError";
  }
}
