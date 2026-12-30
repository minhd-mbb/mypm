-- Hoàn lại phân quyền chức năng: mọi user lại dùng được hết chức năng.
-- Đưa mã về bản cũ trước rồi mới chạy: mã mới mà thiếu cột thì mọi phiên đăng nhập lỗi.
ALTER TABLE "auth_app"."users" DROP CONSTRAINT IF EXISTS "users_blocked_modules_check";
ALTER TABLE "auth_app"."users" DROP COLUMN IF EXISTS "blocked_modules";
