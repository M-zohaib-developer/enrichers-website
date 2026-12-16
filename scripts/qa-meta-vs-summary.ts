import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main(){
  const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;
  // compare meta_description to the articleDetail block summary for intact articles
  const rows=(await pool.query(`
    select pg.slug, pg.meta_description, ad.summary
    from pages pg join pages_blocks_article_detail ad on ad._parent_id=pg.id
    where pg.slug like 'blogs/%' order by pg.slug`)).rows
  rows.forEach((r:any)=>{
    const eq = (r.meta_description||'').trim()===(r.summary||'').trim()
    console.log(`${r.slug}\n   metaDesc=${JSON.stringify((r.meta_description||'').slice(0,90))}\n   summary =${JSON.stringify((r.summary||'').slice(0,90))}  EQUAL=${eq}`)
  })
  process.exit(0)
}
main()
