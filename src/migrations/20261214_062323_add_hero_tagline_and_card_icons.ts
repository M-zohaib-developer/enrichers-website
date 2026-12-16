import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_pages_blocks_business_group_cards_items_icon" ADD VALUE 'markets';
  ALTER TYPE "public"."enum_pages_blocks_business_group_cards_items_icon" ADD VALUE 'consultancy';
  ALTER TYPE "public"."enum__pages_v_blocks_business_group_cards_items_icon" ADD VALUE 'markets';
  ALTER TYPE "public"."enum__pages_v_blocks_business_group_cards_items_icon" ADD VALUE 'consultancy';
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "tagline" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "tagline" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DEFAULT 'document'::text;
  DROP TYPE "public"."enum_pages_blocks_business_group_cards_items_icon";
  CREATE TYPE "public"."enum_pages_blocks_business_group_cards_items_icon" AS ENUM('document', 'development', 'agriculture', 'research', 'hospitality');
  ALTER TABLE "pages_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DEFAULT 'document'::"public"."enum_pages_blocks_business_group_cards_items_icon";
  ALTER TABLE "pages_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DATA TYPE "public"."enum_pages_blocks_business_group_cards_items_icon" USING "icon"::"public"."enum_pages_blocks_business_group_cards_items_icon";
  ALTER TABLE "_pages_v_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DEFAULT 'document'::text;
  DROP TYPE "public"."enum__pages_v_blocks_business_group_cards_items_icon";
  CREATE TYPE "public"."enum__pages_v_blocks_business_group_cards_items_icon" AS ENUM('document', 'development', 'agriculture', 'research', 'hospitality');
  ALTER TABLE "_pages_v_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DEFAULT 'document'::"public"."enum__pages_v_blocks_business_group_cards_items_icon";
  ALTER TABLE "_pages_v_blocks_business_group_cards_items" ALTER COLUMN "icon" SET DATA TYPE "public"."enum__pages_v_blocks_business_group_cards_items_icon" USING "icon"::"public"."enum__pages_v_blocks_business_group_cards_items_icon";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "tagline";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "tagline";`)
}
