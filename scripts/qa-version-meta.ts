import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main(){
  const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;
  const rows=(await pool.query(`
    select pg.slug,
           pg.meta_title as live_title, pg.meta_image_id as live_img,
           v.version_meta_title as ver_title, (v.version_meta_description is not null) as ver_has_desc
    from pages pg
    join lateral (select * from _pages_v where parent_id=pg.id and latest=true limit 1) v on true
    where pg.slug like 'blogs/%' order by pg.slug`)).rows
  rows.forEach((r:any)=>console.log(`${r.slug}\n   LIVE title=${JSON.stringify((r.live_title||'').slice(0,40))} img=${r.live_img} | VERSION title=${JSON.stringify(r.ver_title)} verHasDesc=${r.ver_has_desc}`))
  process.exit(0)
}
main()
