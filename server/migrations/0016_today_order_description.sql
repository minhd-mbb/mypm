ALTER TABLE "recurring_tasks" DROP CONSTRAINT "recurring_tasks_description_check";--> statement-breakpoint
ALTER TABLE "today_marks" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Mô tả còn một dòng, tối đa 256 ký tự: gộp dòng rồi CẮT phần thừa (mất hẳn, rollback không lấy lại được).
UPDATE "items" SET "description" = left(btrim(regexp_replace("description", '[[:space:]]*[\r\n]+[[:space:]]*', ' ', 'g')), 256) WHERE char_length("description") > 256 OR "description" ~ '[\r\n]';--> statement-breakpoint
UPDATE "recurring_tasks" SET "description" = left(btrim(regexp_replace("description", '[[:space:]]*[\r\n]+[[:space:]]*', ' ', 'g')), 256) WHERE char_length("description") > 256 OR "description" ~ '[\r\n]';--> statement-breakpoint
-- Thứ tự Today ban đầu theo lúc đánh dấu.
UPDATE "today_marks" AS m SET "position" = o.n FROM (SELECT "user_id", "item_id", row_number() OVER (PARTITION BY "user_id" ORDER BY "marked_at", "item_id") AS n FROM "today_marks") AS o WHERE m."user_id" = o."user_id" AND m."item_id" = o."item_id";--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_description_check" CHECK (char_length("items"."description") <= 256);--> statement-breakpoint
ALTER TABLE "recurring_tasks" ADD CONSTRAINT "recurring_tasks_description_check" CHECK (char_length("recurring_tasks"."description") <= 256);