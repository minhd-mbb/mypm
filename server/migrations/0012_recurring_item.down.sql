-- Hoàn lại 0012_recurring_item. Việc lặp lại còn nguyên, chỉ mất thông tin gán vào Space, Project.
ALTER TABLE recurring_tasks DROP COLUMN item_id;
