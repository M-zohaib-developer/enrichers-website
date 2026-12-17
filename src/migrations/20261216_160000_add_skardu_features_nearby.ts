import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the fields that turned the /real-estate Skardu section into the full
 * flagship card (matching the home/hero card):
 *   - `section_id` and `design_partner` text columns on the block (+ its _v copy)
 *   - `features` and `nearby` array sub-tables (label only), mirroring the
 *     existing `facts` sub-table shape.
 *
 * Hand-authored (no .json snapshot) to add ONLY these additions — `payload
 * migrate:create` could not be used because dev push had already applied them
 * to the dev database, and its diff would otherwise pick up unrelated legacy
 * drift (the filtered `leads` table's orphaned `enum_leads_status`).
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_skardu_hotel_feature" ADD COLUMN "section_id" varchar;
   ALTER TABLE "pages_blocks_skardu_hotel_feature" ADD COLUMN "design_partner" varchar;
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" ADD COLUMN "section_id" varchar;
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" ADD COLUMN "design_partner" varchar;

   CREATE TABLE "pages_blocks_skardu_hotel_feature_features" (
   	"_order" integer NOT NULL,
   	"_parent_id" varchar NOT NULL,
   	"id" varchar PRIMARY KEY NOT NULL,
   	"label" varchar
   );

   CREATE TABLE "_pages_v_blocks_skardu_hotel_feature_features" (
   	"_order" integer NOT NULL,
   	"_parent_id" integer NOT NULL,
   	"id" serial PRIMARY KEY NOT NULL,
   	"label" varchar,
   	"_uuid" varchar
   );

   CREATE TABLE "pages_blocks_skardu_hotel_feature_nearby" (
   	"_order" integer NOT NULL,
   	"_parent_id" varchar NOT NULL,
   	"id" varchar PRIMARY KEY NOT NULL,
   	"label" varchar
   );

   CREATE TABLE "_pages_v_blocks_skardu_hotel_feature_nearby" (
   	"_order" integer NOT NULL,
   	"_parent_id" integer NOT NULL,
   	"id" serial PRIMARY KEY NOT NULL,
   	"label" varchar,
   	"_uuid" varchar
   );

   ALTER TABLE "pages_blocks_skardu_hotel_feature_features" ADD CONSTRAINT "pages_blocks_skardu_hotel_feature_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_skardu_hotel_feature"("id") ON DELETE cascade ON UPDATE no action;
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature_features" ADD CONSTRAINT "_pages_v_blocks_skardu_hotel_feature_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_skardu_hotel_feature"("id") ON DELETE cascade ON UPDATE no action;
   ALTER TABLE "pages_blocks_skardu_hotel_feature_nearby" ADD CONSTRAINT "pages_blocks_skardu_hotel_feature_nearby_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_skardu_hotel_feature"("id") ON DELETE cascade ON UPDATE no action;
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature_nearby" ADD CONSTRAINT "_pages_v_blocks_skardu_hotel_feature_nearby_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_skardu_hotel_feature"("id") ON DELETE cascade ON UPDATE no action;

   CREATE INDEX "pages_blocks_skardu_hotel_feature_features_order_idx" ON "pages_blocks_skardu_hotel_feature_features" USING btree ("_order");
   CREATE INDEX "pages_blocks_skardu_hotel_feature_features_parent_id_idx" ON "pages_blocks_skardu_hotel_feature_features" USING btree ("_parent_id");
   CREATE INDEX "_pages_v_blocks_skardu_hotel_feature_features_order_idx" ON "_pages_v_blocks_skardu_hotel_feature_features" USING btree ("_order");
   CREATE INDEX "_pages_v_blocks_skardu_hotel_feature_features_parent_id_idx" ON "_pages_v_blocks_skardu_hotel_feature_features" USING btree ("_parent_id");
   CREATE INDEX "pages_blocks_skardu_hotel_feature_nearby_order_idx" ON "pages_blocks_skardu_hotel_feature_nearby" USING btree ("_order");
   CREATE INDEX "pages_blocks_skardu_hotel_feature_nearby_parent_id_idx" ON "pages_blocks_skardu_hotel_feature_nearby" USING btree ("_parent_id");
   CREATE INDEX "_pages_v_blocks_skardu_hotel_feature_nearby_order_idx" ON "_pages_v_blocks_skardu_hotel_feature_nearby" USING btree ("_order");
   CREATE INDEX "_pages_v_blocks_skardu_hotel_feature_nearby_parent_id_idx" ON "_pages_v_blocks_skardu_hotel_feature_nearby" USING btree ("_parent_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_skardu_hotel_feature_features" CASCADE;
   DROP TABLE "_pages_v_blocks_skardu_hotel_feature_features" CASCADE;
   DROP TABLE "pages_blocks_skardu_hotel_feature_nearby" CASCADE;
   DROP TABLE "_pages_v_blocks_skardu_hotel_feature_nearby" CASCADE;
   ALTER TABLE "pages_blocks_skardu_hotel_feature" DROP COLUMN "section_id";
   ALTER TABLE "pages_blocks_skardu_hotel_feature" DROP COLUMN "design_partner";
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" DROP COLUMN "section_id";
   ALTER TABLE "_pages_v_blocks_skardu_hotel_feature" DROP COLUMN "design_partner";`)
}
