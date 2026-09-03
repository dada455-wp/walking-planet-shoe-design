CREATE TABLE `design_library_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`source_type` text DEFAULT 'manual' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`emotion` text DEFAULT '[]' NOT NULL,
	`palette` text DEFAULT '[]' NOT NULL,
	`composition` text DEFAULT '' NOT NULL,
	`techniques` text DEFAULT '[]' NOT NULL,
	`culture_elements` text DEFAULT '[]' NOT NULL,
	`material_fit` text DEFAULT '[]' NOT NULL,
	`creative_risk` real DEFAULT 0.5 NOT NULL,
	`trend_score` real DEFAULT 0 NOT NULL,
	`source_url` text,
	`image_key` text,
	`observed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_design_library_category_status` ON `design_library_entries` (`category`,`status`);
--> statement-breakpoint
CREATE INDEX `idx_design_library_observed_at` ON `design_library_entries` (`observed_at`);
--> statement-breakpoint
CREATE TABLE `library_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
PRAGMA optimize;
