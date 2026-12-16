import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => { if (Array.isArray(v)) return v.map(stripIds); if (v && typeof v==='object'){const o:any={};for(const[k,val]of Object.entries(v))if(k!=='id')o[k]=stripIds(val);return o} return v }
const SLUG='blogs/commodity-future-trading'
async function main(){
  const p=await getPayload({config});const db:any=p.db;const pool=db.pool||db.drizzle?.session?.client;
  const live=(s:string)=> pool.query(`select meta_title,(meta_description is not null) md, meta_image_id from pages where slug=$1`,[s]).then((r:any)=>r.rows[0])
  const b=await live(SLUG); console.log('BEFORE publish — live meta:', JSON.stringify(b))
  // publish via Payload passing ONLY layout+_status (the exact scenario that wiped business-leadership)
  const page=(await p.find({collection:'pages',where:{slug:{equals:SLUG}},limit:1,depth:0,overrideAccess:true,draft:true})).docs[0] as any
  await p.update({collection:'pages',id:page.id,data:{layout:stripIds(page.layout),_status:'published'} as any,...SKIP})
  const a=await live(SLUG); console.log('AFTER  publish — live meta:', JSON.stringify(a))
  console.log(a.meta_title && a.md ? 'RESULT: SEO SURVIVED ✓' : 'RESULT: SEO WIPED ✗')
  process.exit(0)
}
main()
