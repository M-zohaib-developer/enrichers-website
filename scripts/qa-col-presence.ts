import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main() {
  const payload = await getPayload({ config })
  const db: any = payload.db
  const pool = db.pool || db.drizzle?.session?.client
  const q = async (t: string) => (await pool.query(`select column_name from information_schema.columns where table_name='${t}' and column_name like any(array['%article_cta%','%all_articles%','%closing_cta%','%primary_icon%','%cta_label%'])`)).rows.map((r:any)=>r.column_name)
  console.log('pages_blocks_article_detail new cols:', await q('pages_blocks_article_detail'))
  console.log('pages_blocks_service_hero primary_icon present:', await q('pages_blocks_service_hero'))
  console.log('pages_blocks_knowledge_hero cta_label present:', await q('pages_blocks_knowledge_hero'))
  process.exit(0)
}
main()
