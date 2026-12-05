-- Hoàn lại 0011_users_grants. Bản cũ không phân quyền theo level, nên tài khoản không phải Superadmin được khóa và
-- thu hồi phiên để không thành toàn quyền.
UPDATE auth_app.users SET is_active = false WHERE role <> 'superadmin';
DELETE FROM auth_app.sessions WHERE user_id IN (SELECT id FROM auth_app.users WHERE role <> 'superadmin');
ALTER TABLE auth_app.users DROP CONSTRAINT users_role_check;
ALTER TABLE auth_app.users ALTER COLUMN role SET DEFAULT 'superadmin';
DROP TABLE auth_app.grants;
