CREATE TABLE `transaction_splits` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`transaction_id` text NOT NULL,
	`category_id` text,
	`amount_minor` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `transaction_splits_active_tx_idx` ON `transaction_splits` (`transaction_id`,`sort`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `transaction_splits_active_cat_idx` ON `transaction_splits` (`category_id`) WHERE deleted_at IS NULL;