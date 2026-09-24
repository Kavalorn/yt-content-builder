"use client";

import dynamic from "next/dynamic";
import { analyticsVideoScreen } from "../../screens";

/*
 * Екран вантажиться лише в браузері — з тієї ж причини, що й аналітика каналу:
 * усе на ньому — живі числа з бази, а локаль і формат чисел на сервері інші.
 */
const AnalyticsVideoPage = dynamic(() => analyticsVideoScreen().then((m) => m.AnalyticsVideoPage), {
  ssr: false,
});

export default function Page() {
  return <AnalyticsVideoPage />;
}
