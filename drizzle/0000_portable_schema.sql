-- Portable schema only; no records or seeds.
CREATE TABLE `design_diversity_usage` (
  `account_id` text NOT NULL,
  `dimension` text NOT NULL,
  `value_key` text NOT NULL,
  `use_count` integer DEFAULT 0 NOT NULL,
  `last_used_at` text NOT NULL,
  PRIMARY KEY (`account_id`,`dimension`,`value_key`)
);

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
, `design_dna` text);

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
, `analysis_json` text DEFAULT '{}' NOT NULL, `analysis_error` text DEFAULT '' NOT NULL, `analysis_token` text DEFAULT '' NOT NULL);

CREATE TABLE `internal_invites` (
	`id` text PRIMARY KEY NOT NULL,
	`code_hash` text NOT NULL,
	`role` text DEFAULT 'designer' NOT NULL,
	`created_by` text NOT NULL,
	`max_uses` integer DEFAULT 1 NOT NULL,
	`used_count` integer DEFAULT 0 NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL
);

CREATE TABLE `internal_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL
);

CREATE TABLE `internal_users` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`display_name` text NOT NULL,
	`role` text DEFAULT 'designer' NOT NULL,
	`password_hash` text NOT NULL,
	`password_salt` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`last_login_at` text
);

CREATE TABLE `library_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);

CREATE INDEX `idx_design_diversity_account_dimension_recent` ON `design_diversity_usage` (`account_id`,`dimension`,`last_used_at`);

CREATE INDEX `idx_design_library_category_status` ON `design_library_entries` (`category`,`status`);

CREATE INDEX `idx_design_library_observed_at` ON `design_library_entries` (`observed_at`);

CREATE UNIQUE INDEX `idx_design_reference_intakes_entry_id` ON `design_reference_intakes` (`entry_id`);

CREATE INDEX `idx_design_reference_intakes_status_created` ON `design_reference_intakes` (`status`,`created_at`);

CREATE UNIQUE INDEX `idx_internal_invites_code_hash` ON `internal_invites` (`code_hash`);

CREATE INDEX `idx_internal_invites_expires` ON `internal_invites` (`expires_at`);

CREATE UNIQUE INDEX `idx_internal_sessions_token_hash` ON `internal_sessions` (`token_hash`);

CREATE INDEX `idx_internal_sessions_user_expires` ON `internal_sessions` (`user_id`,`expires_at`);

CREATE INDEX `idx_internal_users_status_role` ON `internal_users` (`status`,`role`);

CREATE UNIQUE INDEX `idx_internal_users_username` ON `internal_users` (`username`);
