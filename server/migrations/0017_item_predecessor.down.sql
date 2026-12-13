ALTER TABLE "items" DROP CONSTRAINT "items_predecessor_check";--> statement-breakpoint
ALTER TABLE "items" DROP CONSTRAINT "items_predecessor_unique";--> statement-breakpoint
ALTER TABLE "items" DROP CONSTRAINT "items_predecessor_id_items_id_fk";--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN "predecessor_id";
