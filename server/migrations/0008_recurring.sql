CREATE TABLE "recurring_marks" (
	"task_id" text NOT NULL,
	"on_date" date NOT NULL,
	"marked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_marks_task_id_on_date_pk" PRIMARY KEY("task_id","on_date")
);
--> statement-breakpoint
CREATE TABLE "recurring_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"abbr" text NOT NULL,
	"status" text NOT NULL,
	"assignee" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"unit" text NOT NULL,
	"every" integer NOT NULL,
	"month_mode" text NOT NULL,
	"weekday" integer NOT NULL,
	"nth" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_tasks_name_check" CHECK (char_length("recurring_tasks"."name") between 1 and 200 and btrim("recurring_tasks"."name") <> ''),
	CONSTRAINT "recurring_tasks_abbr_check" CHECK (char_length("recurring_tasks"."abbr") between 1 and 7),
	CONSTRAINT "recurring_tasks_status_check" CHECK ("recurring_tasks"."status" in ('todo', 'in_progress', 'done', 'cancelled', 'pending')),
	CONSTRAINT "recurring_tasks_assignee_check" CHECK (char_length("recurring_tasks"."assignee") <= 100),
	CONSTRAINT "recurring_tasks_description_check" CHECK (char_length("recurring_tasks"."description") <= 10000),
	CONSTRAINT "recurring_tasks_unit_check" CHECK ("recurring_tasks"."unit" in ('day', 'week', 'month', 'quarter', 'year')),
	CONSTRAINT "recurring_tasks_every_check" CHECK ("recurring_tasks"."every" between 1 and 365),
	CONSTRAINT "recurring_tasks_month_mode_check" CHECK ("recurring_tasks"."month_mode" in ('date', 'weekday')),
	CONSTRAINT "recurring_tasks_weekday_check" CHECK ("recurring_tasks"."weekday" between 0 and 6),
	CONSTRAINT "recurring_tasks_nth_check" CHECK ("recurring_tasks"."nth" between 1 and 5),
	CONSTRAINT "recurring_tasks_dates_check" CHECK ("recurring_tasks"."end_date" is null or "recurring_tasks"."end_date" >= "recurring_tasks"."start_date")
);
--> statement-breakpoint
ALTER TABLE "recurring_marks" ADD CONSTRAINT "recurring_marks_task_id_recurring_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."recurring_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_tasks" ADD CONSTRAINT "recurring_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth_app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recurring_tasks_user_index" ON "recurring_tasks" USING btree ("user_id");