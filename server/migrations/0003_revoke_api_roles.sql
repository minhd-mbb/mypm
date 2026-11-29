-- Lớp phòng hờ khi Data API của Supabase bị bật lại: role công khai không có quyền gì trên bảng dự án.
-- Database không có hai role này (PostgreSQL local) thì không làm gì.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.items, public.retired_codes FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON SEQUENCE public.items_uid_seq FROM %I', api_role);
      -- Supabase cấp sẵn quyền cho hai role này trên mọi thứ tạo mới trong public: bỏ luôn, để bảng
      -- của các migration sau không bị mở lại.
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
