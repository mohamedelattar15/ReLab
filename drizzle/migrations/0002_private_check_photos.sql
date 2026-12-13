ALTER TABLE "check_photos" ADD COLUMN "content_type" text;--> statement-breakpoint
ALTER TABLE "check_photos" ADD COLUMN "contents" "bytea";--> statement-breakpoint
ALTER TABLE "check_photos" ADD CONSTRAINT "check_photos_content_valid" CHECK (
    ("check_photos"."contents" IS NULL AND "check_photos"."content_type" IS NULL)
    OR ("check_photos"."content_type" IS NOT NULL AND "check_photos"."contents" IS NOT NULL
      AND "check_photos"."content_type" IN ('image/jpeg', 'image/png', 'image/webp')
      AND octet_length("check_photos"."contents") BETWEEN 1 AND 1048576)
  );