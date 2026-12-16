import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main() {
  const payload = await getPayload({ config })
  const db: any = payload.db
  const pool = db.pool || db.drizzle?.session?.client
  const r = await pool.query(`select current_database() db, current_user usr, inet_server_addr()::text host, inet_server_port() port`)
  console.log('CONNECTED TO:', JSON.stringify(r.rows[0]))
  const c = await pool.query(`select count(*)::int n from pages_blocks_article_detail`)
  console.log('articleDetail live rows:', c.rows[0].n)
  process.exit(0)
}
main()
