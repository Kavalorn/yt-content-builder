"use client";

import dynamic from "next/dynamic";
import { analyticsScreen } from "../screens";

/*
 * Екран вантажиться лише в браузері.
 *
 * Усе на ньому — живі дані з бази: підсумки каналу, крива за днями, таблиця
 * відео. Малювати це на сервері нема з чого, а спроба закінчилась би
 * розбіжністю розмітки — локаль і формат чисел там інші.
 */
const AnalyticsPage = dynamic(() => analyticsScreen().then((m) => m.AnalyticsPage), {
  ssr: false,
});

export default function Page() {
  return <AnalyticsPage />;
}
