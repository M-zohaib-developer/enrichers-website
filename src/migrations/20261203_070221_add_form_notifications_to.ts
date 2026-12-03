import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "_pages_v_autosave_idx";
  ALTER TABLE "users" ADD COLUMN "permissions_create_pages" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_edit_pages" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_submit_for_approval" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_approve_publish" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_delete_pages" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_manage_media" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_manage_forms" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_edit_header_footer" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_manage_users" boolean;
  ALTER TABLE "users" ADD COLUMN "permissions_edit_settings" boolean;
  ALTER TABLE "forms" ADD COLUMN "notifications_to" varchar;
  ALTER TABLE "_pages_v" DROP COLUMN "autosave";
  ALTER TABLE "site_settings" DROP COLUMN "notifications_to";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_pages_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "site_settings" ADD COLUMN "notifications_to" varchar DEFAULT 'connect@enrichers.com.pk';
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  ALTER TABLE "users" DROP COLUMN "permissions_create_pages";
  ALTER TABLE "users" DROP COLUMN "permissions_edit_pages";
  ALTER TABLE "users" DROP COLUMN "permissions_submit_for_approval";
  ALTER TABLE "users" DROP COLUMN "permissions_approve_publish";
  ALTER TABLE "users" DROP COLUMN "permissions_delete_pages";
  ALTER TABLE "users" DROP COLUMN "permissions_manage_media";
  ALTER TABLE "users" DROP COLUMN "permissions_manage_forms";
  ALTER TABLE "users" DROP COLUMN "permissions_edit_header_footer";
  ALTER TABLE "users" DROP COLUMN "permissions_manage_users";
  ALTER TABLE "users" DROP COLUMN "permissions_edit_settings";
  ALTER TABLE "forms" DROP COLUMN "notifications_to";`)
}
