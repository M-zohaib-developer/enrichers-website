import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_image_text_feature_image_fit" AS ENUM('cover', 'contain');
  CREATE TYPE "public"."enum__pages_v_blocks_image_text_feature_image_fit" AS ENUM('cover', 'contain');
  ALTER TABLE "pages_blocks_image_text_feature" ADD COLUMN "image_fit" "enum_pages_blocks_image_text_feature_image_fit" DEFAULT 'cover';
  ALTER TABLE "_pages_v_blocks_image_text_feature" ADD COLUMN "image_fit" "enum__pages_v_blocks_image_text_feature_image_fit" DEFAULT 'cover';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_image_text_feature" DROP COLUMN "image_fit";
  ALTER TABLE "_pages_v_blocks_image_text_feature" DROP COLUMN "image_fit";
  DROP TYPE "public"."enum_pages_blocks_image_text_feature_image_fit";
  DROP TYPE "public"."enum__pages_v_blocks_image_text_feature_image_fit";`)
}
