import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  /**
   * The two autosave drops need IF EXISTS.
   *
   * `_pages_v.autosave` and its index were never CREATED by any migration —
   * they only ever reached a database through schema push in development, and
   * 20261128_105735 deliberately skipped them on the assumption that every
   * environment already had them. So on a from-scratch `payload migrate` the
   * column does not exist and this file aborted with
   * `index "_pages_v_autosave_idx" does not exist`, taking the whole chain
   * (including the super-admin migration after it) down with it.
   *
   * IF EXISTS keeps both paths correct: it still drops them where push had
   * created them, and is a no-op on a fresh build.
   */
  await db.execute(sql`
   DROP INDEX IF EXISTS "_pages_v_autosave_idx";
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
  ALTER TABLE "_pages_v" DROP COLUMN IF EXISTS "autosave";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_pages_v" ADD COLUMN "autosave" boolean;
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
  ALTER TABLE "users" DROP COLUMN "permissions_edit_settings";`)
}
