CREATE TABLE "auth_app"."grants" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	CONSTRAINT "grants_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
--> statement-breakpoint
ALTER TABLE "auth_app"."users" ALTER COLUMN "role" SET DEFAULT 'viewer';--> statement-breakpoint
ALTER TABLE "auth_app"."grants" ADD CONSTRAINT "grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth_app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_app"."grants" ADD CONSTRAINT "grants_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "grants_item_index" ON "auth_app"."grants" USING btree ("item_id");--> statement-breakpoint
ALTER TABLE "auth_app"."users" ADD CONSTRAINT "users_role_check" CHECK ("auth_app"."users"."role" in ('superadmin', 'admin', 'user', 'viewer'));--> statement-breakpoint
-- Thu hồi quyền của role công khai trên bảng mới. Database không có hai role này (PostgreSQL local) thì không làm gì.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE auth_app.grants FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
