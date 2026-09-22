-- Хто саме відповідав на виклик: підписка Claude чи чужа модель через pi.
-- Старі рядки писалися тоді, коли провайдер був один, — тож для них це
-- не здогадка, а факт.
ALTER TABLE `claude_calls` ADD `provider` text DEFAULT 'anthropic' NOT NULL;
