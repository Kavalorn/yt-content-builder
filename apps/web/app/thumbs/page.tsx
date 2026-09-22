"use client";

import dynamic from "next/dynamic";
import { thumbsScreen } from "../screens";

/*
 * Екран вантажиться лише в браузері.
 *
 * Усе на ньому — живі дані: черга, прогрес кроку, час до виходу відео. Малювати
 * це на сервері нема з чого, а спроба закінчилась би розбіжністю розмітки —
 * годинник, локаль і збережені в браузері налаштування там інші.
 */
const ThumbnailPage = dynamic(() => thumbsScreen().then((m) => m.ThumbnailPage), { ssr: false });

export default function Page() {
  return <ThumbnailPage />;
}
