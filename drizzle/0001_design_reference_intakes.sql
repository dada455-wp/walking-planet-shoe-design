CREATE TABLE `design_reference_intakes` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_id` text NOT NULL,
	`name` text NOT NULL,
	`mode` text NOT NULL,
	`status` text DEFAULT 'pending_analysis' NOT NULL,
	`original_keys` text DEFAULT '[]' NOT NULL,
	`design_keys` text DEFAULT '[]' NOT NULL,
	`source_note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_design_reference_intakes_status_created` ON `design_reference_intakes` (`status`,`created_at`);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_design_reference_intakes_entry_id` ON `design_reference_intakes` (`entry_id`);
--> statement-breakpoint
PRAGMA optimize;
