/**
 * Split /financial-glossary/ terms into venue-specific stubs for
 * /psx-glossary/ and /pmex-glossary/. Reads terms from the combined page,
 * partitions by venue tag, writes a glossaryLetterGrid into each sub-page.
 *
 *   NODE_ENV=development npx tsx scripts/patch-glossary-split.ts
 *
 * Idempotent — re-running fully replaces each sub-page's letter grid.
 *
 * Partition policy: terms unique to a venue (e.g. KSE-100 → PSX; Pip → PMEX)
 * appear only there. Shared basics (KYC, SECP, Broker, Volatility) appear in
 * both so a visitor landing on either page gets the essentials.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// p = PSX only · m = PMEX only · b = both
const TAG: Record<string, 'p' | 'm' | 'b'> = {
  'ADP Non-Farm Employment Change': 'm',
  'Analyst': 'b',
  'Annual Report': 'p',
  'Arbitrage': 'b',
  'Ask (Offer) Price': 'b',
  'Asset Allocation': 'b',
  'Averaging Down': 'p',
  'Base Currency': 'm',
  'Base Rate': 'b',
  'Bear Market': 'b',
  'Benchmark': 'b',
  'Beta': 'p',
  'Bid Price': 'b',
  'Blue Chip': 'p',
  'Book Value': 'p',
  'Broker': 'b',
  'Bull Market': 'b',
  'Call Option': 'm',
  'Capital Gain': 'b',
  'CDC (Central Depository Company)': 'p',
  'Commission': 'b',
  'Commodity': 'm',
  'Contract Note': 'b',
  'Correction': 'b',
  'Currency Pair': 'm',
  'Day Trading': 'b',
  'Derivative': 'm',
  'Dividend': 'p',
  'Earnings Per Share (EPS)': 'p',
  'Equity': 'p',
  'ETF (Exchange-Traded Fund)': 'p',
  'Ex-Dividend Date': 'p',
  'Expiry Date': 'm',
  'Fiscal Year': 'p',
  'Forex (FX)': 'm',
  'Free Float': 'p',
  'Fundamental Analysis': 'b',
  'Futures Contract': 'm',
  'GDP (Gross Domestic Product)': 'b',
  'Hedge': 'b',
  'Index': 'b',
  'Inflation': 'b',
  'IPO (Initial Public Offering)': 'p',
  'KSE-100': 'p',
  'KSE-30': 'p',
  'KYC (Know Your Customer)': 'b',
  'Leverage': 'm',
  'Limit Order': 'b',
  'Liquidity': 'b',
  'Long Position': 'b',
  'Lot Size': 'm',
  'MACD (Moving Average Convergence Divergence)': 'b',
  'Margin': 'm',
  'Market Capitalisation': 'p',
  'Market Order': 'b',
  'Moving Average': 'b',
  'MT5 (MetaTrader 5)': 'm',
  'NAV (Net Asset Value)': 'p',
  'Open Interest': 'm',
  'Option': 'm',
  'OTC (Over-the-Counter)': 'b',
  'P/E Ratio (Price-to-Earnings)': 'p',
  'Pip': 'm',
  'PMEX (Pakistan Mercantile Exchange)': 'm',
  'Portfolio': 'b',
  'Premium': 'm',
  'PSX (Pakistan Stock Exchange)': 'p',
  'Quantitative Easing': 'b',
  'Quote Currency': 'm',
  'Resistance': 'b',
  'Return on Equity (ROE)': 'p',
  'Risk/Reward Ratio': 'b',
  'Rollover': 'm',
  'SECP (Securities and Exchange Commission of Pakistan)': 'b',
  'Short Selling': 'b',
  'Spot Price': 'b',
  'Spread': 'b',
  'Stop Loss': 'b',
  'Support': 'b',
  'Take Profit': 'b',
  'Technical Analysis': 'b',
  'Tick': 'b',
  'Trailing Stop': 'b',
  'TREC (Trading Right Entitlement Certificate)': 'p',
  'Underlying Asset': 'm',
  'Volatility': 'b',
  'Volume': 'b',
  'VWAP (Volume-Weighted Average Price)': 'b',
  'Working Capital': 'p',
  'Yield': 'p',
  'YoY (Year-on-Year)': 'b',
}

function keepFor(venue: 'p' | 'm', term: string) {
  const t = TAG[term]
  if (!t) return false
  return t === venue || t === 'b'
}

async function main() {
  const payload = await getPayload({ config })
  const context = { context: { skipRevalidate: true } as any }

  const combined = await payload.find({ collection: 'pages', where: { slug: { equals: 'financial-glossary' } }, limit: 1, depth: 0 })
  const combinedDoc: any = combined.docs[0]
  if (!combinedDoc) throw new Error('/financial-glossary/ not found')
  const sourceGrid = combinedDoc.layout.find((b: any) => b.blockType === 'glossaryLetterGrid')
  if (!sourceGrid) throw new Error('no glossaryLetterGrid on /financial-glossary/')

  // Audit: warn about any term missing from the TAG map so partition stays honest.
  const unmapped: string[] = []
  for (const g of sourceGrid.groups || []) {
    for (const it of g.items || []) if (!TAG[it.question]) unmapped.push(it.question)
  }
  if (unmapped.length) console.warn(`WARN unmapped terms (treated as excluded): ${unmapped.join(', ')}`)

  for (const venue of ['p', 'm'] as const) {
    const slug = venue === 'p' ? 'psx-glossary' : 'pmex-glossary'
    const venueLabel = venue === 'p' ? 'PSX' : 'PMEX'
    const groups = (sourceGrid.groups || [])
      .map((g: any) => ({
        letter: g.letter,
        items: (g.items || []).filter((it: any) => keepFor(venue, it.question)).map((it: any) => ({ question: it.question, answer: it.answer })),
      }))
      .filter((g: any) => g.items.length > 0)

    const totalTerms = groups.reduce((n: number, g: any) => n + g.items.length, 0)

    const target = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
    const doc: any = target.docs[0]
    if (!doc) { console.log(`SKIP /${slug}/ not found`); continue }

    const layout = [...(doc.layout as any[])]
    // Remove any existing glossaryLetterGrid so we don't stack multiples.
    const stripped = layout.filter((b: any) => b.blockType !== 'glossaryLetterGrid')
    const newGrid = {
      blockType: 'glossaryLetterGrid',
      sectionId: 'glossary',
      eyebrow: 'A–Z',
      heading: `${venueLabel} terms, defined`,
      intro: `${venueLabel}-specific terms plus the shared basics every investor should know. Use the sticky bar above to jump to a letter.`,
      groups,
    }
    // Insert the grid before any trailing CTA block (readyWhenYouAre), else at end.
    const ctaIdx = stripped.findIndex((b: any) => b.blockType === 'readyWhenYouAre')
    const finalLayout = ctaIdx >= 0
      ? [...stripped.slice(0, ctaIdx), newGrid, ...stripped.slice(ctaIdx)]
      : [...stripped, newGrid]

    await payload.update({ collection: 'pages', id: doc.id, data: { layout: finalLayout } as any, ...context })
    console.log(`OK /${slug}/ -> ${groups.length} letter groups, ${totalTerms} terms`)
  }

  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
