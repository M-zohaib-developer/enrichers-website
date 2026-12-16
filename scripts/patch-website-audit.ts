/**
 * Patch script for "Enrichers Website Audit" PDF.
 * Applies text-only changes across pages. Skips items that require new
 * schema fields or new blocks (listed in the agent's final summary).
 *
 * Safe to re-run — only mutates named blocks on named pages by blockType.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'

type Patch = (b: any) => void

async function patchPage(payload: any, slug: string, patches: Record<string, Patch>) {
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    draft: false,
    overrideAccess: true,
  })
  const doc = res.docs[0] as any
  if (!doc) {
    console.log(`SKIP ${slug} — page missing`)
    return
  }
  const layout = (doc.layout as any[]).map((b) => {
    const p = patches[b.blockType]
    if (p) {
      try { p(b) } catch (e) { console.error(`  patch error on ${b.blockType}:`, e) }
    }
    return b
  })
  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { layout } as any,
    overrideAccess: true,
    context: { skipRevalidate: true } as any,
  })
  console.log(`OK ${slug}`)
}

async function main() {
  const payload = await getPayload({ config })

  // ---------- HOME ----------
  // PDF: hero body text update, CTA labels, readyWhenYouAre heading/body.
  // Skipped (need new blocks / fields): WHO WE ARE About block, Success Stories
  // (testimonials + client images), Leadership Awards, Licenses/Regulation/Disclosures,
  // Lead Magnet (Beginner's Guide), timeframes under account-opening steps.
  await patchPage(payload, 'home', {
    marketHero: (b) => {
      b.body =
        "Enrichers Investment Group is a diversified conglomerate with businesses spanning financial markets, real estate, management consultancy, business brokerage and agriculture, creating opportunities across multiple sectors."
      const btn1 = (b.buttons ?? [])[0]
      const btn2 = (b.buttons ?? [])[1]
      if (btn1) { btn1.label = 'Explore Investment Options'; btn1.url = '/open-account/' }
      if (btn2) { btn2.label = 'Speak to an Advisor';        btn2.url = '/contact-us/#consultation' }
    },
    readyWhenYouAre: (b) => {
      // keep existing — this is the closing band; PDF leaves it in place.
    },
  })

  // ---------- STOCK BROKING (PSX) ----------
  await patchPage(payload, 'stock-broking', {
    serviceHero: (b) => {
      b.heading = 'Your Gateway to Investing in the Pakistan Stock Exchange.'
      b.body =
        "Access Pakistan's leading listed companies with a trusted, SECP-regulated broker, backed by market research, investment insights and dedicated advisor support."
      if (b.primary) { b.primary.label = 'Open PSX Account'; b.primary.url = '/open-account/' }
      if (b.secondary) { b.secondary.label = 'Talk to An Expert'; b.secondary.url = '/contact-us/#consultation' }
    },
    tabbedContent: (b) => {
      b.eyebrow = 'PSX Offerings'
      b.heading = 'Equities, IPOs and Portfolio Management'
      b.body =
        "Access Pakistan's capital markets through equity investments, participate in Initial Public Offerings (IPOs), and build a portfolio aligned with your financial goals."
      const tabs = b.tabs ?? []
      if (tabs[0]) {
        tabs[0].label = 'Stock Market'
        tabs[0].heading = 'Stock Market'
        tabs[0].body = 'Invest in shares of companies listed on the Pakistan Stock Exchange (PSX).'
      }
      if (tabs[1]) {
        tabs[1].label = 'IPO Subscriptions'
        tabs[1].heading = 'IPO Subscriptions'
        tabs[1].body =
          'Participate in Initial Public Offerings (IPOs) and subscribe to shares of companies entering the public market through the Pakistan Stock Exchange.'
      }
      if (tabs[2]) {
        tabs[2].label = 'Portfolio Management'
        tabs[2].heading = 'Portfolio Management'
        tabs[2].body =
          'Build and manage a diversified investment portfolio across listed companies, aligned with your investment objectives, risk appetite, and financial horizon.'
      }
    },
    processSteps: (b) => {
      b.eyebrow = 'Account opening'
      b.heading = 'Step-by-step account opening'
      const s = b.steps ?? []
      if (s[0]) { s[0].title = 'Form Submitted'; s[0].body = 'Complete the account opening form and provide the required identification and supporting documents.' }
      if (s[1]) { s[1].title = 'Get your Dedicated Agent'; s[1].body = 'A dedicated relationship manager is assigned to guide you through onboarding and assist you at every stage.' }
      if (s[2]) { s[2].title = 'Complete Identity Verification'; s[2].body = 'Complete OTP authentication, KYC and AML checks to verify your identity and financial background.' }
      if (s[3]) { s[3].title = 'Regulatory & Compliance Approval'; s[3].body = 'Your application undergoes the necessary compliance checks, including applicable NCCPL verification and regulatory formalities.' }
      if (s[4]) { s[4].title = 'Trading Account Activated'; s[4].body = 'Once all required checks and formalities are complete, your trading account is activated.' }
      if (s[5]) { s[5].title = 'Make Your First Investment'; s[5].body = 'Receive official bank details and payment instructions, fund your account, and begin your investment journey.' }
    },
    requirementsChecklist: (b) => {
      // NOTE: PDF asks for PSX Normal + PSX Sahulat tabs. We only have a single group here.
      // Update to the PSX Normal list from the PDF; Sahulat variant needs a schema extension
      // and is listed as skipped.
      const g = (b.groups ?? [])[0]
      if (g) {
        g.title = 'Stock broking (PSX Normal)'
        g.items = [
          { label: 'CNIC Copy' },
          { label: 'Mobile Number' },
          { label: 'Valid Email Address' },
          { label: "Mother's Name" },
          { label: '24 Digit IBAN' },
          { label: 'Cheque Book Picture' },
          { label: 'Source of Income' },
          { label: 'Zakaat Declaration Form (Optional)' },
          { label: 'Proof of Income (Income Tax Return or Salary Slip)' },
        ]
      }
    },
    consultationQualifier: (b) => {
      b.heading = 'Speak to an Investment Advisor'
      b.subheading =
        'Share your investment goals and budget with us. Our dedicated team of experts will contact you to understand your requirements and develop a tailored investment plan.'
      b.formIntro = 'A few quick questions to ensure we develop a plan tailored to your goal.'
    },
    guideAccordion: (b) => {
      b.heading = 'How to select the right stock broker in Pakistan?'
      b.intro =
        'The right brokerage can shape your investing experience. Explore the key factors to consider when evaluating brokers, from regulatory credentials and trading costs to platform features and investor support.'
    },
    readyWhenYouAre: (b) => {
      b.heading = 'Open Your PSX Account Online'
      b.body = 'Or visit us at our nearest office (Lahore, Islamabad).'
      const btns = b.buttons ?? []
      if (btns[0]) { btns[0].label = 'Open PSX Account'; btns[0].url = '/open-account/' }
      if (btns[1]) { btns[1].label = 'Talk to an Expert'; btns[1].url = '/contact-us/#consultation' }
    },
  })

  // ---------- COMMODITY BROKERAGE (PMEX) ----------
  await patchPage(payload, 'commodity-brokerage', {
    serviceHero: (b) => {
      b.heading = 'Your Gateway to Trading in the Pakistan Mercantile Exchange.'
      b.body =
        'Trade financial instruments such as commodities, currency pairs and US indices futures on PMEX through a trusted, SECP-regulated broker. Access market insights, research and dedicated advisor support to help you make informed trading decisions.'
      if (b.primary) { b.primary.label = 'Open PMEX Account'; b.primary.url = '/open-account/' }
      if (b.secondary) { b.secondary.label = 'Talk to An Expert'; b.secondary.url = '/contact-us/#consultation' }
    },
    requirementsChecklist: (b) => {
      // Only one group here; PDF wants Normal + Sahulat split. We apply PMEX Normal list;
      // Sahulat tabs noted as skipped.
      const g = (b.groups ?? [])[0]
      if (g) {
        g.title = 'Commodity brokerage (PMEX Normal)'
        g.items = [
          { label: 'CNIC Copy' },
          { label: 'Mobile Number' },
          { label: 'Valid Email Address' },
          { label: 'Marital Status' },
          { label: "Mother's Name" },
          { label: '24 Digit IBAN' },
          { label: 'Cheque Book Picture' },
          { label: 'Proof of Income (Income Tax Return or Salary Slip)' },
        ]
      }
    },
    consultationQualifier: (b) => {
      b.heading = 'Speak to a Trading Advisor'
      b.subheading =
        'Share your trading goal and budget with us. Our dedicated team of experts will contact you to understand your requirements and develop a tailored trading plan.'
      b.formIntro = 'A few quick questions to ensure we develop a plan tailored to your goal.'
    },
    guideAccordion: (b) => {
      b.heading = 'How to select the right commodity broker in Pakistan?'
      b.intro =
        'The right brokerage can shape your investing experience. Explore the key factors to consider when evaluating brokers, from regulatory credentials and trading costs to platform features and trader support.'
    },
  })

  // ---------- OPEN ACCOUNT ----------
  await patchPage(payload, 'open-account', {
    serviceHero: (b) => {
      b.heading = 'Open Your Brokerage Account'
      b.body =
        "Whether you're looking to trade shares on the Pakistan Stock Exchange or commodities on the Pakistan Mercantile Exchange, getting started is simple. Choose your market and complete your account application online."
    },
    investmentPathCards: (b) => {
      b.heading = 'Select Your Market'
      const cards = b.cards ?? []
      if (cards[0]) {
        cards[0].title = 'Pakistan Stock Exchange'
        cards[0].body =
          'Enrichers Securities (Pvt.) Ltd. — Licensed & TREC Holder of the Pakistan Stock Exchange.'
        const btn = (cards[0].buttons ?? [])[0]
        if (btn) { btn.label = 'Open PSX Account'; btn.url = 'https://aof.eclear.com.pk/espl' }
      }
      if (cards[1]) {
        cards[1].title = 'Pakistan Mercantile Exchange'
        cards[1].body =
          'Enrichers (Pvt.) Ltd. — Licensed & Corporate Member of the Pakistan Mercantile Exchange.'
        const btn = (cards[1].buttons ?? [])[0]
        if (btn) { btn.label = 'Open PMEX Account'; btn.url = 'https://www.aof.com.pk/' }
      }
      if (cards[2]) {
        cards[2].title = 'Not Sure Where to Start?'
        cards[2].body =
          'Share your goal with us and our team will help you understand the available options and help select the account that suits your need.'
        const btn = (cards[2].buttons ?? [])[0]
        if (btn) { btn.label = 'Talk to an Advisor'; btn.url = '#consultation' }
      }
    },
    processSteps: (b) => {
      b.heading = 'Step-by-Step Account Opening'
      const s = b.steps ?? []
      if (s[0]) { s[0].title = 'Form Submitted'; s[0].body = 'Complete the account opening form and provide the required identification and supporting documents.' }
      if (s[1]) { s[1].title = 'Get your Dedicated Agent'; s[1].body = 'A dedicated relationship manager is assigned to guide you through onboarding and assist you at every stage.' }
      if (s[2]) { s[2].title = 'Complete Identity Verification'; s[2].body = 'Complete OTP authentication, KYC and AML checks to verify your identity and financial background.' }
      if (s[3]) { s[3].title = 'Regulatory & Compliance Approval'; s[3].body = 'Your application undergoes the necessary compliance checks, including applicable NCCPL verification and regulatory formalities.' }
      if (s[4]) { s[4].title = 'Trading Account Activated'; s[4].body = 'Once all required checks and formalities are complete, your trading account is activated.' }
      if (s[5]) { s[5].title = 'Make Your First Investment'; s[5].body = 'Receive official bank details and payment instructions, fund your account, and begin your investment journey.' }
    },
    requirementsChecklist: (b) => {
      b.heading = 'Documents Required'
      // PSX Normal + PMEX Normal; Sahulat tabs noted as skipped.
      const groups = b.groups ?? []
      if (groups[0]) {
        groups[0].title = 'Stock broking (PSX Normal)'
        groups[0].items = [
          { label: 'CNIC Copy' },
          { label: 'Mobile Number' },
          { label: 'Valid Email Address' },
          { label: "Mother's Name" },
          { label: '24 Digit IBAN' },
          { label: 'Cheque Book Picture' },
          { label: 'Source of Income' },
          { label: 'Zakaat Declaration Form (Optional)' },
          { label: 'Proof of Income (Income Tax Return or Salary Slip)' },
        ]
      }
      if (groups[1]) {
        groups[1].title = 'Commodity brokerage (PMEX Normal)'
        groups[1].items = [
          { label: 'CNIC Copy' },
          { label: 'Mobile Number' },
          { label: 'Valid Email Address' },
          { label: 'Marital Status' },
          { label: "Mother's Name" },
          { label: '24 Digit IBAN' },
          { label: 'Cheque Book Picture' },
          { label: 'Proof of Income (Income Tax Return or Salary Slip)' },
        ]
      }
    },
    consultationQualifier: (b) => {
      b.heading = 'Speak to an Advisor First?'
    },
  })

  // ---------- MT5 PLATFORM ----------
  await patchPage(payload, 'download-metatrader-5-for-your-device', {
    processSteps: (b) => {
      const s = b.steps ?? []
      if (s[0]) { s[0].title = 'Register your PMEX Account'; s[0].body = 'Complete the online account opening form with your personal and banking details to begin your registration.' }
      if (s[1]) { s[1].title = 'Verify your PMEX Account'; s[1].body = 'Verify your details using the OTP sent by NCCPL to your registered mobile number and complete the required KYC documentation.' }
      if (s[2]) { s[2].title = 'Add Capital to your PMEX Account'; s[2].body = 'Transfer capital to your PMEX account using the payment instructions and account details provided.' }
      if (s[3]) { s[3].title = 'Start Trading on your PMEX Account'; s[3].body = 'Log in to MetaTrader 5 using your Enrichers PMEX trading credentials and begin your trading journey.' }
    },
    readyWhenYouAre: (b) => {
      const btns = b.buttons ?? []
      if (btns[0]) { btns[0].label = 'Open PMEX Account'; btns[0].url = '/open-account/' }
      if (btns[1]) { btns[1].label = 'Talk to an Advisor'; btns[1].url = '/contact-us/#consultation' }
    },
  })

  // ---------- FAQs ----------
  await patchPage(payload, 'faqs', {
    knowledgeHero: (b) => {
      b.eyebrow = 'Your guide'
      b.heading = 'Frequently Asked Questions'
      b.body =
        "Find answers to your questions about investing, trading, our services and Enrichers. Can't find your answer? Ask us on WhatsApp."
    },
    contactDetails: (b) => {
      b.heading = 'Get in Touch!'
    },
  })

  // ---------- ABOUT ENRICHERS ----------
  await patchPage(payload, 'about-us', {
    serviceHero: (b) => {
      b.heading = 'A diversified group. A legacy of growth.'
      b.body =
        'Enrichers began as a brokerage and has since evolved into a diversified group of companies with businesses spanning financial markets, real estate, management consultancy, business brokerage and agriculture, creating opportunities across multiple sectors.'
      if (b.primary) { b.primary.label = 'Meet Our Leadership'; b.primary.url = '/enrichers-team/' }
      if (b.secondary) { b.secondary.label = 'Speak to Our Team'; b.secondary.url = '/contact-us/#consultation' }
    },
    imageTextFeature: (b) => {
      b.body =
        'Enrichers Investment Group (EIG) is a Pakistan-based investment group managing strategic investment partnerships. Founded in 2011, EIG has evolved from a single brokerage into a diversified group of companies with interests across financial markets, real estate, management consultancy, business brokerage and agriculture.\n\nEIG, per se a private equity, follows the Musharakah model, partnering with companies and start-ups through shared investment.\n\nOur growing portfolio comprises:'
      b.highlights = [
        { label: 'Enrichers Private Limited' },
        { label: 'Enrichers Securities Private Limited' },
        { label: 'Enrichers Developers Private Limited' },
        { label: 'Enrichers Business Brokerage' },
        { label: 'Enri-Farms' },
        { label: 'AiBi Management Consultancy' },
      ]
    },
    benefitsGrid: (b) => {
      const items = b.items ?? []
      if (items[0]) {
        items[0].title = 'Integrity'
        items[0].body =
          'The fear of hypocrisy reflects integrity, rooted in personal commitment and honesty. It flows from leadership to every level of the organization, guiding our ethical and professional obligation to remain truthful inside and out. We mirror what we mean.'
      }
      if (items[1]) {
        items[1].title = 'Ownership'
        items[1].body =
          'Taking complete responsibility, nothing less and nothing more. We believe every employee is an individual contributor, and ownership builds loyalty and accountability. This sense of responsibility extends across the organization, ensuring every stakeholder treats the quality and timeliness of outcomes as their own.'
      }
      if (items[2]) {
        items[2].title = 'One Team'
        items[2].body =
          'One Team means setting aside personal agendas and individual interests in pursuit of collective success. We promote collaboration across departments, removing barriers and working towards a shared vision. Through trust, respect and shared accountability, every member contributes to moving the organization forward as one cohesive team.'
      }
    },
    readyWhenYouAre: (b) => {
      b.heading = 'Work with Enrichers.'
      b.body = 'Explore our trading services, investment offerings or career opportunities.'
      const btns = b.buttons ?? []
      if (btns[0]) { btns[0].label = 'Open An Account'; btns[0].url = '/open-account/' }
      if (btns[1]) { btns[1].label = 'Explore Careers'; btns[1].url = '/careers/' }
    },
  })

  // ---------- LATEST INSIGHT (Knowledge Hub landing) ----------
  await patchPage(payload, 'latest-insight', {
    serviceHero: (b) => {
      b.heading = 'Understand the markets. Explore what moves them.'
      b.body =
        "Explore expert market insights, research and analysis covering Pakistan's equity markets, commodities and global economic developments. Find perspectives that help you better understand market movements and emerging opportunities."
      if (b.primary) { b.primary.label = 'Speak to our Analysts'; b.primary.url = '/contact-us/#consultation' }
      if (b.secondary) { b.secondary.label = 'Explore Financial Glossary'; b.secondary.url = '/financial-glossary/' }
    },
    researchLibrary: (b) => {
      b.heading = 'Explore Our Latest Research'
      // PDF category rename: All, Global Markets & Economy, Pakistan Markets, Geopolitics, Commodities, Market Opportunities
      // Our schema only stores category on each note; renames applied when matching legacy labels.
      const map: Record<string, string> = {
        'Global macro': 'Global Markets & Economy',
        'Pakistan markets': 'Pakistan Markets',
        Geopolitics: 'Geopolitics',
        Commodities: 'Commodities',
        'Opportunity Map': 'Market Opportunities',
      }
      for (const n of b.notes ?? []) {
        if (n.category && map[n.category]) n.category = map[n.category]
      }
    },
    articleList: (b) => {
      b.heading = 'Publications'
    },
    readyWhenYouAre: (b) => {
      b.heading = "Let's Discuss Your Investment Goals"
      b.body =
        'Connect with our team to discuss your investment requirements and explore how our services can support your financial objectives.'
      const btns = b.buttons ?? []
      if (btns[0]) { btns[0].label = 'Get in Touch'; btns[0].url = '/contact-us/' }
      if (btns[1]) { btns[1].label = 'Book A Consultation'; btns[1].url = '/contact-us/#consultation' }
    },
  })

  // ---------- STRATEGIC PARTNERS ----------
  await patchPage(payload, 'strategicpartner', {
    serviceHero: (b) => {
      b.heading = 'Turn your Network into New Opportunities.'
      b.body =
        'Refer clients to Enrichers, help them explore our investment services and earn incentives for successful referrals.'
      if (b.primary) { b.primary.label = 'Become A Partner' }
      if (b.secondary) { b.secondary.label = 'View Programme Terms' }
    },
    imageTextFeature: (b) => {
      b.heading = 'Connect Your Network with Enrichers'
      b.body =
        "This programme is designed for professionals who want to connect their contacts with Enrichers' investment services. By referring potential clients, you help them access our brokerage services while building a business relationship with us.\n\nEarn incentives for eligible referrals through our structured partner programme:"
      b.highlights = [
        { label: 'Refer potential clients' },
        { label: 'Connect them with our services' },
        { label: 'Earn referral incentives' },
      ]
    },
  })

  // ---------- ENRICHERS TEAM (Leadership) ----------
  await patchPage(payload, 'enrichers-team', {
    serviceHero: (b) => {
      b.heading = 'The leadership behind Enrichers'
      b.body =
        "Meet the talented team of founders, executives and directors responsible for leading the group's businesses."
    },
    teamGrid: (b) => {
      b.body = "The individuals shaping the group's businesses, operations and strategic direction."
      // PDF: remove Hassan Mehmood and Nabeel Pasha from leadership list
      if (Array.isArray(b.leaders)) {
        b.leaders = b.leaders.filter((l: any) => {
          const n = (l?.name ?? '').toLowerCase()
          return !n.includes('hassan mehmood') && !n.includes('nabeel pasha') && !n.includes('hasssan') && !n.includes('mehmood')
        })
      }
      if (Array.isArray(b.members)) {
        b.members = b.members.filter((m: any) => {
          const n = (m?.name ?? '').toLowerCase()
          return !n.includes('hassan mehmood') && !n.includes('nabeel pasha') && !n.includes('hasssan') && !n.includes('mehmood')
        })
      }
    },
  })

  // ---------- CAREERS ----------
  await patchPage(payload, 'careers', {
    serviceHero: (b) => {
      b.heading = 'Build Your Career with Enrichers'
      b.body =
        'Explore full-time and internship opportunities across business development, brokerage, marketing, research and client services.'
      if (b.primary) b.primary.label = 'View Open Positions'
      if (b.secondary) b.secondary.label = 'Submit Your Application'
    },
    investmentPathCards: (b) => {
      b.heading = 'Current Openings'
      b.body =
        'Explore opportunities to join our team across various functions. Positions are available on a full-time or internship basis in Pakistan.'
    },
    clientServices: (b) => {
      b.heading = 'What We Look For'
      const items = b.items ?? []
      if (items[0]) {
        items[0].body =
          'The fear of hypocrisy reflects integrity, rooted in personal commitment and honesty. It flows from leadership to every level of the organization, guiding our ethical and professional obligation to remain truthful inside and out. We mirror what we mean.'
      }
      if (items[1]) {
        items[1].body =
          'Taking complete responsibility, nothing less and nothing more. We believe every employee is an individual contributor, and ownership builds loyalty and accountability. This sense of responsibility extends across the organization, ensuring every stakeholder treats the quality and timeliness of outcomes as their own.'
      }
      if (items[2]) {
        items[2].body =
          'One Team means setting aside personal agendas and individual interests in pursuit of collective success. We promote collaboration across departments, removing barriers and working towards a shared vision. Through trust, respect and shared accountability, every member contributes to moving the organization forward as one cohesive team.'
      }
    },
    consultationQualifier: (b) => {
      b.heading = 'Join Our Team'
    },
  })

  // ---------- VIDEOS ----------
  await patchPage(payload, 'video-gallery', {
    serviceHero: (b) => {
      if (b.primary) { b.primary.label = 'Speak to Our Team'; b.primary.url = '/contact-us/#consultation' }
      if (b.secondary) { b.secondary.label = 'Explore Our Research'; b.secondary.url = '/latest-insight/' }
    },
  })

  console.log('\nDone.')
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
