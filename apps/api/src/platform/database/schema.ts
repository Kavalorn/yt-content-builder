/**
 * Уся схема бази одним списком — і водночас карта власності.
 *
 * Таблиця належить рівно одному контексту, і лежить вона в його теці. Тут лише
 * збірка: `drizzle-kit` має бачити всі таблиці разом, щоб порівняти їх із тим,
 * що в базі, і скласти міграцію.
 *
 * Перетинів навмисно немає: якщо контексту потрібні чужі дані, він питає
 * сусіда через його `public-api`, а не заглядає в його таблицю запитом. Єдиний
 * описаний виняток — звіти (`settings & analytics`), які читають чужі таблиці
 * лише на читання й лише заради підрахунків.
 */

export * from "../../contexts/production/infrastructure/persistence/schema";
export * from "../../contexts/assistant/infrastructure/persistence/schema";
export * from "../../contexts/settings/infrastructure/persistence/schema";
export * from "../../contexts/publishing/infrastructure/persistence/schema";
export * from "../../contexts/research/infrastructure/persistence/schema";
export * from "../../contexts/analytics/infrastructure/persistence/schema";
export * from "../../contexts/notifications/infrastructure/persistence/schema";
