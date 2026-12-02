ALTER TABLE "items" DROP CONSTRAINT "items_code_check";--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "assignee" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_assignee_check" CHECK (char_length("items"."assignee") <= 100);--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_code_check" CHECK (case when "items"."type" = 'project' then "items"."code" ~ '^[A-Z0-9]{1,12}$' else "items"."code" ~ '^[A-Z]{1,8}$' end);