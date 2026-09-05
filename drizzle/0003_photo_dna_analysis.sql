ALTER TABLE `design_reference_intakes` ADD `analysis_json` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `design_reference_intakes` ADD `analysis_error` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `design_reference_intakes` ADD `analysis_token` text DEFAULT '' NOT NULL;