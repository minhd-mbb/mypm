-- Hoàn lại 0004_item_progress: mất % hoàn thành đã nhập.
ALTER TABLE "items" DROP CONSTRAINT IF EXISTS "items_progress_check";--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN IF EXISTS "progress";
