import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main(){const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;const r=await pool.query(`select slug,_status,meta_title,(meta_description is not null) md from pages where slug='blogs/business-leadership'`);console.log(JSON.stringify(r.rows[0]));process.exit(0)}
main()
