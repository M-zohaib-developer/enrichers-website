# Navigation & Risk-strip audit (v2, with "where to fix")

**Compared against:** the 6-line requirement block pasted by the user:

1. Risk and Regulatory Strip — remove from the top, add to the disclaimer.
2. Markets menu — PSX, PMEX, Get Started.
3. Business Verticals menu — Financial Brokerage (includes PSX/PMEX), Real Estate, Agriculture, Business Brokerage, AiBi *only*.
4. Platforms menu — MT5, EClear.
5. Knowledge Hub — separate PSX and PMEX glossaries.
6. About — take Strategic Partners outside of About.

**Scope:** read-only review. For every gap this version names the exact Payload admin path and/or source file + line where the fix would land. **No edits applied.**

Common admin URLs:
- Header global: `http://localhost:3004/admin/globals/header`
- Footer global: `http://localhost:3004/admin/globals/footer`

Legend: ✅ matches · ⚠ partial · ❌ not done.

---

## 1. Risk and Regulatory Strip — ❌

**What the requirement says:** remove the strip from the top of the page and move the same copy to **the disclaimer page** (`/disclaimer`), not just the footer paragraph. That is the editor's stated reading of the PDF.

### Step A — remove the strip from the top

- **Admin:** Globals → Header → `riskNotice` → **enabled** → uncheck. Field path: `header.riskNotice.enabled`.
- **Schema (optional):** [src/Header/config.ts:141](enrichers-candidate-a-redesign/src/Header/config.ts#L141) — delete the whole `riskNotice` group if the editor should no longer see it in the admin.
- **Render (optional):** [src/Header/Component.client.tsx:165](enrichers-candidate-a-redesign/src/Header/Component.client.tsx#L165) — remove the line that paints `<RiskNotice />` above the nav bar.

### Step B — add the same copy to the `/disclaimer` page

- **Target:** Admin → Pages → **Disclaimer** (slug `/disclaimer`; page exists, status = published, currently **3 blocks**). This is the page the PDF points at.
- **How:** add a new block carrying the strip's exact copy. A `richTextBlock` placed at the top of the layout is the smallest change — no schema work needed. Schema: [src/blocks/schema/richTextBlock.ts](enrichers-candidate-a-redesign/src/blocks/schema/richTextBlock.ts). Renderer: [src/blocks/RichTextSection.tsx](enrichers-candidate-a-redesign/src/blocks/RichTextSection.tsx).
- **Copy to paste** (today's strip wording, verbatim):
  > Risk notice: Trading in futures and financial markets carries inherent risk. No guaranteed returns. Enrichers operates under SECP regulatory oversight; content is for information and education, not personalised advice.

### Already-adjacent copy — for context only

The footer already carries very similar wording:
- **Footer `legalParagraphs[2]`** (the "Disclaimer." paragraph; schema at [src/Footer/config.ts:193](enrichers-candidate-a-redesign/src/Footer/config.ts#L193)) — overlaps ~80% with the strip, so visitors on any page already see the same message in the footer. Leave this paragraph alone; the requirement is about the top strip + the `/disclaimer` page, not this paragraph.
- Footer global also has a top-level `disclaimer` textarea (currently `null`, `admin.hidden`; schema at [src/Footer/config.ts:257](enrichers-candidate-a-redesign/src/Footer/config.ts#L257)) — unused. Not the target per the user's reading.

### Minimum admin-only patch
If no schema/code change is acceptable: (1) uncheck `header.riskNotice.enabled`; (2) on the `/disclaimer` page, add a new `richTextBlock` at position 0 with the strip copy. Everything downstream works.

---

## 2. Markets menu — ⚠

Current `header.navItems[0]` = "Markets":

| Group | Items |
|---|---|
| Brokerage | PSX Stocks · PMEX Markets |
| Get started | Open an account · MT5 platform · FAQs |

**Interpretation note:** the requirement line reads *"Markets — PSX, PMEX, Get Started"*. That could mean (a) a flat 3-item list where "Get Started" is a single link, or (b) two sections where "Get Started" is the group heading. The live site is (b). Need the editor to confirm which.

**Where to change (if moving to flat):**
- Admin → Globals → Header → `navItems[0].groups` — flatten into one group of three items. Field at [src/Header/config.ts:47](enrichers-candidate-a-redesign/src/Header/config.ts#L47).

**Also:** if **MT5** moves to a new Platforms menu (req #4), remove "MT5 platform" from this menu's "Get started" group at the same time.

---

## 3. Business Verticals menu — ❌

Current `header.navItems[1]` = "Business Verticals":

| Group | Items |
|---|---|
| Land & agriculture | Arid Land Development · Agriculture · Agriculture Research Centre |
| Advisory & hospitality | Business Brokerage · Tourism & Hospitality |

| Required item | Status | Where to change |
|---|---|---|
| Financial Brokerage (includes PSX/PMEX) | ❌ missing | Admin → Globals → Header → `navItems[1].groups[].items[]` — add a new entry. Target URL **TBD**: either new `/financial-brokerage` page (does not exist — see §B below) or a hub that links to `/stock-broking` + `/commodity-brokerage`. |
| Real Estate | ❌ missing | Admin → Globals → Header → `navItems[1]` — add entry pointing to `/real-estate/` (page exists, 11 blocks). |
| Agriculture | ✅ present | — |
| Business Brokerage | ✅ present | — |
| AiBi | ❌ missing | Admin → Globals → Header → `navItems[1]` — add entry pointing to `/aibi/` (page exists, 10 blocks). |
| Arid Land Development (currently present) | ⚠ extra | Admin → remove from `navItems[1]`. |
| Agriculture Research Centre (currently present) | ⚠ extra | Admin → remove from `navItems[1]`. |
| Tourism & Hospitality (currently present) | ⚠ extra | Admin → remove from `navItems[1]`. |

Schema: [src/Header/config.ts:47](enrichers-candidate-a-redesign/src/Header/config.ts#L47) (defines `navItems` → `groups` → `items`).

**Target state (5 items in order):** Financial Brokerage · Real Estate · Agriculture · Business Brokerage · AiBi.

---

## 4. Platforms menu — ❌

The whole menu does not exist.

**Where to add it:**
- Admin → Globals → Header → `navItems` — insert a new top-level item `Platforms` (schema at [src/Header/config.ts:47](enrichers-candidate-a-redesign/src/Header/config.ts#L47)) with two children:
  - **MT5** — currently at `/download-metatrader-5-for-your-device/` (6 blocks, real page). There is also a stub at `/mt5-app` (1 block); see §C below.
  - **EClear** — ❌ no page exists under `eclear`, `e-clear`, or `e-clearing`. Page must be created first (admin → Pages → Create).
- Remove "MT5 platform" from `navItems[0]` ("Markets" → Get started) at the same time.

---

## 5. Knowledge Hub — Financial Glossary split — ❌

Current `navItems[2]` ("Knowledge Hub") → Research & insights group → single link **Financial glossary** → `/financial-glossary/`. The page is **one combined A–Z glossary** (23 letter groups, hero body references both markets).

**Where to change:**
- **New pages (code/content):**
  - Create `/financial-glossary-psx` (or `/psx-glossary`) — new page in admin.
  - Create `/financial-glossary-pmex` (or `/pmex-glossary`) — new page in admin.
  - Or split the single page into `tabbedContent` tabs — schema at [src/blocks/schema/tabbedContent.ts](enrichers-candidate-a-redesign/src/blocks/schema/tabbedContent.ts).
- **Menu update:** Admin → Globals → Header → `navItems[2].groups[0].items[]` — replace the single Financial glossary entry with two entries (or keep one entry if the single page gains PSX/PMEX tabs).
- **Footer mirror:** Admin → Globals → Footer → `insightsLearning.links[]` — same split (see §A.3 below).

---

## 6. About — Strategic Partners outside — ❌

Current `navItems[3]` ("About") → Trust group → **Strategic partners** → `/strategicpartner/`.

**Where to change:**
- Admin → Globals → Header → `navItems[3].groups[].items[]` — remove the Strategic Partners entry.
- Add it somewhere else — requirement does not specify the new home. Options:
  - A new top-level nav item `Partners` → `/strategicpartner/`.
  - Add under a new or existing group — needs editor decision.
- **Footer mirror:** Admin → Globals → Footer → `company.links[]` still carries Strategic partners (see §A.4 below).
- Schema: [src/Header/config.ts:47](enrichers-candidate-a-redesign/src/Header/config.ts#L47).

---

## Scoreboard (header only)

| # | Requirement | Fulfilled? |
|---|---|---|
| 1 | Risk strip moved from top to the disclaimer page | ❌ |
| 2 | Markets — PSX, PMEX, Get Started | ⚠ (semantics TBD) |
| 3 | Business Verticals = FM-broker / RE / Agri / BB / AiBi only | ❌ |
| 4 | Platforms menu (MT5, EClear) | ❌ |
| 5 | Knowledge Hub — PSX + PMEX glossaries separately | ❌ |
| 6 | About — Strategic Partners outside | ❌ |

---

## Deep-review notes — ambiguities in the PDF to lock down before building

Going through each requirement a second time, these are the decisions the editor needs to make explicit before anyone touches the admin. They are called out so nothing gets patched one way and then re-patched another.

### §1. "the disclaimer" — settled above as the `/disclaimer` page, per the editor's reading
- The PDF text alone could equally mean the footer "Disclaimer." paragraph, the hidden footer `disclaimer` field, or the `/disclaimer` page. The user has confirmed it is **the `/disclaimer` page** — Step B in §1 above.

### §2. Markets — PSX, PMEX, "Get Started" — one item or a group?
Live site currently has PSX Stocks + PMEX Markets in one group and a "Get started" group (Open an account, MT5 platform, FAQs). The PDF line is ambiguous:
- **Interpretation A** — Three flat links: PSX, PMEX, Get Started. "Get Started" is a single link to e.g. `/open-account/` or `/get-started/`.
- **Interpretation B** — Two groups: Brokerage (PSX, PMEX) and Get started (sub-items). The current site already matches this reading.

Separate from the above, **MT5 must come out of this menu** when req #4 lands (it moves to Platforms). After MT5 leaves, the "Get started" group contains Open an account + FAQs — still valid as a group.

**Editor decision needed:** A vs B. `/get-started` page does not exist today.

### §3. Business Verticals — exact 5-item list, intentional overlap with Markets
PDF: `Financial Brokerage (includes PSX/PMEX) · Real Estate · Agriculture · Business Brokerage · AiBi`, "only".

- **"Financial Brokerage (includes PSX/PMEX)"** reads like a parent/landing that wraps PSX + PMEX. This overlaps with the Markets menu (req #2) on purpose — one as the trading-floor menu, one as the group/vertical card.
- `/financial-brokerage` page does **not** exist today. Options:
  - **A.** Create a new `/financial-brokerage` landing that links down to `/stock-broking/` + `/commodity-brokerage/`.
  - **B.** Point the nav entry at one of the two existing PSX/PMEX pages directly (loses the "wraps both" reading).
- **"only"** means remove Arid Land Development, Agriculture Research Centre, Tourism & Hospitality from this menu. Those pages still exist; they just stop being top-level nav items here.

**Delta to apply:**
| Action | Items |
|---|---|
| Add | Financial Brokerage · Real Estate · AiBi |
| Keep | Agriculture · Business Brokerage |
| Remove | Arid Land Development · Agriculture Research Centre · Tourism & Hospitality |

### §4. Platforms — MT5 and "EClear to be Added (listed below)"
Two readings of "to be Added":
- **A.** EClear is a planned future entry — place it in the menu as a stub or omit until the page exists.
- **B.** The PDF is directing *us* to add it (i.e. create the page now and list it).

Either way, **the Platforms menu itself does not exist today**. MT5 currently sits under Markets → Get started as "MT5 platform". The two live MT5 pages (see §C) need to be resolved before linking.

No page exists under `eclear`, `e-clear`, or `e-clearing` — if we go with reading B, the page must be created first.

### §5. Knowledge Hub — glossary split
- Live `/financial-glossary/` is one combined A–Z page (23 letter groups). The hero body references both markets but the content is not partitioned by PSX/PMEX.
- The requirement line says "currently only PMEX" — the live state is actually combined. The content audit may differ from the user's own observation; either way the required end state (two separate glossaries) is the same.

**Two paths:**
- **A.** Split into two pages — `/financial-glossary-psx` + `/financial-glossary-pmex`, two Knowledge Hub menu entries.
- **B.** Keep one page, add `tabbedContent` tabs for PSX / PMEX, keep one menu entry.

Editor decision needed. Approach A is a cleaner URL story (per-market deep links); approach B keeps current SEO and permalinks.

### §6. About — move Strategic Partners out of About, destination unspecified
The requirement line ends mid-sentence in the paste (`About – Take SP Outside of A`) — likely truncated "About" or "About menu".

Where it should land is **not stated**. Candidates:
- **A.** New top-level nav item `Partners` → `/strategicpartner/`.
- **B.** A new "Partners / Investors" menu grouping Strategic Partners with related pages.
- **C.** Under Business Verticals (unlikely — SP is not a vertical).
- **D.** Under the right-side CTA chips (treat it like Careers).

The URL `/strategicpartner/` stays the same either way.

**Editor decision needed.**

### §A. Footer mirrors — same decisions apply there
After every header decision above, the footer needs the matching edit:
- `tradeInvest.links[]` — remove MT5 platform (mirrors §2/§4).
- `theGroup.links[]` — replace with the exact 5 items (mirrors §3).
- `insightsLearning.links[]` — split glossary (mirrors §5).
- `company.links[]` — remove Strategic partners (mirrors §6).

If the editor only edits the header, these four footer columns keep the old structure and the two halves of the site contradict each other.

---

# Other things impacted by the same requirements

The 6 requirements touch only the header, but the footer and several page-level items mirror the same structures. These are extra follow-on issues the user will hit if we only patch the header.

## §A. Footer — mirror of the same problems

Footer schema: [src/Footer/config.ts](enrichers-candidate-a-redesign/src/Footer/config.ts). Admin → Globals → Footer.

### A.1 `tradeInvest` column — ⚠ MT5 lives here too

Currently (at [src/Footer/config.ts:106](enrichers-candidate-a-redesign/src/Footer/config.ts#L106)): Stock Broking · Commodity Brokerage · Open an account · **MT5 platform**.

**Where to change:** Admin → Globals → Footer → `tradeInvest.links[]` — remove `MT5 platform` entry (and add a Platforms column/entry mirroring req #4 if desired).

### A.2 `theGroup` column — ❌ same wrong set as header

Currently (at [src/Footer/config.ts:112](enrichers-candidate-a-redesign/src/Footer/config.ts#L112)): Business Brokerage · Arid Land Development · Agriculture · Agriculture Research Centre · Tourism & Hospitality · Skardu Riverside Hotel.

**Where to change:** Admin → Globals → Footer → `theGroup.links[]` — replace with the same 5 items as the header Business Verticals menu: Financial Brokerage · Real Estate · Agriculture · Business Brokerage · AiBi.

### A.3 `insightsLearning` column — ⚠ single glossary link

Currently (at [src/Footer/config.ts:125](enrichers-candidate-a-redesign/src/Footer/config.ts#L125)): Research notes · Articles · **Financial glossary** · FAQs.

**Where to change:** Admin → Globals → Footer → `insightsLearning.links[]` — once req #5 splits the glossary, replace the single link with two (or keep one if the single page gains PSX/PMEX tabs).

### A.4 `company` column — ❌ Strategic Partners still here too

Currently (at [src/Footer/config.ts:131](enrichers-candidate-a-redesign/src/Footer/config.ts#L131)): About Enrichers · Leadership · Careers · **Strategic partners** · Contact us.

**Where to change:** Admin → Globals → Footer → `company.links[]` — remove Strategic partners entry, mirroring the About-menu move in req #6.

## §B. Pages the new requirements imply must exist

| Required page | Exists? | Where to create (if missing) |
|---|---|---|
| `/financial-brokerage` | ❌ | Admin → Pages → Create. Decide whether this is a new landing or whether the nav item links to `/stock-broking/` + `/commodity-brokerage/` directly. |
| `/real-estate` | ✅ 11 blocks | Just link from Admin → Globals → Header → Business Verticals menu. |
| `/aibi` | ✅ 10 blocks | Just link from Admin → Globals → Header → Business Verticals menu. |
| `/eclear` | ❌ (no page under `eclear`, `e-clear`, `e-clearing`) | Admin → Pages → Create before linking from the new Platforms menu. |
| `/financial-glossary-psx` (or `/psx-glossary`) | ❌ | Admin → Pages → Create (or add `tabbedContent` tabs on the existing page). |
| `/financial-glossary-pmex` (or `/pmex-glossary`) | ❌ | Same. |

## §C. MT5 page duplication — ⚠

Two pages cover MT5 today:
- `/mt5-app` — 1 block (`serviceHero` "Download MetaTrader 5") — stub.
- `/download-metatrader-5-for-your-device` — 6 blocks (hero, Key features, Trade on the device that suits you, From download to first trade, Trading on PMEX FAQ, Ready to start trading) — the real page.

**Where to change:** Admin → Pages → MT5 app (the stub) — delete or merge; pick one page as the Platforms menu target.

## §D. Risk-strip relocation target — where the copy should land

Three possible homes, all described under §1 above. The simplest is **do nothing further on the copy side** — the footer `legalParagraphs[2]` paragraph at [src/Footer/config.ts:193](enrichers-candidate-a-redesign/src/Footer/config.ts#L193) already says essentially the same thing. Just disable the top strip and the user will still see the disclaimer in the footer.

## §E. Items not touched by the 6 requirements

These are listed for awareness only — leave as-is unless a later note changes them:
- Header "Careers" top-level entry.
- Header right-side CTAs "Open Account" and "Book a Consultation".
- Footer `regulationLinks` (SECP, PMEX membership, ADFM, etc.), `legalParagraphs`, `bottomLinks` (Privacy Policy, Terms of Use, Disclaimer page link), `officesLine`, `copyrightText`.

---

## Combined scoreboard (header + footer + pages)

| Area | Status | Where to fix |
|---|---|---|
| Header risk strip | ❌ | Admin → Globals → Header → `riskNotice.enabled` |
| Header Markets menu | ⚠ | Admin → Globals → Header → `navItems[0]` |
| Header Business Verticals menu | ❌ | Admin → Globals → Header → `navItems[1]` |
| Header Platforms menu | ❌ (does not exist) | Admin → Globals → Header → `navItems` (insert new) |
| Header Knowledge Hub glossary | ❌ | Admin → Globals → Header → `navItems[2].groups[0].items` |
| Header About (Strategic Partners inside) | ❌ | Admin → Globals → Header → `navItems[3].groups[1].items` |
| Footer `tradeInvest` (MT5 placement) | ❌ | Admin → Globals → Footer → `tradeInvest.links` |
| Footer `theGroup` (business verticals list) | ❌ | Admin → Globals → Footer → `theGroup.links` |
| Footer `insightsLearning` (glossary single) | ❌ | Admin → Globals → Footer → `insightsLearning.links` |
| Footer `company` (Strategic Partners inside) | ❌ | Admin → Globals → Footer → `company.links` |
| `/eclear` page | ❌ missing | Admin → Pages → Create |
| `/financial-brokerage` page | ❌ missing | Admin → Pages → Create (or decide not to create) |
| PSX glossary page | ❌ missing | Admin → Pages → Create (or add tabs to existing page) |
| PMEX glossary page | ❌ missing | Admin → Pages → Create |
| MT5 `/mt5-app` stub | ⚠ | Admin → Pages → MT5 app → delete or merge |
| Risk-strip copy already in footer disclaimer | ✅ (overlap, nothing lost on removal) | — |
