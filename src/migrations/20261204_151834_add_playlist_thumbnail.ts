import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  /**
   * Skip entirely when the table is not there yet.
   *
   * The videoGallery tables were created by schema push in development and no
   * migration ever had a `CREATE TABLE` for them, so on a from-scratch
   * `payload migrate` this file aborted with
   * `relation "pages_blocks_video_gallery_manual_playlists" does not exist`.
   *
   * A fresh database now gets these tables from the later catch-up migration,
   * which already includes `thumbnail_id` — so there is nothing for this file
   * to add, and skipping is the correct outcome rather than a workaround. On a
   * database that was pushed, the table exists and the ALTERs run as before.
   */
  const { rows } = (await db.execute(
    sql`SELECT to_regclass('public.pages_blocks_video_gallery_manual_playlists') IS NOT NULL AS present`,
  )) as unknown as { rows: { present: boolean }[] }
  if (!rows?.[0]?.present) return

  await db.execute(sql`
   ALTER TABLE "pages_blocks_video_gallery_manual_playlists" ADD COLUMN "thumbnail_id" integer;
  ALTER TABLE "_pages_v_blocks_video_gallery_manual_playlists" ADD COLUMN "thumbnail_id" integer;
  ALTER TABLE "pages_blocks_video_gallery_manual_playlists" ADD CONSTRAINT "pages_blocks_video_gallery_manual_playlists_thumbnail_id_media_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_video_gallery_manual_playlists" ADD CONSTRAINT "_pages_v_blocks_video_gallery_manual_playlists_thumbnail_id_media_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_video_gallery_manual_playlists_thumbnail_idx" ON "pages_blocks_video_gallery_manual_playlists" USING btree ("thumbnail_id");
  CREATE INDEX "_pages_v_blocks_video_gallery_manual_playlists_thumbnail_idx" ON "_pages_v_blocks_video_gallery_manual_playlists" USING btree ("thumbnail_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_video_gallery_manual_playlists" DROP CONSTRAINT "pages_blocks_video_gallery_manual_playlists_thumbnail_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_video_gallery_manual_playlists" DROP CONSTRAINT "_pages_v_blocks_video_gallery_manual_playlists_thumbnail_id_media_id_fk";
  
  DROP INDEX "pages_blocks_video_gallery_manual_playlists_thumbnail_idx";
  DROP INDEX "_pages_v_blocks_video_gallery_manual_playlists_thumbnail_idx";
  ALTER TABLE "pages_blocks_video_gallery_manual_playlists" DROP COLUMN "thumbnail_id";
  ALTER TABLE "_pages_v_blocks_video_gallery_manual_playlists" DROP COLUMN "thumbnail_id";`)
}
