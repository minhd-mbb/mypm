-- Hoàn lại 0010_captcha_revoke. Phiên đã bị thu hồi được xóa trước, để không sống lại khi mất cột đánh dấu.
DELETE FROM auth_app.sessions WHERE revoked_reason IS NOT NULL;
ALTER TABLE auth_app.sessions DROP COLUMN revoked_reason;
DROP TABLE auth_app.captchas;
