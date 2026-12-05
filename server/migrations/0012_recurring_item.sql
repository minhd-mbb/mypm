ALTER TABLE "recurring_tasks" ADD COLUMN "item_id" text;--> statement-breakpoint
ALTER TABLE "recurring_tasks" ADD CONSTRAINT "recurring_tasks_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recurring_tasks_item_index" ON "recurring_tasks" USING btree ("item_id");