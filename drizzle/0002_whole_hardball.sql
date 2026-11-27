CREATE INDEX `transactions_active_occurred_idx` ON `transactions` (`occurred_at`,`created_at`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_active_account_idx` ON `transactions` (`account_id`,`occurred_at`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_active_to_account_idx` ON `transactions` (`to_account_id`,`occurred_at`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_active_category_idx` ON `transactions` (`category_id`,`occurred_at`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_active_recurring_idx` ON `transactions` (`recurring_id`,`occurred_at`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_active_needs_review_idx` ON `transactions` (`occurred_at`) WHERE deleted_at IS NULL AND needs_review = 1;