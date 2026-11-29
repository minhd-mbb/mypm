-- Hoàn lại 0002_auth: xóa tài khoản, phiên, lần đăng nhập. Giữ schema extensions và pgcrypto vì có thể dùng chung.
drop schema if exists auth_app cascade;
