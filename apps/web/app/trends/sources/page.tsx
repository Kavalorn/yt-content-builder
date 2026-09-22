"use client";

import dynamic from "next/dynamic";
import { trendSourcesScreen } from "../../screens";

/*
 * Екран вантажиться лише в браузері.
 *
 * Усе на ньому — живі дані: черга, прогрес кроку, час до виходу відео. Малювати
 * це на сервері нема з чого, а спроба закінчилась би розбіжністю розмітки —
 * годинник, локаль і збережені в браузері налаштування там інші.
 */
const TrendSourcesPage = dynamic(() => trendSourcesScreen().then((m) => m.TrendSourcesPage), { ssr: false });

export default function Page() {
  return <TrendSourcesPage />;
}
