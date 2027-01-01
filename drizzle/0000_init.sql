CREATE TABLE `app_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `boards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`grid_size` integer DEFAULT 5 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`reward_square` text NOT NULL,
	`reward_row` text NOT NULL,
	`reward_line` text NOT NULL,
	`reward_full_card` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `columns` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`board_id` integer NOT NULL,
	`index` integer NOT NULL,
	`letter` text NOT NULL,
	`theme_name` text NOT NULL,
	`is_wildcard` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `columns_board_index` ON `columns` (`board_id`,`index`);--> statement-breakpoint
CREATE TABLE `logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`square_id` integer NOT NULL,
	`player_id` integer NOT NULL,
	`logged_at` text NOT NULL,
	`iso_week` text NOT NULL,
	FOREIGN KEY (`square_id`) REFERENCES `squares`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`board_id` integer NOT NULL,
	`row_index` integer NOT NULL,
	`name` text NOT NULL,
	`initial` text NOT NULL,
	`avatar_color` text NOT NULL,
	`invite_token` text NOT NULL,
	`is_admin` integer DEFAULT false NOT NULL,
	`dropped_out` integer DEFAULT false NOT NULL,
	`swaps_used` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_invite_token_unique` ON `players` (`invite_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `players_board_row` ON `players` (`board_id`,`row_index`);--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`player_id` integer NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `push_subscriptions_endpoint_unique` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE TABLE `reward_claims` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`board_id` integer NOT NULL,
	`tier` text NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`unlocked_at` text NOT NULL,
	`claimed` integer DEFAULT false NOT NULL,
	`claimed_at` text,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reward_claims_board_key` ON `reward_claims` (`board_id`,`key`);--> statement-breakpoint
CREATE TABLE `squares` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`board_id` integer NOT NULL,
	`owner_player_id` integer NOT NULL,
	`adopter_player_id` integer,
	`row_index` integer NOT NULL,
	`col_index` integer NOT NULL,
	`title` text NOT NULL,
	`type` text NOT NULL,
	`weekly_target` integer DEFAULT 1 NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`approved_by_player_id` integer,
	`approved_at` text,
	`filled_at` text,
	`reward_claimed` integer DEFAULT false NOT NULL,
	`activated_at` text,
	`last_inactivity_nudge_at` text,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`owner_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`adopter_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approved_by_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `squares_board_cell` ON `squares` (`board_id`,`row_index`,`col_index`);