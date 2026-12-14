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
    name: '20261210_144703_add_allowed_nav_items'
  },
];
