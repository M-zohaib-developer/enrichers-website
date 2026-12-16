import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_consultation_qualifier" ADD COLUMN "reassurance" varchar;
  ALTER TABLE "_pages_v_blocks_consultation_qualifier" ADD COLUMN "reassurance" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_consultation_qualifier" DROP COLUMN "reassurance";
  ALTER TABLE "_pages_v_blocks_consultation_qualifier" DROP COLUMN "reassurance";`)
}
