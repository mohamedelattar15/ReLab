CREATE TYPE "public"."account_role" AS ENUM('student', 'admin');--> statement-breakpoint
CREATE TYPE "public"."check_kind" AS ENUM('handover', 'return');--> statement-breakpoint
CREATE TYPE "public"."equipment_condition" AS ENUM('usable', 'defective', 'awaiting_approval');--> statement-breakpoint
CREATE TYPE "public"."equipment_kind" AS ENUM('item', 'kit');--> statement-breakpoint
CREATE TYPE "public"."notification_kind" AS ENUM('reservation_requested', 'reservation_confirmed', 'reservation_refused', 'reservation_at_risk', 'reservation_cancelled', 'return_reminder', 'review_requested');--> statement-breakpoint
CREATE TYPE "public"."repair_status" AS ENUM('reported', 'awaiting_approval', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."reservation_status" AS ENUM('pending', 'refused', 'confirmed', 'active', 'returned', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."review_kind" AS ENUM('equipment', 'student');--> statement-breakpoint
CREATE TABLE "check_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_id" uuid NOT NULL,
	"private_blob_key" text NOT NULL,
	CONSTRAINT "check_photos_private_blob_key_unique" UNIQUE("private_blob_key")
);
--> statement-breakpoint
CREATE TABLE "equipment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"kind" "equipment_kind" DEFAULT 'item' NOT NULL,
	"description" text NOT NULL,
	"price_per_day_cents" integer NOT NULL,
	"condition" "equipment_condition" DEFAULT 'usable' NOT NULL,
	"published_at" timestamp with time zone,
	"image_key" text,
	"location" text,
	"specs" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"accessories" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"kit_components" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "equipment_slug_unique" UNIQUE("slug"),
	CONSTRAINT "equipment_id_owner_unique" UNIQUE("id","owner_id"),
	CONSTRAINT "equipment_non_negative_price" CHECK ("equipment"."price_per_day_cents" >= 0),
	CONSTRAINT "equipment_valid_slug" CHECK ("equipment"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "equipment_specs_object" CHECK (jsonb_typeof("equipment"."specs") = 'object'),
	CONSTRAINT "equipment_kit_components_shape" CHECK (
    jsonb_typeof("equipment"."kit_components") = 'array'
    AND ("equipment"."kind" = 'kit' OR "equipment"."kit_components" = '[]'::jsonb)
  )
);
--> statement-breakpoint
CREATE TABLE "equipment_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"checked_by_id" uuid NOT NULL,
	"kind" "check_kind" NOT NULL,
	"notes" text NOT NULL,
	"accessory_notes" text,
	"anomaly" text,
	"accepted" boolean NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "password_reset_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	CONSTRAINT "password_reset_tokens_valid_expiry" CHECK ("password_reset_tokens"."expires_at" > "password_reset_tokens"."created_at"),
	CONSTRAINT "password_reset_tokens_valid_usage" CHECK ("password_reset_tokens"."used_at" >= "password_reset_tokens"."created_at" AND "password_reset_tokens"."used_at" < "password_reset_tokens"."expires_at")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"institution" text NOT NULL,
	"program" text,
	"phone" text
);
--> statement-breakpoint
CREATE TABLE "repairs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"equipment_id" uuid NOT NULL,
	"reservation_id" uuid,
	"reported_by_id" uuid NOT NULL,
	"defect_note" text NOT NULL,
	"status" "repair_status" DEFAULT 'reported' NOT NULL,
	"reported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"repaired_at" timestamp with time zone,
	"repair_note" text,
	"decided_by_id" uuid,
	"decided_at" timestamp with time zone,
	"decision_note" text,
	CONSTRAINT "repairs_valid_lifecycle" CHECK (
    ("repairs"."repaired_at" IS NOT NULL) = ("repairs"."status" <> 'reported')
    AND ("repairs"."decided_by_id" IS NOT NULL) = ("repairs"."status" IN ('approved', 'rejected'))
    AND ("repairs"."decided_at" IS NOT NULL) = ("repairs"."decided_by_id" IS NOT NULL)
    AND ("repairs"."repaired_at" IS NULL OR "repairs"."repaired_at" >= "repairs"."reported_at")
    AND ("repairs"."decided_at" IS NULL OR "repairs"."decided_at" >= "repairs"."repaired_at")
  )
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"equipment_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"borrower_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"daily_rate_cents" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"status" "reservation_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"handed_over_at" timestamp with time zone,
	"returned_at" timestamp with time zone,
	"cancellation_reason" text,
	CONSTRAINT "reservations_id_equipment_unique" UNIQUE("id","equipment_id"),
	CONSTRAINT "reservations_distinct_participants" CHECK ("reservations"."owner_id" <> "reservations"."borrower_id"),
	CONSTRAINT "reservations_valid_dates" CHECK (
    isfinite("reservations"."start_date") AND isfinite("reservations"."end_date") AND "reservations"."start_date" < "reservations"."end_date"
  ),
	CONSTRAINT "reservations_valid_total" CHECK (
    "reservations"."daily_rate_cents" >= 0 AND CASE
      WHEN isfinite("reservations"."start_date") AND isfinite("reservations"."end_date")
      THEN "reservations"."total_cents" = ("reservations"."end_date" - "reservations"."start_date")::bigint * "reservations"."daily_rate_cents"
      ELSE false
    END
  ),
	CONSTRAINT "reservations_lifecycle_timestamps" CHECK (
    ("reservations"."handed_over_at" IS NOT NULL) = ("reservations"."status" IN ('active', 'returned'))
    AND ("reservations"."returned_at" IS NOT NULL) = ("reservations"."status" = 'returned')
    AND ("reservations"."returned_at" IS NULL OR "reservations"."returned_at" >= "reservations"."handed_over_at")
  ),
	CONSTRAINT "reservations_valid_cancellation_reason" CHECK (
    CASE WHEN "reservations"."status" = 'cancelled'
      THEN "reservations"."cancellation_reason" IS NOT NULL AND btrim("reservations"."cancellation_reason") <> ''
      ELSE "reservations"."cancellation_reason" IS NULL
    END
  )
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"equipment_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"reviewed_user_id" uuid,
	"kind" "review_kind" NOT NULL,
	"rating" smallint NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_valid_rating" CHECK ("reviews"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "reviews_valid_target" CHECK (
    ("reviews"."kind" = 'equipment' AND "reviews"."reviewed_user_id" IS NULL)
    OR ("reviews"."kind" = 'student' AND "reviews"."reviewed_user_id" IS NOT NULL AND "reviews"."author_id" <> "reviews"."reviewed_user_id")
  )
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "sessions_valid_expiry" CHECK ("sessions"."expires_at" > "sessions"."created_at")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "account_role" DEFAULT 'student' NOT NULL,
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_trimmed" CHECK ("users"."email" = btrim("users"."email") AND "users"."email" <> '')
);
--> statement-breakpoint
ALTER TABLE "check_photos" ADD CONSTRAINT "check_photos_check_id_equipment_checks_id_fk" FOREIGN KEY ("check_id") REFERENCES "public"."equipment_checks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment" ADD CONSTRAINT "equipment_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_checks" ADD CONSTRAINT "equipment_checks_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment_checks" ADD CONSTRAINT "equipment_checks_checked_by_id_users_id_fk" FOREIGN KEY ("checked_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_equipment_id_equipment_id_fk" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_reported_by_id_users_id_fk" FOREIGN KEY ("reported_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_decided_by_id_users_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_reservation_equipment_fk" FOREIGN KEY ("reservation_id","equipment_id") REFERENCES "public"."reservations"("id","equipment_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_borrower_id_users_id_fk" FOREIGN KEY ("borrower_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_equipment_owner_fk" FOREIGN KEY ("equipment_id","owner_id") REFERENCES "public"."equipment"("id","owner_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewed_user_id_users_id_fk" FOREIGN KEY ("reviewed_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reservation_equipment_fk" FOREIGN KEY ("reservation_id","equipment_id") REFERENCES "public"."reservations"("id","equipment_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "check_photos_check_idx" ON "check_photos" USING btree ("check_id");--> statement-breakpoint
CREATE INDEX "equipment_owner_idx" ON "equipment" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "equipment_published_category_idx" ON "equipment" USING btree ("category") WHERE "equipment"."published_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "equipment_checks_reservation_idx" ON "equipment_checks" USING btree ("reservation_id","checked_at");--> statement-breakpoint
CREATE INDEX "equipment_checks_author_idx" ON "equipment_checks" USING btree ("checked_by_id");--> statement-breakpoint
CREATE UNIQUE INDEX "equipment_checks_one_accepted_handover" ON "equipment_checks" USING btree ("reservation_id") WHERE "equipment_checks"."kind" = 'handover' AND "equipment_checks"."accepted";--> statement-breakpoint
CREATE INDEX "notifications_recipient_created_idx" ON "notifications" USING btree ("recipient_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_reservation_idx" ON "notifications" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_user_idx" ON "password_reset_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "repairs_equipment_reported_idx" ON "repairs" USING btree ("equipment_id","reported_at");--> statement-breakpoint
CREATE INDEX "repairs_reservation_equipment_idx" ON "repairs" USING btree ("reservation_id","equipment_id");--> statement-breakpoint
CREATE INDEX "repairs_reporter_idx" ON "repairs" USING btree ("reported_by_id");--> statement-breakpoint
CREATE INDEX "repairs_reviewer_idx" ON "repairs" USING btree ("decided_by_id");--> statement-breakpoint
CREATE INDEX "reservations_equipment_owner_idx" ON "reservations" USING btree ("equipment_id","owner_id");--> statement-breakpoint
CREATE INDEX "reservations_owner_status_idx" ON "reservations" USING btree ("owner_id","status");--> statement-breakpoint
CREATE INDEX "reservations_borrower_status_idx" ON "reservations" USING btree ("borrower_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_one_active_per_equipment" ON "reservations" USING btree ("equipment_id") WHERE "reservations"."status" = 'active';--> statement-breakpoint
CREATE INDEX "reviews_reservation_equipment_idx" ON "reviews" USING btree ("reservation_id","equipment_id");--> statement-breakpoint
CREATE INDEX "reviews_equipment_kind_idx" ON "reviews" USING btree ("equipment_id","kind");--> statement-breakpoint
CREATE INDEX "reviews_author_idx" ON "reviews" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "reviews_target_user_idx" ON "reviews" USING btree ("reviewed_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_unique_equipment_review" ON "reviews" USING btree ("reservation_id","author_id") WHERE "reviews"."kind" = 'equipment';--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_unique_student_review" ON "reviews" USING btree ("reservation_id","author_id","reviewed_user_id") WHERE "reviews"."kind" = 'student';--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_unique" ON "users" USING btree (lower("email"));--> statement-breakpoint
-- Drizzle Kit 0.31 does not model exclusion constraints. Preserve this guard in SQL migrations.
CREATE EXTENSION IF NOT EXISTS "btree_gist";--> statement-breakpoint
ALTER TABLE "reservations"
	ADD CONSTRAINT "reservations_no_overlapping_bookings"
	EXCLUDE USING gist (
		"equipment_id" WITH =,
		daterange("start_date", "end_date", '[)') WITH &&
	)
	WHERE ("status" IN ('confirmed', 'active'));
