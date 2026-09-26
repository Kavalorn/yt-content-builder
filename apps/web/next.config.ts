import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const ROOT = path.resolve(process.cwd(), "..", "..");
const config = JSON.parse(readFileSync(path.join(ROOT, "config.json"), "utf8")) as {
  api?: { port: number };
};

/** `API_PORT` — та сама змінна, що й у сервера: стенд на інших портах не чіпає робочого. */
const API = `http://127.0.0.1:${process.env.API_PORT ?? config.api?.port ?? 4320}`;

const nextConfig: NextConfig = {

  /*
   * Дані йдуть тим самим походженням, що й сторінка.
   *
   * На цьому тримається три речі: адреса згоди Google зареєстрована на порт
   * інтерфейсу, у коді скрізь відносні `/api/...`, і сторінку відкривають із
   * телефона за адресою в локальній мережі — жодна з них не пережила б
   * звернень напряму на інший порт.
   */
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/api/:path*` }];
  },

  /*
   * Стиснення вимкнене: стрічка подій задачі — це потік, і буфер стискача
   * тримав би кожну подію до наступної. На локальній мережі економити байти
   * нема на чому.
   */
  compress: false,

  experimental: {
    /*
     * Скільки проксі чекає відповіді. Типові тридцять секунд рвали б і стрічку
     * подій, і виклик моделі для опису відео, який триває до десяти хвилин.
     */
    proxyTimeout: 3_600_000,
  },
};

export default nextConfig;
