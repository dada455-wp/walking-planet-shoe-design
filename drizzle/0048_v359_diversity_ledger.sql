CREATE TABLE `design_diversity_usage` (
  `account_id` text NOT NULL,
  `dimension` text NOT NULL,
  `value_key` text NOT NULL,
  `use_count` integer DEFAULT 0 NOT NULL,
  `last_used_at` text NOT NULL,
  PRIMARY KEY (`account_id`,`dimension`,`value_key`)
);
--> statement-breakpoint
CREATE INDEX `idx_design_diversity_account_dimension_recent` ON `design_diversity_usage` (`account_id`,`dimension`,`last_used_at`);
--> statement-breakpoint
PRAGMA optimize;
