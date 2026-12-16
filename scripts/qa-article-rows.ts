import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main() {
  const payload = await getPayload({ config })
  const db: any = payload.db
  const pool = db.pool || db.drizzle?.session?.client
  const rows = (await pool.query(`
    select ad._parent_id as page_id,
           ad.heading,
           ad.in_article_cta_label, ad.in_article_cta_url,
           ad.all_articles_link_label, ad.all_articles_link_url,
           ad.closing_cta_heading, ad.closing_cta_button_label, ad.closing_cta_button_url,
           (ad.body is not null) as has_body
    from pages_blocks_article_detail ad order by ad._parent_id`)).rows
  console.log('LIVE rows (pages_blocks_article_detail):', rows.length)
  rows.forEach((r:any)=>console.log(`  page ${r.page_id} | ${JSON.stringify((r.heading||'').slice(0,28))} | inCta=${JSON.stringify(r.in_article_cta_label)} ${r.in_article_cta_url} | all=${JSON.stringify(r.all_articles_link_label)} | close.btn=${JSON.stringify(r.closing_cta_button_label)} | body=${r.has_body}`))
  // related counts + page status/seo
  const pageIds = rows.map((r:any)=>r.page_id)
  const rel = (await pool.query(`select _parent_id, count(*)::int n from pages_blocks_article_detail_related group by _parent_id`)).rows
  const relMap = new Map(rel.map((r:any)=>[r._parent_id, r.n]))
  const pages = (await pool.query(`select id, slug, _status, title, meta_title, meta_description from pages where id = any($1::int[])`, [pageIds])).rows
  console.log('\nPAGES (status / seo):')
  pages.forEach((p:any)=>console.log(`  ${p.slug} | status=${p._status} | related=${relMap.get(p.id)||0} | metaTitle=${JSON.stringify((p.meta_title||'').slice(0,30))} metaDesc?=${!!p.meta_description}`))
  process.exit(0)
}
main()
