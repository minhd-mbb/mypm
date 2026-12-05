CREATE TABLE "auth_app"."captchas" (
	"id" text PRIMARY KEY NOT NULL,
	"answer_hash" text NOT NULL,
	"ip" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auth_app"."sessions" ADD COLUMN "revoked_reason" text;--> statement-breakpoint
CREATE INDEX "captchas_ip_index" ON "auth_app"."captchas" USING btree ("ip","created_at");--> statement-breakpoint
-- Thu hồi quyền của role công khai trên bảng mới. Database không có hai role này (PostgreSQL local) thì không làm gì.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE auth_app.captchas FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
