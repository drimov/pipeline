CREATE TABLE `signatures` (
	`id` text PRIMARY KEY,
	`personId` text NOT NULL,
	`signedOn` text NOT NULL,
	`amount` integer,
	`source` text,
	CONSTRAINT `fk_signatures_personId_people_id_fk` FOREIGN KEY (`personId`) REFERENCES `people`(`id`) ON DELETE CASCADE
);
