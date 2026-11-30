ALTER TABLE "items" ADD COLUMN "progress" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_progress_check" CHECK ("items"."progress" between 0 and 100);