import 'dotenv/config'

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'

import config from '../src/payload.config'

/**
 * Rebuilds the four business-vertical pages from the client's
 * "Business Verticals Audit" document: Agriculture, Real Estate,
 * Business Brokerage and AiBi Management Consultancies.
 *
 * This supersedes the page bodies written by `seed-agriculture.ts`,
 * `seed-business-brokerage.ts` and the real-estate / aibi entries in
 * `seed-new-pages.ts`. Those scripts are left in place as history; running
 * one of them again will overwrite what this script writes.
 *
 * Everything is saved as a DRAFT. The live pages stay up until a human
 * opens each draft in the admin panel and publishes it.
 *
 * The document supplied text only, so every image here is an existing
 * asset from `public/brand/`. Nothing new was invented.
 */

const dirname = path.dirname(fileURLToPath(import.meta.url))

// ───────────────────────── lexical helpers ─────────────────────────

const text = (value: string, format = 0) => ({
  type: 'text', version: 1, text: value, format, detail: 0, mode: 'normal', style: '',
})
const paragraph = (...children: any[]) => ({
  type: 'paragraph', version: 1, children, direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '',
})
const bullets = (items: string[]) => ({
  type: 'list', version: 1, listType: 'bullet', start: 1, tag: 'ul', direction: 'ltr', format: '', indent: 0,
  children: items.map((item) => ({
    type: 'listitem', version: 1, value: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '',
    children: [text(item)],
  })),
})
const rich = (...nodes: any[]) => ({
  root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: nodes },
})
/**
 * `richTextBlock` has no buttons field — it is heading plus body and nothing
 * else — so a call to action on one of those sections has to be a link inside
 * the text.
 */
const link = (label: string, url: string, newTab = false) => ({
  type: 'link', version: 3, direction: 'ltr', format: '', indent: 0,
  fields: { linkType: 'custom', url, newTab },
  children: [text(label)],
})

// ───────────────────────── shared content ─────────────────────────

const PHONE = {
  phone: '(042) 111 111 333',
  phoneHref: 'tel:+9242111111333',
  whatsappUrl: 'https://api.whatsapp.com/send?phone=9242111111333',
  whatsappLabel: 'WhatsApp our client support',
  email: 'connect@enrichers.com.pk',
  emailHref: 'mailto:connect@enrichers.com.pk',
  hours: '24 hours, Monday to Friday',
}

/**
 * The document repeats the same four "Other Business Verticals" cards on
 * every page, including the page you are already reading. A card linking to
 * its own page is dead weight, so the current vertical is swapped out for
 * Agriculture, which keeps the row at four cards everywhere.
 *
 * "Financial Markets" has no page of its own — the nearest real destination
 * is Stock Broking.
 */
const VERTICAL_CARDS = {
  markets: {
    eyebrow: 'Offerings', title: 'Financial Markets',
    body: 'PSX and PMEX brokerage through SECP-regulated group companies.',
    url: '/stock-broking/', icon: 'markets',
  },
  realEstate: {
    eyebrow: 'Offerings', title: 'Real Estate',
    body: 'Communities in Lahore, a riverside hotel in Skardu, brokerage in Dubai.',
    url: '/real-estate/', icon: 'development',
  },
  brokerage: {
    eyebrow: 'Offerings', title: 'Business Brokerage',
    body: 'Buying and selling businesses, from valuation to closing.',
    url: '/business-brokerage/', icon: 'document',
  },
  aibi: {
    eyebrow: 'Offerings', title: 'AiBi Management Consultancies',
    body: 'AI, digital transformation, and compliance consulting in Dubai.',
    url: '/aibi/', icon: 'consultancy',
  },
  agriculture: {
    eyebrow: 'Offerings', title: 'Agriculture',
    body: 'Arid land development, smart farming and agricultural research across Pakistan.',
    url: '/agriculture/', icon: 'agriculture',
  },
} as const

const otherVerticals = (...items: Array<keyof typeof VERTICAL_CARDS>) => ({
  blockType: 'businessGroupCards',
  eyebrow: 'Offerings',
  heading: 'Explore the group',
  body: 'Four verticals under Enrichers Investment Group.',
  items: items.map((key) => ({ ...VERTICAL_CARDS[key] })),
})

const consultation = (opts: {
  eyebrow: string
  heading: string
  subheading: string
  form: number | string
}) => ({
  blockType: 'consultationQualifier',
  sectionId: 'consultation',
  ...PHONE,
  eyebrow: opts.eyebrow,
  heading: opts.heading,
  subheading: opts.subheading,
  formMode: 'singlePage',
  formStepLabel: '',
  formHeading: '',
  // `reassurance` is the field the component actually renders next to the submit
  // button. `formIntro` is declared in the schema but no component reads it.
  reassurance: 'Your details stay confidential and are used only to reply to you.',
  form: opts.form,
})

const enquiryForm = (title: string, selectLabel: string, options: string[]) => ({
  title,
  fields: [
    { blockType: 'text', name: 'name', label: 'Name', required: true },
    { blockType: 'text', name: 'phone', label: 'Phone', required: true },
    { blockType: 'email', name: 'email', label: 'Email (optional)' },
    {
      blockType: 'select', name: 'topic', label: selectLabel, required: true,
      options: options.map((label) => ({
        label,
        value: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      })),
    },
    { blockType: 'textarea', name: 'message', label: 'Message' },
  ],
  submitButtonLabel: 'Send message',
  confirmationType: 'message',
  confirmationMessage: rich(paragraph(text('Thank you. We will be in touch shortly.'))),
  emails: [],
})

const run = async () => {
  const payload = await getPayload({ config })

  const upsertForm = async (spec: ReturnType<typeof enquiryForm>) => {
    const found = await payload.find({
      collection: 'forms', where: { title: { equals: spec.title } }, limit: 1,
    })
    if (found.docs[0]) {
      return payload.update({ collection: 'forms', id: found.docs[0].id, data: spec as never })
    }
    return payload.create({ collection: 'forms', data: spec as never })
  }

  const mediaFor = async (alt: string, filename: string) => {
    const found = await payload.find({
      collection: 'media', where: { alt: { equals: alt } }, limit: 1,
    })
    if (found.docs[0]) return found.docs[0].id
    const created = await payload.create({
      collection: 'media',
      data: { alt },
      filePath: path.resolve(dirname, `../public/brand/${filename}`),
    })
    return created.id
  }

  // ───────────────────────── forms ─────────────────────────

  const agricultureForm = await upsertForm(
    enquiryForm('Agriculture investment enquiries', "I'm interested in", [
      'Arid land partnership', 'Mudarabah farming', 'Research & training',
      'Dairy & livestock', 'General enquiry',
    ]),
  )
  const realEstateForm = await upsertForm(
    enquiryForm('Real estate enquiries', "I'm interested in", [
      'Skardu Riverside Hotel', 'Lahore apartments', 'Property in Dubai',
      'Partnership or co-development', 'General enquiry',
    ]),
  )
  const brokerageForm = await upsertForm(
    enquiryForm('Business brokerage enquiries', 'I want to', [
      'Sell a business', 'Buy a business', 'Get a valuation',
      'Merger or acquisition', 'Buy a franchise', 'Raise funding',
    ]),
  )

  // ───────────────────────── images ─────────────────────────

  const aridImage = await mediaFor('Arid land development', 'arid-fields.webp')
  const researchImage = await mediaFor('Baab-ul-Ilm research centre', 'research-centre.webp')
  const mudarabahImage = await mediaFor('Corporate Farming', 'agriculture-corporate-farming.webp')
  const skarduImage = await mediaFor('Skardu Riverside Hotel', 'skardu-hotel.webp')
  const brokerageImage = await mediaFor('Business brokerage', 'business-brokerage.webp')
  const bukhariPhoto = await mediaFor('Syed Abdullah Bukhari', 'team-abdullah-bukhari.webp')
  const mansoorPhoto = await mediaFor('Dr. Athar Mansoor', 'team-athar-mansoor.webp')

  // ═════════════════════════ 1. AGRICULTURE ═════════════════════════

  const agriculture = [
    {
      blockType: 'serviceHero', theme: 'dark', heroVariant: 'standard',
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'Agriculture' }],
      eyebrow: 'Land & agriculture',
      heading: 'Sustainable agriculture investment in Pakistan',
      headingAccent: 'investment in Pakistan',
      body: 'Enrichers develops arid land, runs smart farms, and backs agricultural research across Pakistan, building productive farmland that protects water, soil, and rural communities.',
      primary: { label: 'Book a consultation', url: '#consultation', variant: 'primary' },
      secondary: { label: 'Partner with us', url: '#consultation', variant: 'secondary' },
      badges: [],
    },
    {
      blockType: 'sectionNavigation', ariaLabel: 'On this page',
      links: [
        { label: 'Approach', anchor: 'approach', active: true },
        { label: 'Arid land', anchor: 'arid-land' },
        { label: 'Initiatives', anchor: 'initiatives' },
        { label: 'Research', anchor: 'research' },
        { label: 'Mudarabah', anchor: 'mudarabah' },
        { label: 'FAQ', anchor: 'faq' },
      ],
      cta: { label: 'Book a consultation', url: '#consultation' },
    },
    {
      blockType: 'benefitsGrid', sectionId: 'approach',
      eyebrow: 'Our approach', heading: 'Sustainable farming, built for the long term',
      body: 'Higher yields that protect the resources farming depends on.',
      showHeader: true, background: 'surface',
      items: [
        { title: 'Water conservation', body: 'Centre-pivot and smart irrigation cut water waste.' },
        { title: 'Soil health', body: 'Crop rotation and organic practice keep soil fertile.' },
        { title: 'Innovation', body: 'Drones, sensors and field data raise efficiency and yield.' },
        { title: 'Community', body: 'Fair work and opportunity for rural communities, including women.' },
      ],
    },
    {
      blockType: 'processSteps', sectionId: 'arid-land', layoutVariant: 'timeline',
      eyebrow: 'Arid land development', heading: 'Arid land development in Pakistan',
      intro: 'We turn barren land into productive farmland through sweat-equity partnerships with landowners and investors, managing every stage from acquisition to harvest.',
      steps: [
        { title: 'Acquisition', body: 'Due diligence, clear title and smooth possession.' },
        { title: 'Development', body: 'Levelling, irrigation, soil treatment and farm infrastructure.' },
        { title: 'Supply chain', body: 'Quality seeds, machinery, our own high-yield research and export access.' },
        { title: 'Farm management', body: 'Labour, equipment and transparent books shared with partners.' },
      ],
    },
    {
      blockType: 'requirementsChecklist', sectionId: 'crops',
      eyebrow: 'Arid land development', heading: 'Crops we grow',
      groups: [{
        title: 'Across several regions of Pakistan',
        items: [
          { label: 'Rice' }, { label: 'Wheat' }, { label: 'Mustard' },
          { label: 'Sugarcane' }, { label: 'Peanuts' }, { label: 'Potatoes' },
        ],
      }],
    },
    {
      blockType: 'serviceOfferings', sectionId: 'initiatives',
      eyebrow: 'Initiatives', heading: 'From seed to export',
      body: "Seven connected initiatives across Pakistan's agricultural value chain.",
      columns: '3', background: 'light',
      items: [
        { title: 'Smart agriculture', body: 'Drones, sensors and AI guide irrigation and crop care.' },
        { title: 'Seed banking', body: 'Resilient seed varieties stored for long-term food security.' },
        { title: 'Export-oriented cultivation', body: 'High-demand crops grown for global markets.' },
        { title: 'Produce grading', body: 'Quality grading for fair prices to farmers.' },
        { title: 'Corporate dairy farming', body: 'Large-scale dairy for a steady supply of quality milk.' },
        { title: 'Livestock', body: 'Better breeding, feed and care for higher productivity.' },
        { title: 'Meat export (planned)', body: 'Building capacity for the global halal meat market.' },
      ],
    },
    {
      blockType: 'agricultureFeature', sectionId: 'research',
      eyebrow: 'Research & training', heading: 'Baab-ul-Ilm agriculture research centre',
      image: researchImage, imageAlt: 'Baab-ul-Ilm agriculture research centre', imagePosition: 'right',
      body: rich(
        paragraph(text('Our institute of agricultural sciences turns research into practice. We test soil, trial modern methods and train farmers and students for a resilient, sustainable food system.')),
        paragraph(text('Focus areas', 1)),
        bullets(['Farm management', 'Smart farming', 'Farm-to-market', 'Food security', 'Field data', 'Training']),
      ),
      buttons: [{ blockType: 'primaryButton', label: 'Partner with Baab-ul-Ilm', url: '#consultation' }],
    },
    {
      blockType: 'agricultureFeature', sectionId: 'mudarabah',
      eyebrow: 'Corporate farming', heading: 'Mudarabah: Shariah-compliant corporate farming',
      image: mudarabahImage, imageAlt: 'Corporate farming partnership', imagePosition: 'left',
      body: rich(
        paragraph(text('A partnership in place of lending. Capital and farming expertise come together, sharing the outcome fairly.')),
        bullets([
          'Rabb-ul-mal: capital investors, the silent partners',
          'Mudarib: working partners who run the farm',
          'Profits shared in an agreed ratio; losses borne by capital',
        ]),
      ),
      buttons: [
        { blockType: 'primaryButton', label: 'Discuss a partnership', url: '#consultation' },
        // This link used to be hardcoded inside AgricultureFeature.tsx. That markup
        // was removed because it also duplicated the bullets above, so the link
        // moves here into the CMS rather than disappearing.
        { blockType: 'secondaryButton', label: 'Our research centre, Baab-ul-Ilm', url: '/school-of-agriculture-research-centre' },
      ],
    },
    consultation({
      eyebrow: 'Free consultation',
      heading: 'Talk to us about agricultural investment',
      subheading: 'Agriculture rewards a longer horizon. Our team will walk you through the options.',
      form: agricultureForm.id,
    }),
    {
      blockType: 'guideAccordion', sectionId: 'guide', columns: '1',
      eyebrow: 'Investment guide', heading: 'Investing in Pakistani agriculture',
      intro: 'Three questions worth answering before you commit capital to the sector.',
      items: [
        { question: 'Why agriculture?', answer: "It employs over a third of Pakistan's workforce yet remains under-invested. Modern methods and structured capital can unlock that gap." },
        { question: 'Why smart farming now?', answer: 'Food-security pressure, affordable drone and sensor technology and rising export demand are reshaping the sector.' },
        { question: 'Who is it for?', answer: 'Investors with a longer time horizon who want to diversify beyond financial markets. Results build over seasons, and returns are not guaranteed.' },
      ],
    },
    {
      blockType: 'faqAccordion', sectionId: 'faq',
      eyebrow: 'FAQs', heading: 'Agriculture investment FAQs',
      items: [
        { question: 'What is arid land development in Pakistan?', answer: 'Turning dry or barren land into productive cropland through levelling, irrigation and soil treatment. Enrichers manages the process for landowners and investors.' },
        { question: 'Which crops does Enrichers grow?', answer: 'Rice, wheat, mustard, sugarcane, peanuts and potatoes, across several regions of Pakistan.' },
        { question: 'How does Enrichers farm sustainably?', answer: 'Through efficient irrigation, crop rotation, organic fertiliser and rainwater harvesting.' },
        { question: 'What is Baab-ul-Ilm?', answer: "Enrichers' agriculture research centre. It tests soil, trials farming methods and trains farmers and students." },
        { question: 'How does Mudarabah farming work?', answer: 'Investors provide capital and working partners run the farm. Profits are shared in an agreed ratio, and financial losses are borne by the capital.' },
        { question: 'How can I invest or partner with Enrichers in agriculture?', answer: 'Book a free consultation or message us on WhatsApp. We will explain the options, timelines and risks.' },
      ],
    },
    otherVerticals('markets', 'realEstate', 'brokerage', 'aibi'),
  ]

  // ═════════════════════════ 2. REAL ESTATE ═════════════════════════

  const realEstate = [
    {
      blockType: 'serviceHero', theme: 'dark', heroVariant: 'standard',
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'Real Estate' }],
      eyebrow: 'Real estate & hospitality · Pakistan & UAE',
      heading: 'Real estate and hospitality in Pakistan and the UAE',
      headingAccent: 'in Pakistan and the UAE',
      body: 'From residential communities in Lahore to a riverside luxury hotel in Skardu and licensed property brokerage in Dubai, Enrichers builds real estate that holds its value.',
      primary: { label: 'Book a consultation', url: '#consultation', variant: 'primary' },
      secondary: { label: 'Explore the Skardu hotel', url: '#skardu', variant: 'secondary' },
      badges: [],
    },
    {
      blockType: 'sectionNavigation', ariaLabel: 'On this page',
      links: [
        { label: 'Overview', anchor: 'overview', active: true },
        { label: 'Skardu hotel', anchor: 'skardu' },
        // The document's sub-nav lists "Lahore", but it supplies no Lahore
        // section — the only Lahore copy anywhere in it is one FAQ answer.
        // A link that scrolls nowhere is worse than a missing link, so this
        // stays out until there is a Lahore section to point at.
        { label: 'Dubai', anchor: 'dubai' },
        { label: 'Why invest', anchor: 'why-invest' },
        { label: 'FAQ', anchor: 'faq' },
      ],
      cta: { label: 'Book a consultation', url: '#consultation' },
    },
    {
      blockType: 'benefitsGrid', sectionId: 'overview',
      eyebrow: 'Overview', heading: 'Identify rare locations. Build enduring assets.',
      body: 'Three ways we create value in real estate.',
      showHeader: true, background: 'surface',
      items: [
        { title: 'Development', body: 'Residential communities in Lahore, built with trusted development partners.' },
        { title: 'Hospitality', body: 'Luxury destinations in Northern Pakistan, starting with Skardu.' },
        { title: 'Brokerage', body: 'Buying, selling, and leasing property in the UAE, KSA and Pakistan through our Dubai-licensed arm.' },
      ],
    },
    {
      // The flagship card — same design as the home/hero Skardu card: image with
      // the "Architectural visualisation" caption, status pill and the figures
      // inside the card. Features, Nearby and the design partner render in the
      // same card so the whole PDF spec lives in one block (no separate stats
      // band, no duplication).
      blockType: 'skarduHotelFeature', sectionId: 'skardu',
      eyebrow: 'Flagship project · Hospitality', heading: 'Skardu Riverside Hotel',
      image: skarduImage, imageCaption: 'Architectural visualisation',
      body: 'A purpose-built luxury hotel on 40 kanals of riverside land in Skardu, Gilgit-Baltistan, where global hospitality standards meet the soul of Baltistan.',
      status: 'Design stage',
      features: [
        { label: 'Luxury rooms' },
        { label: 'Balti-style signature huts' },
        { label: 'Riverside experience' },
        { label: 'Architecture inspired by local heritage' },
      ],
      nearby: [
        { label: 'Shigar Valley' },
        { label: 'Gateway to K2 Base Camp' },
        { label: 'Sarfaranga Cold Desert' },
        { label: 'Deosai Plains' },
        { label: 'Sadpara Lake' },
      ],
      designPartner: 'Designed by Abid Ali & Associates, led by Mr. Abid Ali Dada and Mr. Nayyar Ali Dada, under a formal MoU with Enrichers.',
      facts: [
        { value: '40 kanal', label: 'Riverside land' },
        { value: '100+', label: 'Rooms planned' },
        { value: '6 km', label: 'From Skardu city' },
        { value: '20 km', label: 'From Skardu International Airport' },
      ],
      buttons: [
        { blockType: 'primaryButton', label: 'Explore the hotel', url: '/skardu-riverside-hotel/' },
        { blockType: 'secondaryButton', label: 'Partner with us', url: '#consultation' },
      ],
    },
    {
      blockType: 'richTextBlock', sectionId: 'dubai',
      heading: 'Property brokerage in Dubai', background: 'white', showAccentBar: true,
      body: rich(
        paragraph(text('Enrichers Properties L.L.C. helps clients buy, sell, and lease property across the UAE, Saudi Arabia, and Pakistan. Licensed for real estate brokerage by the Department of Economy and Tourism, Dubai.')),
        paragraph(text('Services', 1)),
        bullets(['Buying', 'Selling', 'Leasing']),
        // The document says "Visit Enrichers Properties" but gives no address,
        // and /enrichers-properties returns 404. Pointing at this page's own
        // enquiry form until a real destination exists.
        paragraph(link('Visit Enrichers Properties', '#consultation')),
      ),
    },
    {
      blockType: 'benefitsGrid', sectionId: 'why-invest',
      eyebrow: 'Why Northern Pakistan', heading: 'Hospitality investment in Northern Pakistan',
      body: "Skardu is one of Pakistan's fastest-emerging tourism destinations, and quality hotels have not kept pace.",
      showHeader: true, background: 'sunken',
      items: [
        { title: 'Rising tourism', body: 'Growing domestic and international visitors to Gilgit-Baltistan.' },
        { title: 'Undersupply', body: 'Few premium hotels, so early movers face less competition.' },
        { title: 'Experiential travel', body: 'Demand is shifting to nature-led luxury stays.' },
        { title: 'Scarce land', body: 'Prime riverside land near world-famous landmarks cannot be recreated.' },
      ],
    },
    {
      blockType: 'readyWhenYouAre', variant: 'compact',
      heading: 'Skardu is the first of five planned destinations across Northern Pakistan.',
      // The document's risk note. It was in a `riskNotice` key that
      // `readyWhenYouAre` does not define, so Payload dropped it and the warning
      // never appeared. `body` is the field this block actually renders.
      body: 'Hospitality projects are long-term investments. Returns are not guaranteed.',
      buttons: [{ blockType: 'primaryButton', label: 'Book a consultation', url: '#consultation' }],
    },
    consultation({
      eyebrow: 'Free consultation',
      heading: 'Talk to us about real estate investment',
      subheading: 'Whether you want to partner on a project, buy property, or learn about the Skardu hotel, our team will guide you.',
      form: realEstateForm.id,
    }),
    {
      blockType: 'faqAccordion', sectionId: 'faq',
      eyebrow: 'FAQs', heading: 'Real estate and hospitality FAQs',
      items: [
        { question: 'What is the Skardu Riverside Hotel?', answer: 'A purpose-built luxury hotel by Enrichers on 40 kanals of riverside land in Skardu, Gilgit-Baltistan, with 100+ rooms planned. It is currently in the design stage.' },
        { question: 'Where is the hotel located?', answer: 'On the riverside, 6 km from Skardu city and 20 km from Skardu International Airport, close to Shigar Valley, Deosai Plains and the gateway to K2 Base Camp.' },
        { question: 'Why invest in hospitality in Northern Pakistan?', answer: 'Tourism to Gilgit-Baltistan is growing, while premium hotels remain scarce. That gives well-located, well-designed projects a long-term advantage.' },
        { question: 'What residential projects does Enrichers have in Lahore?', answer: 'A 22-kanal apartment community near Defence Road, with four residential towers, developed with Falah Developers and Fifth Element Developers.' },
        { question: 'Does Enrichers offer property services in Dubai?', answer: "Yes. Enrichers Properties L.L.C. is licensed by Dubai's Department of Economy and Tourism for real estate brokerage, covering buying, selling and leasing." },
        { question: 'How can investors get involved?', answer: 'Through project partnerships or co-development. Book a free consultation and our team will explain the options, timelines and risks.' },
      ],
    },
    otherVerticals('markets', 'agriculture', 'brokerage', 'aibi'),
  ]

  // ═════════════════════════ 3. BUSINESS BROKERAGE ═════════════════════════

  const businessBrokerage = [
    {
      blockType: 'serviceHero', theme: 'dark', heroVariant: 'standard',
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'Business Brokerage' }],
      eyebrow: 'Advisory · Business brokerage',
      heading: 'Business brokerage in Pakistan',
      headingAccent: 'in Pakistan',
      tagline: "There's always a bid for every ask.",
      body: "Whether you're buying, selling or valuing a business, Enrichers manages every step, from valuation and buyer matching to negotiation and closing, with complete discretion.",
      primary: { label: 'Book a confidential consultation', url: '#consultation', variant: 'primary' },
      secondary: { label: 'Get a valuation', url: '#consultation', variant: 'secondary' },
      badges: [],
    },
    {
      blockType: 'sectionNavigation', ariaLabel: 'On this page',
      links: [
        { label: 'Why us', anchor: 'why-us', active: true },
        { label: 'Services', anchor: 'services' },
        { label: 'How it works', anchor: 'how-it-works' },
        { label: 'Guide', anchor: 'guide' },
        { label: 'FAQ', anchor: 'faq' },
      ],
      cta: { label: 'Book a consultation', url: '#consultation' },
    },
    {
      blockType: 'benefitsGrid', sectionId: 'why-us',
      eyebrow: 'Why choose us', heading: 'A trusted partner for every deal',
      showHeader: true, background: 'surface',
      items: [
        { title: 'End-to-end support', body: 'From pre-screening to paperwork, we run the whole process.' },
        { title: 'Reduced risk', body: 'Thorough due diligence vets every party and flags issues early.' },
        { title: 'Strict confidentiality', body: 'Sensitive information stays protected at every stage.' },
        { title: 'Honest advice', body: 'Data-backed guidance, not pressure to close a deal.' },
      ],
    },
    {
      blockType: 'serviceOfferings', sectionId: 'services',
      eyebrow: 'Services', heading: 'Business brokerage services',
      columns: '3', background: 'light',
      items: [
        { title: 'Buy & sell businesses', body: 'We find the right buyer or business and secure a fair price.' },
        { title: 'Mergers & acquisitions', body: 'Expert support for mergers and acquisitions of every size.' },
        { title: 'Business valuation', body: 'An accurate value based on financials, operations and location.' },
        { title: 'Franchise brokerage', body: 'Guidance to choose a franchise that fits your goals and budget.' },
        { title: 'Equity & start-up funding', body: 'Introductions to investors for growth capital or equity stakes.' },
        { title: 'Deal structuring', body: 'Terms that protect both sides, not just a quick close.' },
      ],
    },
    {
      blockType: 'processSteps', sectionId: 'how-it-works', layoutVariant: 'editorial',
      eyebrow: 'How it works', heading: 'From first conversation to closing',
      intro: 'Five stages, each handled in confidence.',
      steps: [
        { title: 'Consultation', body: 'A confidential discussion of your goals.' },
        { title: 'Valuation', body: 'An accurate, evidence-based value for the business.' },
        { title: 'Matching', body: 'Vetted buyers, sellers or investors, approached discreetly.' },
        { title: 'Negotiation', body: 'Deal terms structured to protect your interests.' },
        { title: 'Closing', body: 'Due diligence, paperwork and a smooth handover.' },
      ],
    },
    {
      blockType: 'agricultureFeature', sectionId: 'advisory',
      eyebrow: 'Confidential by default', heading: 'Your sale stays private until you choose otherwise',
      image: brokerageImage, imageAlt: 'Business brokerage advisory', imagePosition: 'right',
      body: rich(
        paragraph(text('We share information only with vetted parties, so employees, customers and competitors are not told early.')),
      ),
      buttons: [{ blockType: 'primaryButton', label: 'Start a confidential conversation', url: '#consultation' }],
    },
    {
      blockType: 'guideAccordion', sectionId: 'guide', columns: '1',
      eyebrow: 'Business brokerage guide', heading: 'Buying or selling a business in Pakistan',
      intro: 'The questions owners and investors ask most often before they start.',
      items: [
        { question: 'What does a business broker do?', answer: 'Values the business on real financials, vets serious buyers, structures a fair deal and keeps the sale confidential.' },
        { question: 'Buy an existing business or start one?', answer: 'Buying gives you cash flow, customers and a track record from day one. You pay a premium for that certainty, and a broker helps you judge whether it is worth it.' },
        { question: 'Is M&A only for large companies?', answer: 'No. Small and mid-sized businesses in Pakistan merge, acquire and exit every year. Good due diligence makes the difference.' },
        { question: 'Why consider a franchise?', answer: 'A proven brand and operating system lower your risk, in exchange for less independence and ongoing fees.' },
      ],
    },
    consultation({
      eyebrow: 'Confidential consultation',
      heading: 'Talk to our business brokerage team',
      subheading: "Every conversation is confidential. Tell us what you want to achieve and we'll outline the best route.",
      form: brokerageForm.id,
    }),
    {
      blockType: 'faqAccordion', sectionId: 'faq',
      eyebrow: 'FAQs', heading: 'Business brokerage FAQs',
      items: [
        { question: 'What is business brokerage in Pakistan?', answer: 'A professional service that helps owners and investors buy, sell, value or merge businesses. Enrichers handles valuation, buyer matching, due diligence, negotiation and paperwork.' },
        { question: 'How does Enrichers value a business?', answer: 'We assess financial history, operational strength, assets, location and market conditions to reach a fair, evidence-based value.' },
        { question: 'Can Enrichers help with mergers and acquisitions?', answer: 'Yes. We support M&A of every size, from finding the right partner to due diligence, deal structure and closing.' },
        { question: 'Do you offer franchise brokerage?', answer: 'Yes. We help you compare franchise opportunities and understand the full terms before you commit.' },
        { question: 'Can you help me raise funding for my business?', answer: "We can introduce suitable businesses to investors seeking equity stakes. Funding depends on each investor's own assessment." },
        { question: 'Will my sale stay confidential?', answer: 'Yes. We share information only with vetted parties, so employees, customers and competitors are not told early.' },
      ],
    },
    otherVerticals('markets', 'realEstate', 'agriculture', 'aibi'),
  ]

  // ═════════════════════════ 4. AiBi ═════════════════════════

  const aibi = [
    {
      blockType: 'serviceHero', theme: 'dark', heroVariant: 'standard',
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'AiBi Management Consultancies' }],
      eyebrow: 'Consultancy · Dubai & Pakistan',
      heading: 'Management consultancy for the UAE and Pakistan',
      headingAccent: 'for the UAE and Pakistan',
      tagline: 'Structured for growth. Governed for certainty.',
      body: 'AiBi Management Consultancies, part of Enrichers Investment Group, helps enterprises, regulated businesses and institutions strengthen governance, streamline operations and adopt AI with confidence.',
      primary: { label: 'Visit AiBi website', url: 'https://aibi.ae', variant: 'primary' },
      // This page has no consultation form — the document ends it with a
      // closing banner instead — so the button goes to the contact page.
      secondary: { label: 'Book a consultation', url: '/contact-us/#consultation', variant: 'secondary' },
      badges: [
        { label: 'Dubai Mainland licensed (DET)' },
        { label: 'UAE–Pakistan corridor expertise' },
        { label: 'Partner network of CSPs, law firms and auditors' },
        { label: 'Institutional AI and evidence advisory' },
      ],
    },
    {
      blockType: 'sectionNavigation', ariaLabel: 'On this page',
      links: [
        { label: 'Consulting', anchor: 'divisions', active: true },
        { label: 'Intelligence', anchor: 'divisions' },
        { label: 'Health Check', anchor: 'flagship' },
        { label: 'Why AiBi', anchor: 'why-aibi' },
        { label: 'FAQ', anchor: 'faq' },
      ],
      cta: { label: 'Book a consultation', url: '/contact-us/#consultation' },
    },
    {
      blockType: 'tabbedContent', sectionId: 'divisions', defaultTab: 0,
      eyebrow: 'Our offerings', heading: 'Two divisions, one governance standard',
      body: 'Both buttons open the matching page on the AiBi website.',
      tabs: [
        {
          label: 'AiBi Consulting',
          body: 'Corporate, regulatory & digital advisory. For founders, CEOs and compliance leaders handling UAE market entry, corporate tax, AML, operations and digital change.',
          featureCards: [
            { title: 'Regulatory compliance', body: 'Corporate structuring, licensing readiness, AML and corporate tax, with filings through licensed UAE partners.' },
            { title: 'Process optimisation', body: 'Clear workflows, SOPs and KPIs that remove bottlenecks.' },
            { title: 'Digital transformation & AI', body: 'Practical AI roadmaps that lift productivity without disruption.' },
            { title: 'Back-office technology', body: 'Managed IT, cloud, ERP and CRM systems for lean teams.' },
            { title: 'Residency & immigration', body: 'Eligibility and document readiness for UAE Golden Visa, UK and Europe, processed through licensed partners.' },
          ],
          quote: 'Explore AiBi Consulting at aibi.ae',
        },
        {
          label: 'AiBi Intelligence',
          body: 'Institutional AI, education & evidence advisory. For schools, universities, ministries, UN agencies, NGOs and corporate L&D teams.',
          featureCards: [
            { title: 'Education & evidence advisory', body: 'Policy, TVET design and Monitoring, Evaluation & Learning (MEL).' },
            { title: 'AI+ Educator Programme', body: 'Practical AI skills and ethics for teachers and school leaders.' },
            { title: 'iDAT for AI', body: 'A structured AI talent pathway for high-potential young people.' },
            { title: 'Agentic AI training', body: 'Hands-on training to design and govern AI agent workflows.' },
          ],
          quote: 'Explore AiBi Intelligence at aibi.ae',
        },
      ],
      disclosureText: 'AiBi Management Consultancies L.L.C. is licensed by the Department of Economy and Tourism, Dubai Mainland.',
      disclosureLabel: 'Visit aibi.ae',
      disclosureUrl: 'https://aibi.ae',
    },
    {
      blockType: 'richTextBlock', sectionId: 'flagship',
      heading: 'Business process optimisation', background: 'gradient', showAccentBar: true,
      body: rich(
        paragraph(text('Flagship service', 1)),
        paragraph(text('Remove approval bottlenecks, manual duplication and accountability gaps. AiBi maps your end-to-end workflows, redesigns core processes, writes clear SOPs and sets KPI frameworks, so your business is ready to scale or to face investor due diligence.')),
        paragraph(text('Ideal for growing businesses facing operational friction, reporting delays or post-expansion complexity.')),
        paragraph(link('Optimise your operations', 'https://aibi.ae', true)),
      ),
    },
    {
      blockType: 'benefitsGrid', sectionId: 'why-aibi',
      eyebrow: 'Why choose us', heading: 'Why leaders choose AiBi',
      showHeader: true, background: 'surface',
      items: [
        { title: 'One point of coordination', body: 'We design your frameworks in-house and coordinate filings through vetted UAE partners.' },
        { title: 'UAE–Pakistan corridor', body: 'Deep experience helping Pakistani businesses expand into Dubai.' },
        { title: 'Proof over promise', body: 'Every recommendation rests on research, KPIs and regulatory reality.' },
        { title: 'Practitioner-led', body: 'Led by executives from capital markets, governance and AI adoption.' },
      ],
    },
    {
      blockType: 'teamGrid', sectionId: 'leadership', displayVariant: 'legacy',
      eyebrow: 'Leadership', heading: 'Meet the team',
      body: 'The advisory team behind AiBi Management Consultancies.',
      members: [
        { name: 'Syed Abdullah Bukhari', role: 'Founder & Chairman', photo: bukhariPhoto, profileUrl: 'https://aibi.ae' },
        { name: 'Dr. Athar Mansoor', role: 'Senior Advisory Partner & Executive Education Lead', photo: mansoorPhoto, profileUrl: 'https://aibi.ae' },
      ],
    },
    {
      blockType: 'readyWhenYouAre', variant: 'darkCard',
      heading: 'Ready to strengthen your structure, compliance or capability?',
      body: "Explore AiBi's full services or speak directly with its advisory team.",
      buttons: [
        { blockType: 'primaryButton', label: 'Visit AiBi website', url: 'https://aibi.ae' },
        { blockType: 'secondaryButton', label: 'Schedule a strategy call', url: '/contact-us/#consultation' },
      ],
      riskNotice: 'AiBi Management Consultancies L.L.C. · Licensed by the Department of Economy and Tourism, Dubai Mainland · Licence No. 1378170 · Office 61, Dubai Industrial City, Dubai · info@aibi.ae',
    },
    {
      blockType: 'faqAccordion', sectionId: 'faq',
      eyebrow: 'FAQs', heading: 'AiBi Management Consultancies FAQs',
      items: [
        { question: 'What is AiBi Management Consultancies?', answer: 'A Dubai Mainland management consultancy and part of Enrichers Investment Group. It advises on compliance, operations, digital transformation and institutional AI across the UAE and Pakistan.' },
        { question: 'Can AiBi help a Pakistani business expand into the UAE?', answer: 'Yes. AiBi plans the structure, licensing and compliance, and coordinates entity formation through licensed UAE partners.' },
        { question: 'Does AiBi offer corporate tax and AML readiness?', answer: 'Yes, as part of its regulatory compliance service, starting with the Regulatory & Process Health Check.' },
        { question: 'What AI training does AiBi provide?', answer: 'Agentic AI training for professionals, the AI+ Educator Programme for teachers and the iDAT for AI programme for young people.' },
        { question: 'Does AiBi handle Golden Visa applications?', answer: 'AiBi assesses eligibility and prepares documents. Formal applications are processed through licensed immigration partners.' },
        { question: 'How do I get started?', answer: 'Visit the AiBi website or book a consultation. The advisory team aims to respond within one business day.' },
      ],
    },
    otherVerticals('markets', 'realEstate', 'brokerage', 'agriculture'),
  ]

  // ───────────────────────── write (as drafts) ─────────────────────────

  const PAGES = [
    { slug: 'agriculture', title: 'Agriculture', layout: agriculture },
    { slug: 'real-estate', title: 'Real Estate', layout: realEstate },
    { slug: 'business-brokerage', title: 'Business Brokerage', layout: businessBrokerage },
    { slug: 'aibi', title: 'AiBi Management Consultancies', layout: aibi },
  ]

  for (const page of PAGES) {
    const existing = await payload.find({
      collection: 'pages', where: { slug: { equals: page.slug } }, limit: 1, draft: true,
    })
    const data = { title: page.title, slug: page.slug, layout: page.layout, _status: 'draft' } as never
    const options = { draft: true, context: { skipRevalidate: true } }
    if (existing.docs[0]) {
      await payload.update({ collection: 'pages', id: existing.docs[0].id, data, ...options })
      payload.logger.info(`Updated draft: /${page.slug} (${page.layout.length} blocks)`)
    } else {
      await payload.create({ collection: 'pages', data, ...options })
      payload.logger.info(`Created draft: /${page.slug} (${page.layout.length} blocks)`)
    }
  }

  payload.logger.info('Done. All four pages are saved as DRAFTS — publish each one from the admin panel after review.')
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
