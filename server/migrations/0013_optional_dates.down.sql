-- Hoàn lại 0013_optional_dates. Mục đang thiếu ngày được điền ngày còn lại (hoặc hôm nay) trước khi bắt buộc lại.
UPDATE items SET start_date = coalesce(start_date, end_date, current_date), end_date = coalesce(end_date, start_date, current_date) WHERE start_date IS NULL OR end_date IS NULL;
ALTER TABLE items ALTER COLUMN start_date SET NOT NULL;
ALTER TABLE items ALTER COLUMN end_date SET NOT NULL;
