import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  /**
   * The enum change MUST be its own statement.
   *
   * Postgres refuses `ALTER TYPE … ADD VALUE` when it arrives as part of a
   * multi-command string ("cannot be executed from a function or multi-command
   * string"), which is what `migrate:create` generated — it bundled this line
   * with the fifteen statements below, and `npm run verify:migrations` failed
   * on it. On Postgres 12+ the statement is fine inside a transaction as long
   * as the new value is not *used* in the same transaction, and nothing here
   * writes a 'super-admin' row, so a separate execute is all it needs.
   */
  await db.execute(
    sql`ALTER TYPE "public"."enum_users_role" ADD VALUE 'super-admin' BEFORE 'admin'`,
  )

  /**
   * The site_settings and product_range_tabs columns below are catch-up, not
   * part of the super-admin work: the Settings "SEO & Analytics" tab and the
   * product-range tab image reached dev through schema push and never got a
   * migration of their own (20261203_143434_add_seo_fields is about the SEO
   * plugin's meta_image_id, not these). They ride along here because this is
   * the diff that finally covers them — without them a fresh server would be
   * missing four Settings columns and an image relation.
   */
  await db.execute(sql`
  ALTER TABLE "pages_blocks_product_range_tabs" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_product_range_tabs" ADD COLUMN "image_id" integer;
  ALTER TABLE "users" ADD COLUMN "permissions_super_admin" boolean;
  ALTER TABLE "users" ADD COLUMN "allowed_blocks" jsonb;
  ALTER TABLE "users" ADD COLUMN "allowed_settings_tabs" jsonb;
  ALTER TABLE "site_settings" ADD COLUMN "ga_measurement_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "gtm_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "google_site_verification" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "bing_site_verification" varchar;
  ALTER TABLE "pages_blocks_product_range_tabs" ADD CONSTRAINT "pages_blocks_product_range_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_product_range_tabs" ADD CONSTRAINT "_pages_v_blocks_product_range_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_product_range_tabs_image_idx" ON "pages_blocks_product_range_tabs" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_product_range_tabs_image_idx" ON "_pages_v_blocks_product_range_tabs" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  /**
   * Demote super admins before the enum loses the value.
   *
   * The generated rollback recreates enum_users_role without 'super-admin' and
   * then casts the column back with `USING "role"::enum_users_role`. Any row
   * still holding 'super-admin' makes that cast fail with "invalid input value
   * for enum", so the rollback would abort halfway. Dropping them to 'admin'
   * first keeps `down` runnable — they keep every capability except the ones
   * this migration introduced, which is the correct meaning of rolling back.
   */
  await db.execute(sql`UPDATE "users" SET "role" = 'admin' WHERE "role" = 'super-admin'`)

  await db.execute(sql`
   ALTER TABLE "pages_blocks_product_range_tabs" DROP CONSTRAINT "pages_blocks_product_range_tabs_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_product_range_tabs" DROP CONSTRAINT "_pages_v_blocks_product_range_tabs_image_id_media_id_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'editor'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'editor'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "pages_blocks_product_range_tabs_image_idx";
  DROP INDEX "_pages_v_blocks_product_range_tabs_image_idx";
  ALTER TABLE "pages_blocks_product_range_tabs" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_product_range_tabs" DROP COLUMN "image_id";
  ALTER TABLE "users" DROP COLUMN "permissions_super_admin";
  ALTER TABLE "users" DROP COLUMN "allowed_blocks";
  ALTER TABLE "users" DROP COLUMN "allowed_settings_tabs";
  ALTER TABLE "site_settings" DROP COLUMN "ga_measurement_id";
  ALTER TABLE "site_settings" DROP COLUMN "gtm_id";
  ALTER TABLE "site_settings" DROP COLUMN "google_site_verification";
  ALTER TABLE "site_settings" DROP COLUMN "bing_site_verification";`)
}
