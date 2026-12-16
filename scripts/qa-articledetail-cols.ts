import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main() {
  const payload = await getPayload({ config })
  const db: any = payload.db
  const pool = db.pool || db.drizzle?.session?.client || null
  const q = async (sql: string) => (pool ? (await pool.query(sql)).rows : (await db.drizzle.execute(sql)).rows)
  try {
    const tables = await q(`select table_name from information_schema.tables where table_name ilike '%article_detail%' order by table_name`)
    console.log('TABLES:', tables.map((r: any) => r.table_name).join(', '))
    const main = tables.find((r: any) => r.table_name === 'pages_blocks_article_detail')?.table_name || tables[0]?.table_name
    if (main) {
      const cols = await q(`select column_name, data_type, is_nullable from information_schema.columns where table_name='${main}' order by ordinal_position`)
      console.log(`\nCOLUMNS of ${main}:`)
      cols.forEach((c: any) => console.log(`  ${c.column_name} (${c.data_type}, nullable=${c.is_nullable})`))
    }
    // count article rows
    const cnt = await q(`select count(*)::int as n from pages_blocks_article_detail`)
    console.log('\narticleDetail block rows:', cnt[0].n)
  } catch (e: any) { console.log('ERR', e.message) }
  process.exit(0)
}
main()
