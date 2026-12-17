import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the Settings → Pop-ups config to the `site_settings` global: a newsletter
 * pop-up group and an enquiry pop-up group, each with an enable flag, a form
 * relationship (FK to `forms`), a delay, a show-frequency enum, and the display
 * copy. Mirrors the columns Payload's schema push creates in development.
 *
 * Only the pop-up columns are touched here. `payload migrate:create` also
 * surfaced unrelated drift for other blocks (skardu feature tables, image-fit,
 * background tint enum values) — those belong to their own feature migrations
 * and are deliberately left out of this one.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_newsletter_popup_frequency" AS ENUM('once', 'session', 'always');
  CREATE TYPE "public"."enum_site_settings_enquiry_popup_frequency" AS ENUM('once', 'session', 'always');
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_form_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_delay_seconds" numeric DEFAULT 20;
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_frequency" "enum_site_settings_newsletter_popup_frequency" DEFAULT 'once';
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_eyebrow" varchar DEFAULT 'ENRICHERS INVESTMENT GROUP';
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_heading" varchar DEFAULT 'Stay Ahead of the Market.';
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_body" varchar DEFAULT 'Get the latest market insights, investment research, financial news and updates delivered straight to your inbox.';
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_consent_text" varchar DEFAULT 'By subscribing, you agree to receive email communications from Enrichers Investment Group. You can unsubscribe at any time.';
  ALTER TABLE "site_settings" ADD COLUMN "newsletter_popup_dismiss_label" varchar DEFAULT 'Maybe Later';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_form_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_delay_seconds" numeric DEFAULT 45;
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_frequency" "enum_site_settings_enquiry_popup_frequency" DEFAULT 'once';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_eyebrow" varchar DEFAULT 'ENRICHERS INVESTMENT GROUP';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_heading" varchar DEFAULT 'Let''s Talk About Your Investment Goals.';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_body" varchar DEFAULT 'Interested in exploring investment opportunities? Share your details and our representative will get in touch.';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_consent_text" varchar DEFAULT 'By submitting, you agree to be contacted by an Enrichers representative regarding your enquiry.';
  ALTER TABLE "site_settings" ADD COLUMN "enquiry_popup_dismiss_label" varchar DEFAULT 'Maybe Later';
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_newsletter_popup_form_id_forms_id_fk" FOREIGN KEY ("newsletter_popup_form_id") REFERENCES "public"."forms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_enquiry_popup_form_id_forms_id_fk" FOREIGN KEY ("enquiry_popup_form_id") REFERENCES "public"."forms"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "site_settings_newsletter_popup_newsletter_popup_form_idx" ON "site_settings" USING btree ("newsletter_popup_form_id");
  CREATE INDEX "site_settings_enquiry_popup_enquiry_popup_form_idx" ON "site_settings" USING btree ("enquiry_popup_form_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "site_settings_newsletter_popup_newsletter_popup_form_idx";
  DROP INDEX "site_settings_enquiry_popup_enquiry_popup_form_idx";
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_newsletter_popup_form_id_forms_id_fk";
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_enquiry_popup_form_id_forms_id_fk";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_form_id";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_delay_seconds";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_frequency";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_eyebrow";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_heading";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_body";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_consent_text";
  ALTER TABLE "site_settings" DROP COLUMN "newsletter_popup_dismiss_label";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_form_id";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_delay_seconds";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_frequency";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_eyebrow";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_heading";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_body";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_consent_text";
  ALTER TABLE "site_settings" DROP COLUMN "enquiry_popup_dismiss_label";
  DROP TYPE "public"."enum_site_settings_newsletter_popup_frequency";
  DROP TYPE "public"."enum_site_settings_enquiry_popup_frequency";`)
}
