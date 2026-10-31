"use client";

import dynamic from "next/dynamic";
import { enhanceScreen } from "../../screens";

/*
 * Екран вантажиться лише в браузері: стан прогону живий і приходить
 * опитуванням, малювати його на сервері нема з чого.
 */
const EnhancePage = dynamic(() => enhanceScreen().then((m) => m.EnhancePage), { ssr: false });

export default function Page() {
  return <EnhancePage />;
}
