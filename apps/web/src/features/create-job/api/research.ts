import { useMutation } from "@tanstack/react-query";
import { http } from "@/shared/api";
import type { ResearchDocText } from "@/shared/api";

/**
 * Файл звіту → текст. Сервер файл не зберігає: текст лягає в чернетку й
 * повертається на сервер разом із задачею.
 *
 * Ім'я їде окремим полем: у самому файлі кирилиця імені доходить до сервера
 * зіпсованою.
 */
export const useReadResearch = () =>
  useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.set("name", file.name);
      body.set("file", file);
      return http.form<ResearchDocText>("/api/documents/text", body);
    },
  });
