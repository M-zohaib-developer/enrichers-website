import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main(){
  const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;
  // Non-destructive: copy LIVE meta -> latest VERSION row, only for articles whose live meta exists.
  // business-leadership excluded (its live meta was lost; restored separately once values are provided).
  const before=(await pool.query(`select count(*)::int n from _pages_v v join pages p on v.parent_id=p.id where p.slug like 'blogs/%' and v.latest=true and v.version_meta_title is not null`)).rows[0].n
  const res=await pool.query(`
    update _pages_v v
    set version_meta_title = p.meta_title,
        version_meta_description = p.meta_description,
        version_meta_image_id = p.meta_image_id
    from pages p
    where v.parent_id = p.id
      and v.latest = true
      and p.slug like 'blogs/%'
      and p.meta_title is not null`)
  const after=(await pool.query(`select p.slug, v.version_meta_title, (v.version_meta_description is not null) md, v.version_meta_image_id from _pages_v v join pages p on v.parent_id=p.id where p.slug like 'blogs/%' and v.latest=true order by p.slug`)).rows
  console.log(`version rows with meta_title BEFORE: ${before}`)
  console.log(`rows updated: ${res.rowCount}`)
  console.log('AFTER (latest version meta):')
  after.forEach((r:any)=>console.log(`  ${r.slug} | verTitle=${JSON.stringify((r.version_meta_title||'').slice(0,38))} verDesc=${r.md} verImg=${r.version_meta_image_id}`))
  process.exit(0)
}
main()
