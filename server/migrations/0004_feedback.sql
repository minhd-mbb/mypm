CREATE TABLE "auth_app"."feedback" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"content" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_content_check" CHECK (char_length("auth_app"."feedback"."content") <= 20000)
);
--> statement-breakpoint
ALTER TABLE "auth_app"."feedback" ADD CONSTRAINT "feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth_app"."users"("id") ON DELETE cascade ON UPDATE no action;