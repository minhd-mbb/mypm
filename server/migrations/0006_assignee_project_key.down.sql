-- Hoàn lại 0006_assignee_project_key: mất Assignee đã nhập.
-- Không chạy được khi đã có Project key chứa số hoặc dài hơn 8 ký tự: cả lượt hoàn lại bị hủy, phải xử lý các key
-- đó trước.
ALTER TABLE "items" DROP CONSTRAINT IF EXISTS "items_code_check";--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_code_check" CHECK ("items"."code" ~ '^[A-Z]{1,8}$');--> statement-breakpoint
ALTER TABLE "items" DROP CONSTRAINT IF EXISTS "items_assignee_check";--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN IF EXISTS "assignee";
