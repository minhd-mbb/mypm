ALTER TABLE "items" ADD COLUMN "predecessor_id" text;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_predecessor_id_items_id_fk" FOREIGN KEY ("predecessor_id") REFERENCES "public"."items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_predecessor_unique" UNIQUE("predecessor_id");--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_predecessor_check" CHECK ("items"."predecessor_id" <> "items"."id");