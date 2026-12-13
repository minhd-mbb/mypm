-- Hoàn lại 0016. Mất thứ tự Today; mô tả đã cắt KHÔNG lấy lại được.
ALTER TABLE "items" DROP CONSTRAINT "items_description_check";--> statement-breakpoint
ALTER TABLE "recurring_tasks" DROP CONSTRAINT "recurring_tasks_description_check";--> statement-breakpoint
ALTER TABLE "recurring_tasks" ADD CONSTRAINT "recurring_tasks_description_check" CHECK (char_length("recurring_tasks"."description") <= 10000);--> statement-breakpoint
ALTER TABLE "today_marks" DROP COLUMN "position";
