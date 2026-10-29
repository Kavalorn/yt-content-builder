/** Що означає відмова Google — для людини. */

export type FailureKind = "consent" | "api" | "quota" | "rate" | "auth" | "missing" | "other";

export class GoogleFailureKinds {
  static classify(status: number, reason: string | null, message: string): FailureKind {
    const why = (reason ?? "").toLowerCase();

    if (
      why === "accessnotconfigured" ||
      why === "service_disabled" ||
      /has not been used in project|it is disabled/i.test(message)
    ) {
      return "api";
    }
    if (
      why === "insufficientpermissions" ||
      why === "access_token_scope_insufficient" ||
      /insufficient authentication scopes/i.test(message)
    ) {
      return "consent";
    }
    if (why === "quotaexceeded" || why === "dailylimitexceeded") return "quota";
    if (status === 429 || why === "ratelimitexceeded" || why === "userratelimitexceeded") return "rate";
    if (status === 401 || why === "invalid_grant" || why === "autherror") return "auth";
    if (status === 404) return "missing";
    return "other";
  }

  /**
   * Звіт із доходом відхилено не через згоду й не через квоту: Google так
   * відповідає каналам поза Партнерською програмою — простим 403.
   */
  static notPartner(status: number, kind: FailureKind): boolean {
    return status === 403 && kind === "other";
  }

  /** Те саме словами — для рядка на екрані. */
  static describe(kind: FailureKind, service: string, message: string): string {
    switch (kind) {
      case "api":
        return `у проєкті Google Cloud не ввімкнено ${service}`;
      case "consent":
        return "згода каналу не дає доступу до аналітики — перепідключіть канал";
      case "quota":
        return `квоту ${service} на сьогодні вичерпано — дані оновляться завтра`;
      case "rate":
        return `${service} просить ходити рідше — спробуємо пізніше`;
      case "auth":
        return "Google більше не приймає згоду каналу — перепідключіть канал";
      default:
        return `${service}: ${message}`;
    }
  }
}
