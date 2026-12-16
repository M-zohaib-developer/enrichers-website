import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main(){
  const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;
  console.log('=== ALL pages: columns that look like meta/seo ===')
  const cols=(await pool.query(`select column_name from information_schema.columns where table_name='pages' and (column_name like 'meta%' or column_name like '%seo%') order by column_name`)).rows.map((r:any)=>r.column_name)
  console.log('pages meta cols:', cols.join(', '))
  const rows=(await pool.query(`select slug, meta_title, (meta_description is not null) md from pages where slug like 'blogs/%' order by slug`)).rows
  console.log('\n=== current live pages.meta_title ===')
  rows.forEach((r:any)=>console.log(`  ${r.slug} | meta_title=${JSON.stringify(r.meta_title)} | metaDesc=${r.md}`))
  // version table recovery for business-leadership
  console.log('\n=== _pages_v versions for business-leadership (latest 5) ===')
  const vcols=(await pool.query(`select column_name from information_schema.columns where table_name='_pages_v' and column_name like '%meta%'`)).rows.map((r:any)=>r.column_name)
  console.log('_pages_v meta cols:', vcols.join(', '))
  const v=(await pool.query(`select id, version_meta_title, (version_meta_description is not null) md, latest, version__status, updated_at from _pages_v where parent_id=(select id from pages where slug='blogs/business-leadership') order by updated_at desc limit 5`)).rows
  v.forEach((r:any)=>console.log(`  v${r.id} | title=${JSON.stringify(r.version_meta_title)} | desc=${r.md} | latest=${r.latest} | status=${r.version__status} | ${r.updated_at}`))
  process.exit(0)
}
main()
