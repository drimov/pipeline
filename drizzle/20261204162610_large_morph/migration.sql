CREATE TABLE `history_entries` (
	`id` text PRIMARY KEY,
	`personId` text NOT NULL,
	`date` text NOT NULL,
	`kind` text NOT NULL,
	`text` text NOT NULL,
	`reason` text,
	CONSTRAINT `fk_history_entries_personId_people_id_fk` FOREIGN KEY (`personId`) REFERENCES `people`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY,
	`type` text NOT NULL,
	`firstName` text NOT NULL,
	`lastName` text NOT NULL,
	`company` text,
	`phone` text,
	`email` text,
	`source` text,
	`referredBy` text,
	`about` text,
	`clientSince` text,
	`stage` text,
	`amount` integer,
	`refusalReason` text,
	`refusedOn` text,
	`followUpReason` text,
	`followUpDate` text,
	`followUpTime` text,
	`followUpDoneOn` text,
	`archivedAt` text,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
DROP TABLE `records`;