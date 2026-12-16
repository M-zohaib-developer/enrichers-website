import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_licensing_credentials_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum_pages_blocks_consultation_qualifier_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum_pages_blocks_skardu_hotel_feature_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum_pages_blocks_account_faq_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum__pages_v_blocks_licensing_credentials_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum__pages_v_blocks_consultation_qualifier_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum__pages_v_blocks_skardu_hotel_feature_background" AS ENUM('default', 'tint');
  CREATE TYPE "public"."enum__pages_v_blocks_account_faq_background" AS ENUM('default', 'tint');
  ALTER TABLE "pages_blocks_licensing_credentials" ADD COLUMN "background" "enum_pages_blocks_licensing_credentials_background" DEFAULT 'default';
  ALTER TABLE "pages_blocks_consultation_qualifier" ADD COLUMN "background" "enum_pages_blocks_consultation_qualifier_background" DEFAULT 'default';
  ALTER TABLE "pages_blocks_skardu_hotel_feature" ADD COLUMN "background" "enum_pages_blocks_skardu_hotel_feature_background" DEFAULT 'default';
  ALTER TABLE "pages_blocks_account_faq" ADD COLUMN "background" "enum_pages_blocks_account_faq_background" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_licensing_credentials" ADD COLUMN "background" "enum__pages_v_blocks_licensing_credentials_background" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_consultation_qualifier" ADD COLUMN "background" "enum__pages_v_blocks_consultation_qualifier_background" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" ADD COLUMN "background" "enum__pages_v_blocks_skardu_hotel_feature_background" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_account_faq" ADD COLUMN "background" "enum__pages_v_blocks_account_faq_background" DEFAULT 'default';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_licensing_credentials" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_consultation_qualifier" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_skardu_hotel_feature" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_account_faq" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_licensing_credentials" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_consultation_qualifier" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_account_faq" DROP COLUMN "background";
  DROP TYPE "public"."enum_pages_blocks_licensing_credentials_background";
  DROP TYPE "public"."enum_pages_blocks_consultation_qualifier_background";
  DROP TYPE "public"."enum_pages_blocks_skardu_hotel_feature_background";
  DROP TYPE "public"."enum_pages_blocks_account_faq_background";
  DROP TYPE "public"."enum__pages_v_blocks_licensing_credentials_background";
  DROP TYPE "public"."enum__pages_v_blocks_consultation_qualifier_background";
  DROP TYPE "public"."enum__pages_v_blocks_skardu_hotel_feature_background";
  DROP TYPE "public"."enum__pages_v_blocks_account_faq_background";`)
}
