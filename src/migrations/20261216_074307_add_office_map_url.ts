import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_service_hero_primary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum_pages_blocks_service_hero_secondary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum_pages_blocks_service_hero_tertiary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum_pages_blocks_service_hero_quaternary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_primary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_secondary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_tertiary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_quaternary_icon" AS ENUM('none', 'windows', 'googlePlay', 'appStore');
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "primary_icon" "enum_pages_blocks_service_hero_primary_icon" DEFAULT 'none';
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "secondary_icon" "enum_pages_blocks_service_hero_secondary_icon" DEFAULT 'none';
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "tertiary_icon" "enum_pages_blocks_service_hero_tertiary_icon" DEFAULT 'none';
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "quaternary_icon" "enum_pages_blocks_service_hero_quaternary_icon" DEFAULT 'none';
  ALTER TABLE "pages_blocks_contact_details_offices" ADD COLUMN "map_url" varchar;
  ALTER TABLE "pages_blocks_knowledge_hero" ADD COLUMN "cta_label" varchar;
  ALTER TABLE "pages_blocks_knowledge_hero" ADD COLUMN "cta_url" varchar;
  ALTER TABLE "pages_blocks_knowledge_hero" ADD COLUMN "cta_show_whats_app_icon" boolean DEFAULT true;
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "in_article_cta_label" varchar DEFAULT 'Book Consultation';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "in_article_cta_url" varchar DEFAULT '/contact-us/#consultation';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "all_articles_link_label" varchar DEFAULT 'All articles';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "all_articles_link_url" varchar DEFAULT '/blogs/';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "closing_cta_heading" varchar DEFAULT 'Ready to Begin Your Investment Journey?';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "closing_cta_body" varchar DEFAULT 'Open your PMEX or PSX trading account online with guidance from our team throughout the account opening process.';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "closing_cta_button_label" varchar DEFAULT 'Open My Account';
  ALTER TABLE "pages_blocks_article_detail" ADD COLUMN "closing_cta_button_url" varchar DEFAULT '/open-account/';
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "primary_icon" "enum__pages_v_blocks_service_hero_primary_icon" DEFAULT 'none';
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "secondary_icon" "enum__pages_v_blocks_service_hero_secondary_icon" DEFAULT 'none';
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "tertiary_icon" "enum__pages_v_blocks_service_hero_tertiary_icon" DEFAULT 'none';
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "quaternary_icon" "enum__pages_v_blocks_service_hero_quaternary_icon" DEFAULT 'none';
  ALTER TABLE "_pages_v_blocks_contact_details_offices" ADD COLUMN "map_url" varchar;
  ALTER TABLE "_pages_v_blocks_knowledge_hero" ADD COLUMN "cta_label" varchar;
  ALTER TABLE "_pages_v_blocks_knowledge_hero" ADD COLUMN "cta_url" varchar;
  ALTER TABLE "_pages_v_blocks_knowledge_hero" ADD COLUMN "cta_show_whats_app_icon" boolean DEFAULT true;
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "in_article_cta_label" varchar DEFAULT 'Book Consultation';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "in_article_cta_url" varchar DEFAULT '/contact-us/#consultation';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "all_articles_link_label" varchar DEFAULT 'All articles';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "all_articles_link_url" varchar DEFAULT '/blogs/';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "closing_cta_heading" varchar DEFAULT 'Ready to Begin Your Investment Journey?';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "closing_cta_body" varchar DEFAULT 'Open your PMEX or PSX trading account online with guidance from our team throughout the account opening process.';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "closing_cta_button_label" varchar DEFAULT 'Open My Account';
  ALTER TABLE "_pages_v_blocks_article_detail" ADD COLUMN "closing_cta_button_url" varchar DEFAULT '/open-account/';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "primary_icon";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "secondary_icon";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "tertiary_icon";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "quaternary_icon";
  ALTER TABLE "pages_blocks_contact_details_offices" DROP COLUMN "map_url";
  ALTER TABLE "pages_blocks_knowledge_hero" DROP COLUMN "cta_label";
  ALTER TABLE "pages_blocks_knowledge_hero" DROP COLUMN "cta_url";
  ALTER TABLE "pages_blocks_knowledge_hero" DROP COLUMN "cta_show_whats_app_icon";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "in_article_cta_label";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "in_article_cta_url";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "all_articles_link_label";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "all_articles_link_url";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "closing_cta_heading";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "closing_cta_body";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "closing_cta_button_label";
  ALTER TABLE "pages_blocks_article_detail" DROP COLUMN "closing_cta_button_url";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "primary_icon";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "secondary_icon";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "tertiary_icon";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "quaternary_icon";
  ALTER TABLE "_pages_v_blocks_contact_details_offices" DROP COLUMN "map_url";
  ALTER TABLE "_pages_v_blocks_knowledge_hero" DROP COLUMN "cta_label";
  ALTER TABLE "_pages_v_blocks_knowledge_hero" DROP COLUMN "cta_url";
  ALTER TABLE "_pages_v_blocks_knowledge_hero" DROP COLUMN "cta_show_whats_app_icon";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "in_article_cta_label";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "in_article_cta_url";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "all_articles_link_label";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "all_articles_link_url";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "closing_cta_heading";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "closing_cta_body";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "closing_cta_button_label";
  ALTER TABLE "_pages_v_blocks_article_detail" DROP COLUMN "closing_cta_button_url";
  DROP TYPE "public"."enum_pages_blocks_service_hero_primary_icon";
  DROP TYPE "public"."enum_pages_blocks_service_hero_secondary_icon";
  DROP TYPE "public"."enum_pages_blocks_service_hero_tertiary_icon";
  DROP TYPE "public"."enum_pages_blocks_service_hero_quaternary_icon";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_primary_icon";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_secondary_icon";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_tertiary_icon";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_quaternary_icon";`)
}
