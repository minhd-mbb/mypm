CREATE TABLE "today_marks" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"marked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "today_marks_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
--> statement-breakpoint
ALTER TABLE "today_marks" ADD CONSTRAINT "today_marks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth_app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "today_marks" ADD CONSTRAINT "today_marks_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Thu hồi quyền của role công khai của Supabase Data API, như các bảng thêm trước đó.
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.today_marks FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
