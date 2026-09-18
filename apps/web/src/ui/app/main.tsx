import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryProvider } from "./providers/QueryProvider";
import { router } from "./router";
import "./styles/index.css";

/*
 * Кеш запитів стоїть НАД маршрутизатором: інакше він перестворювався б разом із
 * деревом маршрутів, і перехід між екранами вигрібав би все, що вже завантажено.
 */
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>
  </StrictMode>,
);
