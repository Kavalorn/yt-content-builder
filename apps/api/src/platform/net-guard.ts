import { lookup } from "node:dns/promises";
import net from "node:net";

/**
 * Куди сервер не ходить за чужим посиланням.
 *
 * Посилання пише хтось чужий — у стрічці новин, у референсах, на сторінці, яку
 * відкрив браузер. Без цієї перевірки адреса `http://127.0.0.1:4320/api/...`
 * чи роутера в локальній мережі змусила б сервер прочитати те, що бачить лише
 * він, — і віддати це моделі в чужу хмару.
 */

/** Приватна адреса — локальна мережа, сама машина, службові діапазони. */
export function isPrivateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a = 0, b = 0] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v6)?.[1];
  if (mapped) return isPrivateAddress(mapped);
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    /^fe[89ab]/.test(v6) ||
    v6.startsWith("ff")
  );
}

/** Імена, які за визначенням ведуть додому. */
export const isLocalName = (host: string): boolean =>
  host === "localhost" || /\.(localhost|local|internal|lan|home)$/.test(host);

/**
 * Чому цю адресу читати не можна. `null` — можна.
 *
 * Лише http(s) і лише назовні: і сама назва, і кожна адреса, у яку вона
 * розв'язується. Не розв'язалась — теж ні: невідомо, куди вона веде.
 */
export async function publicUrlProblem(raw: string): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return `це не адреса: ${raw}`;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return `${url.protocol} — не веб-адреса`;

  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (isLocalName(host)) return "адреса веде в локальну мережу — такого не читаю";

  let addresses: string[];
  if (net.isIP(host)) addresses = [host];
  else {
    try {
      addresses = (await lookup(host, { all: true, verbatim: true })).map((a) => a.address);
    } catch {
      return `${host} не знаходиться`;
    }
  }
  return addresses.some(isPrivateAddress) ? "адреса веде в локальну мережу — такого не читаю" : null;
}
