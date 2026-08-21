import { useEffect, type ReactNode } from "react";

/**
 * Плашка поверх усього.
 *
 * Потрібна там, де питання не можна пропустити повз очі, — зараз це одне
 * місце: підтвердження видалення. Escape і клік по фону закривають її, бо
 * найчастіша відповідь на таке питання — «ні».
 */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="modal-title">{title}</h3>
        {children}
      </div>
    </div>
  );
}
