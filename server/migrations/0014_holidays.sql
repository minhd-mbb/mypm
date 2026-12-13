CREATE TABLE "holidays" (
	"date" date PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "holidays_name_check" CHECK (char_length("holidays"."name") between 1 and 100)
);
--> statement-breakpoint
-- Thu hồi quyền của role công khai của Supabase Data API, như các bảng thêm trước đó.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.holidays FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
