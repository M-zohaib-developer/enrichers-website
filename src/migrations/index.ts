import * as migration_20261030_044615_baseline_schema from './20261030_044615_baseline_schema';
import * as migration_20261030_115220_enable_page_drafts from './20261030_115220_enable_page_drafts';
import * as migration_20261127_053046_add_landing_page_fields from './20261127_053046_add_landing_page_fields';
import * as migration_20261127_075101_add_email_settings from './20261127_075101_add_email_settings';
import * as migration_20261128_105735_add_review_workflow from './20261128_105735_add_review_workflow';
import * as migration_20261203_070221_add_form_notifications_to from './20261203_070221_add_form_notifications_to';
import * as migration_20261203_143434_add_seo_fields from './20261203_143434_add_seo_fields';
import * as migration_20261204_151834_add_playlist_thumbnail from './20261204_151834_add_playlist_thumbnail';
import * as migration_20261209_053221_add_super_admin_role from './20261209_053221_add_super_admin_role';
import * as migration_20261209_075936_add_mcp_api_keys from './20261209_075936_add_mcp_api_keys';
import * as migration_20261209_080045_catch_up_pushed_schema from './20261209_080045_catch_up_pushed_schema';
import * as migration_20261210_144703_add_allowed_nav_items from './20261210_144703_add_allowed_nav_items';
import * as migration_20261214_062323_add_hero_tagline_and_card_icons from './20261214_062323_add_hero_tagline_and_card_icons';
import * as migration_20261214_082554_add_consultation_reassurance from './20261214_082554_add_consultation_reassurance';
import * as migration_20261214_131027_add_hero_images_slider from './20261214_131027_add_hero_images_slider';
import * as migration_20261215_150414_part1_block_fields from './20261215_150414_part1_block_fields';
import * as migration_20261216_074307_add_office_map_url from './20261216_074307_add_office_map_url';
import * as migration_20261216_081103_add_group_business_item_images from './20261216_081103_add_group_business_item_images';
import * as migration_20261216_095635_part2_block_backgrounds from './20261216_095635_part2_block_backgrounds';
import * as migration_20261216_153600_add_image_text_feature_image_fit from './20261216_153600_add_image_text_feature_image_fit';
import * as migration_20261216_160000_add_skardu_features_nearby from './20261216_160000_add_skardu_features_nearby';
import * as migration_20261217_063918_add_site_popups from './20261217_063918_add_site_popups';

export const migrations = [
  {
    up: migration_20261030_044615_baseline_schema.up,
    down: migration_20261030_044615_baseline_schema.down,
    name: '20261030_044615_baseline_schema',
  },
  {
    up: migration_20261030_115220_enable_page_drafts.up,
    down: migration_20261030_115220_enable_page_drafts.down,
    name: '20261030_115220_enable_page_drafts',
  },
  {
    up: migration_20261127_053046_add_landing_page_fields.up,
    down: migration_20261127_053046_add_landing_page_fields.down,
    name: '20261127_053046_add_landing_page_fields',
  },
  {
    up: migration_20261127_075101_add_email_settings.up,
    down: migration_20261127_075101_add_email_settings.down,
    name: '20261127_075101_add_email_settings',
  },
  {
    up: migration_20261128_105735_add_review_workflow.up,
    down: migration_20261128_105735_add_review_workflow.down,
    name: '20261128_105735_add_review_workflow',
  },
  {
    up: migration_20261203_070221_add_form_notifications_to.up,
    down: migration_20261203_070221_add_form_notifications_to.down,
    name: '20261203_070221_add_form_notifications_to',
  },
  {
    up: migration_20261203_143434_add_seo_fields.up,
    down: migration_20261203_143434_add_seo_fields.down,
    name: '20261203_143434_add_seo_fields',
  },
  {
    up: migration_20261204_151834_add_playlist_thumbnail.up,
    down: migration_20261204_151834_add_playlist_thumbnail.down,
    name: '20261204_151834_add_playlist_thumbnail',
  },
  {
    up: migration_20261209_053221_add_super_admin_role.up,
    down: migration_20261209_053221_add_super_admin_role.down,
    name: '20261209_053221_add_super_admin_role',
  },
  {
    up: migration_20261209_075936_add_mcp_api_keys.up,
    down: migration_20261209_075936_add_mcp_api_keys.down,
    name: '20261209_075936_add_mcp_api_keys',
  },
  {
    up: migration_20261209_080045_catch_up_pushed_schema.up,
    down: migration_20261209_080045_catch_up_pushed_schema.down,
    name: '20261209_080045_catch_up_pushed_schema',
  },
  {
    up: migration_20261210_144703_add_allowed_nav_items.up,
    down: migration_20261210_144703_add_allowed_nav_items.down,
    name: '20261210_144703_add_allowed_nav_items',
  },
  {
    up: migration_20261214_062323_add_hero_tagline_and_card_icons.up,
    down: migration_20261214_062323_add_hero_tagline_and_card_icons.down,
    name: '20261214_062323_add_hero_tagline_and_card_icons',
  },
  {
    up: migration_20261214_082554_add_consultation_reassurance.up,
    down: migration_20261214_082554_add_consultation_reassurance.down,
    name: '20261214_082554_add_consultation_reassurance',
  },
  {
    up: migration_20261214_131027_add_hero_images_slider.up,
    down: migration_20261214_131027_add_hero_images_slider.down,
    name: '20261214_131027_add_hero_images_slider',
  },
  {
    up: migration_20261215_150414_part1_block_fields.up,
    down: migration_20261215_150414_part1_block_fields.down,
    name: '20261215_150414_part1_block_fields',
  },
  {
    up: migration_20261216_074307_add_office_map_url.up,
    down: migration_20261216_074307_add_office_map_url.down,
    name: '20261216_074307_add_office_map_url',
  },
  {
    up: migration_20261216_081103_add_group_business_item_images.up,
    down: migration_20261216_081103_add_group_business_item_images.down,
    name: '20261216_081103_add_group_business_item_images',
  },
  {
    up: migration_20261216_095635_part2_block_backgrounds.up,
    down: migration_20261216_095635_part2_block_backgrounds.down,
    name: '20261216_095635_part2_block_backgrounds',
  },
  {
    up: migration_20261216_153600_add_image_text_feature_image_fit.up,
    down: migration_20261216_153600_add_image_text_feature_image_fit.down,
    name: '20261216_153600_add_image_text_feature_image_fit',
  },
  {
    up: migration_20261216_160000_add_skardu_features_nearby.up,
    down: migration_20261216_160000_add_skardu_features_nearby.down,
    name: '20261216_160000_add_skardu_features_nearby',
  },
  {
    up: migration_20261217_063918_add_site_popups.up,
    down: migration_20261217_063918_add_site_popups.down,
    name: '20261217_063918_add_site_popups'
  },
];
