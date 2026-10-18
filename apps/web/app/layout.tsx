import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import { Shell } from "./shell";
import "./globals.css";

/**
 * Назва вкладки задається тут лише як початкова: далі її веде сама сторінка —
 * `use-tab-title` показує, чим зайнята черга, коли вкладку згорнули.
 */
export const metadata: Metadata = {
  title: "yt-content-builder",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk">
      {/* Розширення браузера (ColorZilla: `cz-shortcut-listen`) дописують у
          <body> свої атрибути ще до гідратації. Глушиться лише розбіжність
          атрибутів самого <body>, а не його вмісту. */}
      <body suppressHydrationWarning>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
