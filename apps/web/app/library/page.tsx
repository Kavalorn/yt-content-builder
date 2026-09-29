"use client";

import dynamic from "next/dynamic";
import { libraryScreen } from "../screens";

/*
 * Екран вантажиться лише в браузері — як і решта: набори й файли приходять
 * живими даними з сервера, малювати їх на сервері Next нема з чого.
 */
const LibraryPage = dynamic(() => libraryScreen().then((m) => m.LibraryPage), { ssr: false });

export default function Page() {
  return <LibraryPage />;
}
