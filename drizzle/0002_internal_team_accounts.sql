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
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_internal_users_username` ON `internal_users` (`username`);
--> statement-breakpoint
CREATE INDEX `idx_internal_users_status_role` ON `internal_users` (`status`,`role`);
--> statement-breakpoint
CREATE TABLE `internal_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_internal_sessions_token_hash` ON `internal_sessions` (`token_hash`);
--> statement-breakpoint
CREATE INDEX `idx_internal_sessions_user_expires` ON `internal_sessions` (`user_id`,`expires_at`);
--> statement-breakpoint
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
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_internal_invites_code_hash` ON `internal_invites` (`code_hash`);
--> statement-breakpoint
CREATE INDEX `idx_internal_invites_expires` ON `internal_invites` (`expires_at`);
--> statement-breakpoint
PRAGMA optimize;
