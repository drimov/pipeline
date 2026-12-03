CREATE TABLE `records` (
	`id` text PRIMARY KEY,
	`firstName` text NOT NULL,
	`lastName` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`company` text,
	`status` text NOT NULL,
	`createdAt` integer NOT NULL
);
