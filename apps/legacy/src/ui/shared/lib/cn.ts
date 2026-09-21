import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Склейка класів Tailwind.
 *
 * `clsx` прибирає `false`/`null`/`undefined`, `twMerge` розв'язує конфлікти:
 * `px-2` у компоненті й `px-4` ззовні — це `px-4`, а не обидва одразу.
 */
export const cn = (...parts: ClassValue[]) => twMerge(clsx(parts));
