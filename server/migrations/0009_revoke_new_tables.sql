-- Thu hồi quyền của role công khai trên các bảng thêm sau 0003 (check-in, công việc lặp lại, dấu đã làm), để không
-- phụ thuộc vào quyền mặc định mà 0003 đã bỏ. Database không có hai role này (PostgreSQL local) thì không làm gì.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.checkins, public.recurring_tasks, public.recurring_marks FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON SEQUENCE public.checkins_id_seq FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
