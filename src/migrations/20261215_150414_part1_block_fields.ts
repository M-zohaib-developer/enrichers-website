import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_service_hero_tertiary_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_pages_blocks_service_hero_quaternary_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_pages_blocks_requirements_checklist_display_as" AS ENUM('list', 'tabs');
  CREATE TYPE "public"."enum_pages_blocks_rich_text_block_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_pages_blocks_success_stories_background" AS ENUM('surface', 'sunken');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_tertiary_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__pages_v_blocks_service_hero_quaternary_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__pages_v_blocks_requirements_checklist_display_as" AS ENUM('list', 'tabs');
  CREATE TYPE "public"."enum__pages_v_blocks_rich_text_block_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__pages_v_blocks_success_stories_background" AS ENUM('surface', 'sunken');
  ALTER TYPE "public"."enum_pages_blocks_rich_text_block_background" ADD VALUE 'notice';
  ALTER TYPE "public"."enum__pages_v_blocks_rich_text_block_background" ADD VALUE 'notice';
  CREATE TABLE "pages_blocks_service_hero_hero_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "pages_blocks_ready_when_you_are_offices" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"map_url" varchar
  );
  
  CREATE TABLE "pages_blocks_knowledge_hero_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "pages_blocks_agriculture_feature_chip_groups_chips" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "pages_blocks_agriculture_feature_chip_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "pages_blocks_success_stories_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"quote" varchar,
  	"name" varchar,
  	"role" varchar
  );
  
  CREATE TABLE "pages_blocks_success_stories_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"alt" varchar,
  	"caption" varchar
  );
  
  CREATE TABLE "pages_blocks_success_stories" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"section_id" varchar DEFAULT 'success-stories',
  	"eyebrow" varchar DEFAULT 'Success stories',
  	"heading" varchar DEFAULT 'What our clients say',
  	"intro" varchar,
  	"background" "enum_pages_blocks_success_stories_background" DEFAULT 'surface',
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_service_hero_hero_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_ready_when_you_are_offices" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"map_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_knowledge_hero_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_agriculture_feature_chip_groups_chips" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_agriculture_feature_chip_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_success_stories_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote" varchar,
  	"name" varchar,
  	"role" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_success_stories_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"alt" varchar,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_success_stories" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"section_id" varchar DEFAULT 'success-stories',
  	"eyebrow" varchar DEFAULT 'Success stories',
  	"heading" varchar DEFAULT 'What our clients say',
  	"intro" varchar,
  	"background" "enum__pages_v_blocks_success_stories_background" DEFAULT 'surface',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "media_image_quality_warnings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"code" varchar,
  	"message" varchar
  );
  
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "heading_line_two" varchar;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "hero_images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "tertiary_label" varchar;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "tertiary_url" varchar;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "tertiary_variant" "enum_pages_blocks_service_hero_tertiary_variant" DEFAULT 'primary';
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "quaternary_label" varchar;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "quaternary_url" varchar;
  ALTER TABLE "pages_blocks_service_hero" ADD COLUMN "quaternary_variant" "enum_pages_blocks_service_hero_quaternary_variant" DEFAULT 'primary';
  ALTER TABLE "pages_blocks_tabbed_content_tabs" ADD COLUMN "button_label" varchar;
  ALTER TABLE "pages_blocks_tabbed_content_tabs" ADD COLUMN "button_url" varchar;
  ALTER TABLE "pages_blocks_tabbed_content_tabs" ADD COLUMN "button_new_tab" boolean DEFAULT false;
  ALTER TABLE "pages_blocks_requirements_checklist" ADD COLUMN "display_as" "enum_pages_blocks_requirements_checklist_display_as" DEFAULT 'list';
  ALTER TABLE "pages_blocks_market_hero" ADD COLUMN "hero_images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "pages_blocks_account_opening_steps_steps" ADD COLUMN "duration" varchar;
  ALTER TABLE "pages_blocks_knowledge_hero" ADD COLUMN "images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "pages_blocks_rich_text_block" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_rich_text_block" ADD COLUMN "button_label" varchar;
  ALTER TABLE "pages_blocks_rich_text_block" ADD COLUMN "button_url" varchar;
  ALTER TABLE "pages_blocks_rich_text_block" ADD COLUMN "button_variant" "enum_pages_blocks_rich_text_block_button_variant" DEFAULT 'primary';
  ALTER TABLE "pages_blocks_rich_text_block" ADD COLUMN "button_new_tab" boolean DEFAULT false;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "heading_line_two" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "hero_images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "tertiary_label" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "tertiary_url" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "tertiary_variant" "enum__pages_v_blocks_service_hero_tertiary_variant" DEFAULT 'primary';
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "quaternary_label" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "quaternary_url" varchar;
  ALTER TABLE "_pages_v_blocks_service_hero" ADD COLUMN "quaternary_variant" "enum__pages_v_blocks_service_hero_quaternary_variant" DEFAULT 'primary';
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" ADD COLUMN "button_label" varchar;
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" ADD COLUMN "button_url" varchar;
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" ADD COLUMN "button_new_tab" boolean DEFAULT false;
  ALTER TABLE "_pages_v_blocks_requirements_checklist" ADD COLUMN "display_as" "enum__pages_v_blocks_requirements_checklist_display_as" DEFAULT 'list';
  ALTER TABLE "_pages_v_blocks_market_hero" ADD COLUMN "hero_images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "_pages_v_blocks_account_opening_steps_steps" ADD COLUMN "duration" varchar;
  ALTER TABLE "_pages_v_blocks_knowledge_hero" ADD COLUMN "images_interval_ms" numeric DEFAULT 5000;
  ALTER TABLE "_pages_v_blocks_rich_text_block" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_rich_text_block" ADD COLUMN "button_label" varchar;
  ALTER TABLE "_pages_v_blocks_rich_text_block" ADD COLUMN "button_url" varchar;
  ALTER TABLE "_pages_v_blocks_rich_text_block" ADD COLUMN "button_variant" "enum__pages_v_blocks_rich_text_block_button_variant" DEFAULT 'primary';
  ALTER TABLE "_pages_v_blocks_rich_text_block" ADD COLUMN "button_new_tab" boolean DEFAULT false;
  ALTER TABLE "media" ADD COLUMN "image_quality_status" varchar;
  ALTER TABLE "media" ADD COLUMN "image_quality_format" varchar;
  ALTER TABLE "media" ADD COLUMN "image_quality_checked_at" timestamp(3) with time zone;
  ALTER TABLE "media" ADD COLUMN "image_quality_width" numeric;
  ALTER TABLE "media" ADD COLUMN "image_quality_height" numeric;
  ALTER TABLE "media" ADD COLUMN "image_quality_aspect_ratio" numeric;
  ALTER TABLE "media" ADD COLUMN "image_quality_filesize_bytes" numeric;
  ALTER TABLE "header" ADD COLUMN "login_cta_link_label" varchar;
  ALTER TABLE "header" ADD COLUMN "login_cta_link_url" varchar DEFAULT '/';
  ALTER TABLE "header" ADD COLUMN "login_cta_link_file_id" integer;
  ALTER TABLE "header" ADD COLUMN "login_cta_link_new_tab" boolean DEFAULT false;
  ALTER TABLE "header" ADD COLUMN "risk_notice_show_on_path_prefix" varchar;
  ALTER TABLE "pages_blocks_service_hero_hero_images" ADD CONSTRAINT "pages_blocks_service_hero_hero_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_service_hero_hero_images" ADD CONSTRAINT "pages_blocks_service_hero_hero_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_service_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_ready_when_you_are_offices" ADD CONSTRAINT "pages_blocks_ready_when_you_are_offices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_ready_when_you_are"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_knowledge_hero_images" ADD CONSTRAINT "pages_blocks_knowledge_hero_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_knowledge_hero_images" ADD CONSTRAINT "pages_blocks_knowledge_hero_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_knowledge_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_agriculture_feature_chip_groups_chips" ADD CONSTRAINT "pages_blocks_agriculture_feature_chip_groups_chips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_agriculture_feature_chip_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_agriculture_feature_chip_groups" ADD CONSTRAINT "pages_blocks_agriculture_feature_chip_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_agriculture_feature"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_success_stories_testimonials" ADD CONSTRAINT "pages_blocks_success_stories_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_success_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_success_stories_images" ADD CONSTRAINT "pages_blocks_success_stories_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_success_stories_images" ADD CONSTRAINT "pages_blocks_success_stories_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_success_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_success_stories" ADD CONSTRAINT "pages_blocks_success_stories_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_service_hero_hero_images" ADD CONSTRAINT "_pages_v_blocks_service_hero_hero_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_service_hero_hero_images" ADD CONSTRAINT "_pages_v_blocks_service_hero_hero_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_service_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_ready_when_you_are_offices" ADD CONSTRAINT "_pages_v_blocks_ready_when_you_are_offices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_ready_when_you_are"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_knowledge_hero_images" ADD CONSTRAINT "_pages_v_blocks_knowledge_hero_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_knowledge_hero_images" ADD CONSTRAINT "_pages_v_blocks_knowledge_hero_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_knowledge_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_agriculture_feature_chip_groups_chips" ADD CONSTRAINT "_pages_v_blocks_agriculture_feature_chip_groups_chips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_agriculture_feature_chip_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_agriculture_feature_chip_groups" ADD CONSTRAINT "_pages_v_blocks_agriculture_feature_chip_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_agriculture_feature"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_success_stories_testimonials" ADD CONSTRAINT "_pages_v_blocks_success_stories_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_success_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_success_stories_images" ADD CONSTRAINT "_pages_v_blocks_success_stories_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_success_stories_images" ADD CONSTRAINT "_pages_v_blocks_success_stories_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_success_stories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_success_stories" ADD CONSTRAINT "_pages_v_blocks_success_stories_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_image_quality_warnings" ADD CONSTRAINT "media_image_quality_warnings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_service_hero_hero_images_order_idx" ON "pages_blocks_service_hero_hero_images" USING btree ("_order");
  CREATE INDEX "pages_blocks_service_hero_hero_images_parent_id_idx" ON "pages_blocks_service_hero_hero_images" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_service_hero_hero_images_image_idx" ON "pages_blocks_service_hero_hero_images" USING btree ("image_id");
  CREATE INDEX "pages_blocks_ready_when_you_are_offices_order_idx" ON "pages_blocks_ready_when_you_are_offices" USING btree ("_order");
  CREATE INDEX "pages_blocks_ready_when_you_are_offices_parent_id_idx" ON "pages_blocks_ready_when_you_are_offices" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_knowledge_hero_images_order_idx" ON "pages_blocks_knowledge_hero_images" USING btree ("_order");
  CREATE INDEX "pages_blocks_knowledge_hero_images_parent_id_idx" ON "pages_blocks_knowledge_hero_images" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_knowledge_hero_images_image_idx" ON "pages_blocks_knowledge_hero_images" USING btree ("image_id");
  CREATE INDEX "pages_blocks_agriculture_feature_chip_groups_chips_order_idx" ON "pages_blocks_agriculture_feature_chip_groups_chips" USING btree ("_order");
  CREATE INDEX "pages_blocks_agriculture_feature_chip_groups_chips_parent_id_idx" ON "pages_blocks_agriculture_feature_chip_groups_chips" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_agriculture_feature_chip_groups_order_idx" ON "pages_blocks_agriculture_feature_chip_groups" USING btree ("_order");
  CREATE INDEX "pages_blocks_agriculture_feature_chip_groups_parent_id_idx" ON "pages_blocks_agriculture_feature_chip_groups" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_success_stories_testimonials_order_idx" ON "pages_blocks_success_stories_testimonials" USING btree ("_order");
  CREATE INDEX "pages_blocks_success_stories_testimonials_parent_id_idx" ON "pages_blocks_success_stories_testimonials" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_success_stories_images_order_idx" ON "pages_blocks_success_stories_images" USING btree ("_order");
  CREATE INDEX "pages_blocks_success_stories_images_parent_id_idx" ON "pages_blocks_success_stories_images" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_success_stories_images_image_idx" ON "pages_blocks_success_stories_images" USING btree ("image_id");
  CREATE INDEX "pages_blocks_success_stories_order_idx" ON "pages_blocks_success_stories" USING btree ("_order");
  CREATE INDEX "pages_blocks_success_stories_parent_id_idx" ON "pages_blocks_success_stories" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_success_stories_path_idx" ON "pages_blocks_success_stories" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_service_hero_hero_images_order_idx" ON "_pages_v_blocks_service_hero_hero_images" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_service_hero_hero_images_parent_id_idx" ON "_pages_v_blocks_service_hero_hero_images" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_service_hero_hero_images_image_idx" ON "_pages_v_blocks_service_hero_hero_images" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_ready_when_you_are_offices_order_idx" ON "_pages_v_blocks_ready_when_you_are_offices" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_ready_when_you_are_offices_parent_id_idx" ON "_pages_v_blocks_ready_when_you_are_offices" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_knowledge_hero_images_order_idx" ON "_pages_v_blocks_knowledge_hero_images" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_knowledge_hero_images_parent_id_idx" ON "_pages_v_blocks_knowledge_hero_images" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_knowledge_hero_images_image_idx" ON "_pages_v_blocks_knowledge_hero_images" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_agriculture_feature_chip_groups_chips_order_idx" ON "_pages_v_blocks_agriculture_feature_chip_groups_chips" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_agriculture_feature_chip_groups_chips_parent_id_idx" ON "_pages_v_blocks_agriculture_feature_chip_groups_chips" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_agriculture_feature_chip_groups_order_idx" ON "_pages_v_blocks_agriculture_feature_chip_groups" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_agriculture_feature_chip_groups_parent_id_idx" ON "_pages_v_blocks_agriculture_feature_chip_groups" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_success_stories_testimonials_order_idx" ON "_pages_v_blocks_success_stories_testimonials" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_success_stories_testimonials_parent_id_idx" ON "_pages_v_blocks_success_stories_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_success_stories_images_order_idx" ON "_pages_v_blocks_success_stories_images" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_success_stories_images_parent_id_idx" ON "_pages_v_blocks_success_stories_images" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_success_stories_images_image_idx" ON "_pages_v_blocks_success_stories_images" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_success_stories_order_idx" ON "_pages_v_blocks_success_stories" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_success_stories_parent_id_idx" ON "_pages_v_blocks_success_stories" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_success_stories_path_idx" ON "_pages_v_blocks_success_stories" USING btree ("_path");
  CREATE INDEX "media_image_quality_warnings_order_idx" ON "media_image_quality_warnings" USING btree ("_order");
  CREATE INDEX "media_image_quality_warnings_parent_id_idx" ON "media_image_quality_warnings" USING btree ("_parent_id");
  ALTER TABLE "header" ADD CONSTRAINT "header_login_cta_link_file_id_media_id_fk" FOREIGN KEY ("login_cta_link_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "header_login_cta_link_login_cta_link_file_idx" ON "header" USING btree ("login_cta_link_file_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_service_hero_hero_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_ready_when_you_are_offices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_knowledge_hero_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_agriculture_feature_chip_groups_chips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_agriculture_feature_chip_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_success_stories_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_success_stories_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_success_stories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_service_hero_hero_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_ready_when_you_are_offices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_knowledge_hero_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_agriculture_feature_chip_groups_chips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_agriculture_feature_chip_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_success_stories_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_success_stories_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_success_stories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "media_image_quality_warnings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_service_hero_hero_images" CASCADE;
  DROP TABLE "pages_blocks_ready_when_you_are_offices" CASCADE;
  DROP TABLE "pages_blocks_knowledge_hero_images" CASCADE;
  DROP TABLE "pages_blocks_agriculture_feature_chip_groups_chips" CASCADE;
  DROP TABLE "pages_blocks_agriculture_feature_chip_groups" CASCADE;
  DROP TABLE "pages_blocks_success_stories_testimonials" CASCADE;
  DROP TABLE "pages_blocks_success_stories_images" CASCADE;
  DROP TABLE "pages_blocks_success_stories" CASCADE;
  DROP TABLE "_pages_v_blocks_service_hero_hero_images" CASCADE;
  DROP TABLE "_pages_v_blocks_ready_when_you_are_offices" CASCADE;
  DROP TABLE "_pages_v_blocks_knowledge_hero_images" CASCADE;
  DROP TABLE "_pages_v_blocks_agriculture_feature_chip_groups_chips" CASCADE;
  DROP TABLE "_pages_v_blocks_agriculture_feature_chip_groups" CASCADE;
  DROP TABLE "_pages_v_blocks_success_stories_testimonials" CASCADE;
  DROP TABLE "_pages_v_blocks_success_stories_images" CASCADE;
  DROP TABLE "_pages_v_blocks_success_stories" CASCADE;
  DROP TABLE "media_image_quality_warnings" CASCADE;
  ALTER TABLE "header" DROP CONSTRAINT "header_login_cta_link_file_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_rich_text_block" ALTER COLUMN "background" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_rich_text_block" ALTER COLUMN "background" SET DEFAULT 'white'::text;
  DROP TYPE "public"."enum_pages_blocks_rich_text_block_background";
  CREATE TYPE "public"."enum_pages_blocks_rich_text_block_background" AS ENUM('white', 'gradient');
  ALTER TABLE "pages_blocks_rich_text_block" ALTER COLUMN "background" SET DEFAULT 'white'::"public"."enum_pages_blocks_rich_text_block_background";
  ALTER TABLE "pages_blocks_rich_text_block" ALTER COLUMN "background" SET DATA TYPE "public"."enum_pages_blocks_rich_text_block_background" USING "background"::"public"."enum_pages_blocks_rich_text_block_background";
  ALTER TABLE "_pages_v_blocks_rich_text_block" ALTER COLUMN "background" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_rich_text_block" ALTER COLUMN "background" SET DEFAULT 'white'::text;
  DROP TYPE "public"."enum__pages_v_blocks_rich_text_block_background";
  CREATE TYPE "public"."enum__pages_v_blocks_rich_text_block_background" AS ENUM('white', 'gradient');
  ALTER TABLE "_pages_v_blocks_rich_text_block" ALTER COLUMN "background" SET DEFAULT 'white'::"public"."enum__pages_v_blocks_rich_text_block_background";
  ALTER TABLE "_pages_v_blocks_rich_text_block" ALTER COLUMN "background" SET DATA TYPE "public"."enum__pages_v_blocks_rich_text_block_background" USING "background"::"public"."enum__pages_v_blocks_rich_text_block_background";
  DROP INDEX "header_login_cta_link_login_cta_link_file_idx";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "heading_line_two";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "hero_images_interval_ms";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "tertiary_label";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "tertiary_url";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "tertiary_variant";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "quaternary_label";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "quaternary_url";
  ALTER TABLE "pages_blocks_service_hero" DROP COLUMN "quaternary_variant";
  ALTER TABLE "pages_blocks_tabbed_content_tabs" DROP COLUMN "button_label";
  ALTER TABLE "pages_blocks_tabbed_content_tabs" DROP COLUMN "button_url";
  ALTER TABLE "pages_blocks_tabbed_content_tabs" DROP COLUMN "button_new_tab";
  ALTER TABLE "pages_blocks_requirements_checklist" DROP COLUMN "display_as";
  ALTER TABLE "pages_blocks_market_hero" DROP COLUMN "hero_images_interval_ms";
  ALTER TABLE "pages_blocks_account_opening_steps_steps" DROP COLUMN "duration";
  ALTER TABLE "pages_blocks_knowledge_hero" DROP COLUMN "images_interval_ms";
  ALTER TABLE "pages_blocks_rich_text_block" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_rich_text_block" DROP COLUMN "button_label";
  ALTER TABLE "pages_blocks_rich_text_block" DROP COLUMN "button_url";
  ALTER TABLE "pages_blocks_rich_text_block" DROP COLUMN "button_variant";
  ALTER TABLE "pages_blocks_rich_text_block" DROP COLUMN "button_new_tab";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "heading_line_two";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "hero_images_interval_ms";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "tertiary_label";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "tertiary_url";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "tertiary_variant";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "quaternary_label";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "quaternary_url";
  ALTER TABLE "_pages_v_blocks_service_hero" DROP COLUMN "quaternary_variant";
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" DROP COLUMN "button_label";
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" DROP COLUMN "button_url";
  ALTER TABLE "_pages_v_blocks_tabbed_content_tabs" DROP COLUMN "button_new_tab";
  ALTER TABLE "_pages_v_blocks_requirements_checklist" DROP COLUMN "display_as";
  ALTER TABLE "_pages_v_blocks_market_hero" DROP COLUMN "hero_images_interval_ms";
  ALTER TABLE "_pages_v_blocks_account_opening_steps_steps" DROP COLUMN "duration";
  ALTER TABLE "_pages_v_blocks_knowledge_hero" DROP COLUMN "images_interval_ms";
  ALTER TABLE "_pages_v_blocks_rich_text_block" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_rich_text_block" DROP COLUMN "button_label";
  ALTER TABLE "_pages_v_blocks_rich_text_block" DROP COLUMN "button_url";
  ALTER TABLE "_pages_v_blocks_rich_text_block" DROP COLUMN "button_variant";
  ALTER TABLE "_pages_v_blocks_rich_text_block" DROP COLUMN "button_new_tab";
  ALTER TABLE "media" DROP COLUMN "image_quality_status";
  ALTER TABLE "media" DROP COLUMN "image_quality_format";
  ALTER TABLE "media" DROP COLUMN "image_quality_checked_at";
  ALTER TABLE "media" DROP COLUMN "image_quality_width";
  ALTER TABLE "media" DROP COLUMN "image_quality_height";
  ALTER TABLE "media" DROP COLUMN "image_quality_aspect_ratio";
  ALTER TABLE "media" DROP COLUMN "image_quality_filesize_bytes";
  ALTER TABLE "header" DROP COLUMN "login_cta_link_label";
  ALTER TABLE "header" DROP COLUMN "login_cta_link_url";
  ALTER TABLE "header" DROP COLUMN "login_cta_link_file_id";
  ALTER TABLE "header" DROP COLUMN "login_cta_link_new_tab";
  ALTER TABLE "header" DROP COLUMN "risk_notice_show_on_path_prefix";
  DROP TYPE "public"."enum_pages_blocks_service_hero_tertiary_variant";
  DROP TYPE "public"."enum_pages_blocks_service_hero_quaternary_variant";
  DROP TYPE "public"."enum_pages_blocks_requirements_checklist_display_as";
  DROP TYPE "public"."enum_pages_blocks_rich_text_block_button_variant";
  DROP TYPE "public"."enum_pages_blocks_success_stories_background";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_tertiary_variant";
  DROP TYPE "public"."enum__pages_v_blocks_service_hero_quaternary_variant";
  DROP TYPE "public"."enum__pages_v_blocks_requirements_checklist_display_as";
  DROP TYPE "public"."enum__pages_v_blocks_rich_text_block_button_variant";
  DROP TYPE "public"."enum__pages_v_blocks_success_stories_background";`)
}
