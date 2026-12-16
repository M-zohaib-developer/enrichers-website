# Business Verticals PDF — gap audit (v2, with "where to fix")

**Source PDF:** `Business Verticals Audit.pdf` (19 pages — Agriculture, Real Estate, Business Brokerage, AiBi).
**Compared against:** live DB state of `/agriculture`, `/real-estate`, `/business-brokerage`, `/aibi`.
**Scope:** read-only review. For every gap this version names the exact Payload admin path or source file + line where the fix would land. **No edits applied.**

Legend: ✅ matches · ⚠ partial / wording slightly off · ❌ missing.

Payload admin URL template: `http://localhost:3004/admin/collections/pages/{id}` — all 4 vertical pages are editable via **Admin → Collections → Pages → *page title***.

Site-wide items that affect every page:
- **H1 second-line-in-blue styling.** The PDF marks the second half of every vertical's H1 as blue. The serviceHero schema stores the heading as a single string ([src/blocks/schema/serviceHero.ts:75](enrichers-candidate-a-redesign/src/blocks/schema/serviceHero.ts#L75)) and the renderer prints it whole ([src/blocks/ServiceHero.tsx](enrichers-candidate-a-redesign/src/blocks/ServiceHero.tsx)). Fixing this for all 4 pages is one code change (extend schema with `headingLineTwo` + update component) + one content pass (split each heading in the admin).

---

## 1. `/agriculture`

| PDF element | Status | Where to change (if any) |
|---|---|---|
| Hero eyebrow `LAND & AGRICULTURE` | ✅ | — |
| Hero H1 `Sustainable agriculture / **investment in Pakistan**` (blue second line) | ⚠ | Admin → Pages → Agriculture → Block #1 `serviceHero` → field **heading** (currently one string). Blue second-line styling needs code: [src/blocks/schema/serviceHero.ts:75](enrichers-candidate-a-redesign/src/blocks/schema/serviceHero.ts#L75) + [src/blocks/ServiceHero.tsx](enrichers-candidate-a-redesign/src/blocks/ServiceHero.tsx). |
| Hero intro | ✅ | — |
| Hero button 1 `Book a consultation →` | ✅ | — |
| Hero button 2 `Partner with us` | ✅ | — |
| Sub-nav | ✅ | — |
| Our approach — label, H2, subline, 4 cards | ✅ | — |
| Arid land H2 + 4 steps | ✅ | — |
| Arid land intro paragraph | ⚠ Verify body text | Admin → Pages → Agriculture → Block #4 `processSteps` → fields **body** / **intro**. |
| Crops list (6) | ✅ | — |
| Initiatives label + H2 + 7 cards | ✅ | — |
| Baab-ul-Ilm label + H2 + body | ✅ | — |
| Baab-ul-Ilm **focus-areas chips** (Farm management · Smart farming · Farm-to-market · Food security · Field data · Training) | ⚠ Listed inline in body text, not structured chips | Admin → Pages → Agriculture → Block #7 `agricultureFeature` → the body rich-text. Rendering a true chip row needs a schema field (new) or a block-level list. |
| Baab-ul-Ilm button `Partner with Baab-ul-Ilm →` | ✅ | — |
| Mudarabah label + H2 + 3-bullet body + button `Discuss a partnership →` | ✅ | — |
| **Extra button on Mudarabah** `Our research centre, Baab-ul-Ilm` (not in PDF) | ⚠ | Admin → Pages → Agriculture → Block #8 `agricultureFeature` → **buttons[]** — remove the second `secondaryButton`. |
| Consultation form label, H2, subline, note, contact | ✅ | — |
| Consultation form **"I'm interested in" options** (Arid land partnership · Mudarabah farming · Research & training · Dairy & livestock · General enquiry) | ❌ | Admin → Pages → Agriculture → Block #9 `consultationQualifier` → form options. The block's `form` object is currently empty — needs the 5 options added. Schema: [src/blocks/schema/consultationQualifier.ts](enrichers-candidate-a-redesign/src/blocks/schema/consultationQualifier.ts). |
| Investment guide 3 Qs | ✅ | — |
| FAQs 6 Qs | ✅ | — |
| Other Business Verticals 4 cards (FM / RE / BB / AiBi) | ✅ | — |

---

## 2. `/real-estate`

| PDF element | Status | Where to change (if any) |
|---|---|---|
| Hero eyebrow | ✅ | — |
| Hero H1 blue second line | ⚠ | Same as above (code + content). Admin → Pages → Real Estate → Block #1 `serviceHero` → **heading**. |
| Hero intro | ✅ | — |
| Hero button 1 `Book a consultation →` | ✅ | — |
| Hero button 2 `Explore the Skardu hotel` | ✅ | — |
| Sub-nav (with Lahore) | ✅ | — |
| What we do — label, H2, subline, 3 cards | ✅ | — |
| Skardu Flagship label + H2 + body | ✅ | — |
| Skardu Stats (4) | ✅ | — |
| Skardu **Status: "Design stage"** | ⚠ In body text, not a structured field | Admin → Pages → Real Estate → Block #4 `agricultureFeature` → rich-text body. |
| Skardu **Features chips** (Luxury rooms · Balti-style signature huts · Riverside experience · Architecture inspired by local heritage) | ⚠ Body text, not chips | Same block as above; or add a `features` array to the `agricultureFeature` schema at [src/blocks/schema/agricultureFeature.ts](enrichers-candidate-a-redesign/src/blocks/schema/agricultureFeature.ts). |
| Skardu **Nearby chips** (Shigar Valley · Gateway to K2 Base Camp · Sarfaranga Cold Desert · Deosai Plains · Sadpara Lake) | ⚠ Body text, not chips | Same block; or extend schema. |
| Skardu **Design partner line** | ⚠ Verify wording in body | Admin → Pages → Real Estate → Block #4 → body. |
| Skardu buttons `Explore the hotel →` · `Partner with us` | ✅ | — |
| Skardu **image caption** `Architectural visualisation` | ✅ (set as `imageAlt`) | — |
| Dubai **label `PROPERTY BROKERAGE · DUBAI`** | ❌ richTextBlock has no eyebrow field | Add an eyebrow field: [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts), then populate Admin → Pages → Real Estate → Block #6 `richTextBlock`. |
| Dubai H2 + body | ✅ | — |
| Dubai **Services chips** (Buying · Selling · Leasing) | ⚠ Body text, not chips | Admin → Pages → Real Estate → Block #6 `richTextBlock` → body; or extend the schema. |
| Dubai **button `Visit Enrichers Properties →`** | ❌ richTextBlock has no button field | Add a `button` group to the schema: [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts); then set it in Admin → Pages → Real Estate → Block #6. |
| Why invest label + H2 + subline + 4 cards | ✅ | — |
| Vision line + hospitality note | ✅ | — |
| Consultation form label + H2 + subline + contact | ✅ | — |
| Consultation **"I'm interested in" options** (Skardu Riverside Hotel · Lahore apartments · Property in Dubai · Partnership or co-development · General enquiry) | ❌ | Admin → Pages → Real Estate → Block #9 `consultationQualifier` → form options. |
| FAQs 6 Qs | ✅ | — |
| **"Other Business Verticals"** — current page shows **Agriculture** in place of **Real Estate** | ⚠ | Admin → Pages → Real Estate → Block #11 `businessGroupCards` → items. PDF wants the 4 fixed cards (FM · RE · BB · AiBi). Decide: strict PDF or current self-exclusion. |

---

## 3. `/business-brokerage`

| PDF element | Status | Where to change (if any) |
|---|---|---|
| Hero eyebrow | ✅ | — |
| Hero H1 blue second line | ⚠ | Same as elsewhere. Admin → Pages → Business Brokerage → Block #1 `serviceHero` → **heading**. |
| Hero tagline | ✅ | — |
| Hero intro | ✅ | — |
| Hero button 1 `Book a confidential consultation →` | ✅ | — |
| Hero **button 2 `Get a valuation`** | ❌ Live value is **"Our services"** (→ `#services`) | Admin → Pages → Business Brokerage → Block #1 `serviceHero` → **secondary** group → `label` + `url`. Change `"Our services"` → `"Get a valuation"` and update the URL. |
| Sub-nav | ✅ | — |
| Why Enrichers (4 cards) | ✅ | — |
| Services (6 cards) | ✅ | — |
| How it works (5 steps) | ✅ | — |
| **Extra block** `Your sale stays private until you choose otherwise` (`agricultureFeature`) not in PDF | ⚠ | Admin → Pages → Business Brokerage → Block #6 `agricultureFeature` — delete the whole block if the PDF is authoritative. |
| Guide 4 Qs | ✅ | — |
| Consultation form label + H2 + subline + contact + note | ✅ | — |
| Consultation **"I want to" options** (Sell a business · Buy a business · Get a valuation · Merger or acquisition · Buy a franchise · Raise funding) | ❌ | Admin → Pages → Business Brokerage → Block #8 `consultationQualifier` → form options. |
| FAQs 6 Qs | ✅ | — |
| **"Other Business Verticals"** — current page shows **Agriculture** in place of **Business Brokerage** | ⚠ | Admin → Pages → Business Brokerage → Block #10 `businessGroupCards` → items. Same decision as Real Estate. |

---

## 4. `/aibi`

| PDF element | Status | Where to change (if any) |
|---|---|---|
| Hero eyebrow | ✅ | — |
| Hero H1 blue second line | ⚠ | Same code + content change. Admin → Pages → AiBi → Block #1 `serviceHero` → **heading**. |
| Hero tagline | ✅ | — |
| Hero intro | ✅ | — |
| Hero button 1 `Visit AiBi website ↗` (filled, new tab) | ✅ (label + URL `https://aibi.ae`); verify **new-tab** flag | Admin → Pages → AiBi → Block #1 `serviceHero` → **primary** group → `variant` / new-tab. |
| Hero button 2 `Book a consultation` | ✅ | — |
| Sub-nav | ✅ (both Consulting and Intelligence anchor to `#divisions` — acceptable) | — |
| Trust strip item 1 title `Dubai Mainland licensed (DET)` | ⚠ Current title `Dubai Mainland licensed` — missing `(DET)` | Admin → Pages → AiBi → Block #3 `benefitsGrid` → items[0].title. |
| Trust strip item 2 | ✅ | — |
| Trust strip item 3 title `Partner network of CSPs, law firms and auditors` | ⚠ Current title `Partner network` only | Admin → Pages → AiBi → Block #3 `benefitsGrid` → items[2].title. |
| Trust strip item 4 title `Institutional AI and evidence advisory` | ⚠ Current title `Institutional AI advisory` — missing "and evidence" | Admin → Pages → AiBi → Block #3 `benefitsGrid` → items[3].title. |
| Two divisions label + H2 + body | ✅ | — |
| Division 1 content (5 services) | ✅ | — |
| Division 1 **button `Explore AiBi Consulting ↗`** | ⚠ Rendered as a "quote" string, not a Button | Admin → Pages → AiBi → Block #4 `tabbedContent` → tabs[0].quote is being misused. Add a `button` field to the tab schema at [src/blocks/schema/tabbedContent.ts](enrichers-candidate-a-redesign/src/blocks/schema/tabbedContent.ts), render as an external-link button. |
| Division 2 content (4 services) | ✅ | — |
| Division 2 **button `Explore AiBi Intelligence ↗`** | ⚠ Same issue as Division 1 | Same location as Division 1. Admin → Pages → AiBi → Block #4 `tabbedContent` → tabs[1]. |
| Flagship **label `FLAGSHIP SERVICE`** | ❌ richTextBlock has no eyebrow | Add eyebrow field to [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts); then Admin → Pages → AiBi → Block #5 `richTextBlock` → eyebrow. |
| Flagship H2 + body | ✅ | — |
| Flagship **button `Optimise your operations ↗`** | ❌ richTextBlock has no button field | Add `button` group to [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts); then Admin → Pages → AiBi → Block #5 → button. |
| Why AiBi (4 cards) | ✅ | — |
| Leadership — 2 names + roles | ✅ | — |
| Leadership **link `Meet the team ↗`** | ❌ `leadershipCtaLabel` and `leadershipCtaUrl` both null | Admin → Pages → AiBi → Block #7 `teamGrid` → fields **leadershipCtaLabel** and **leadershipCtaUrl**. |
| Closing banner H2 + subline + 2 buttons + details line | ✅ | — |
| FAQs 6 Qs | ✅ | — |
| **"Other Business Verticals"** — current page shows **Agriculture** in place of **AiBi** | ⚠ | Admin → Pages → AiBi → Block #10 `businessGroupCards` → items. Same decision. |

---

## Cross-page summary (no duplication)

### Content-only fixes (admin, no code)
- Business Brokerage hero secondary button label/URL — one admin edit.
- AiBi Trust strip titles (3 of 4 need the PDF wording) — admin edits on block #3.
- AiBi Leadership CTA link — admin edit on block #7.
- Agriculture Mudarabah extra button removal — one admin edit.
- Business Brokerage extra block removal — one admin edit on block #6.
- All 4 consultation forms — add the per-page "I'm interested in" / "I want to" options (schema already exists, fields are empty).
- "Other Business Verticals" on `/real-estate`, `/business-brokerage`, `/aibi` — decide strict PDF vs self-exclusion and set accordingly.

### Fixes that need schema + component changes first
- **H1 blue second line** — extend `serviceHero` schema + update `ServiceHero.tsx` rendering, then split each hero heading in the admin on all 4 pages.
- **richTextBlock eyebrow + button** — needed for `/real-estate` Dubai section (`PROPERTY BROKERAGE · DUBAI` + Visit Enrichers Properties button) and `/aibi` Flagship (`FLAGSHIP SERVICE` + Optimise your operations button). Schema: [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts). Renderer: [src/blocks/RichTextSection.tsx](enrichers-candidate-a-redesign/src/blocks/RichTextSection.tsx).
- **tabbedContent per-tab button** — needed for AiBi Division 1 / Division 2 CTAs. Schema: [src/blocks/schema/tabbedContent.ts](enrichers-candidate-a-redesign/src/blocks/schema/tabbedContent.ts).
- **agricultureFeature chip arrays** — optional, needed only if Skardu Features/Nearby and Baab-ul-Ilm Focus areas should be true chips instead of body text. Schema: [src/blocks/schema/agricultureFeature.ts](enrichers-candidate-a-redesign/src/blocks/schema/agricultureFeature.ts).

### Items confirmed matching PDF — no action
- Every hero eyebrow, intro paragraph, tagline (where present), FAQ list, Guide list, service grid, step grid and card grid.
- All sub-navs (after the earlier Lahore insertion).
- All consultation form contact blocks (phone / WhatsApp / email / hours).
- AiBi Trust strip exists with 4 items; closing-banner details line is verbatim.
- Real Estate Skardu stats band is fully populated.
