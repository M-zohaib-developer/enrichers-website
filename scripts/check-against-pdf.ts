import 'dotenv/config'

/**
 * Compares the four rendered business-vertical pages against the copy in the
 * client's "Business Verticals Audit" document.
 *
 * The other two scripts answer different questions. `verify-business-verticals`
 * asks "did the data reach the database"; `render-business-verticals` asks "does
 * the database reach the screen". Neither asks "is it what the client wrote" —
 * a page can pass both while saying something the document never said. Every
 * string below is transcribed from the document.
 *
 * Comparison ignores case (eyebrows are uppercased in CSS, not in content) and
 * normalises curly quotes and dashes, which differ between the document and the
 * rendered HTML without being a content difference.
 */

const ORIGIN = process.env.RENDER_ORIGIN || 'http://localhost:3004'

type Page = { slug: string; sections: Record<string, string[]> }

const PAGES: Page[] = [
  {
    slug: 'agriculture',
    sections: {
      Hero: [
        'Land & agriculture',
        'Sustainable agriculture',
        'investment in Pakistan',
        'Enrichers develops arid land, runs smart farms, and backs agricultural research across Pakistan, building productive farmland that protects water, soil, and rural communities.',
        'Book a consultation',
        'Partner with us',
      ],
      'Sub-nav': ['Approach', 'Arid land', 'Initiatives', 'Research', 'Mudarabah', 'FAQ'],
      'Our approach': [
        'Our approach',
        'Sustainable farming, built for the long term',
        'Higher yields that protect the resources farming depends on.',
        'Water conservation',
        'Centre-pivot and smart irrigation cut water waste.',
        'Soil health',
        'Crop rotation and organic practice keep soil fertile.',
        'Innovation',
        'Drones, sensors and field data raise efficiency and yield.',
        'Community',
        'Fair work and opportunity for rural communities, including women.',
      ],
      'Arid land development': [
        'Arid land development',
        'Arid land development in Pakistan',
        'We turn barren land into productive farmland through sweat-equity partnerships with landowners and investors, managing every stage from acquisition to harvest.',
        'Acquisition',
        'Due diligence, clear title and smooth possession.',
        'Development',
        'Levelling, irrigation, soil treatment and farm infrastructure.',
        'Supply chain',
        'Quality seeds, machinery, our own high-yield research and export access.',
        'Farm management',
        'Labour, equipment and transparent books shared with partners.',
        'Rice',
        'Wheat',
        'Mustard',
        'Sugarcane',
        'Peanuts',
        'Potatoes',
      ],
      Initiatives: [
        'Initiatives',
        'From seed to export',
        "Seven connected initiatives across Pakistan's agricultural value chain.",
        'Smart agriculture',
        'Drones, sensors and AI guide irrigation and crop care.',
        'Seed banking',
        'Resilient seed varieties stored for long-term food security.',
        'Export-oriented cultivation',
        'High-demand crops grown for global markets.',
        'Produce grading',
        'Quality grading for fair prices to farmers.',
        'Corporate dairy farming',
        'Large-scale dairy for a steady supply of quality milk.',
        'Livestock',
        'Better breeding, feed and care for higher productivity.',
        'Meat export (planned)',
        'Building capacity for the global halal meat market.',
      ],
      'Baab-ul-Ilm research centre': [
        'Research & training',
        'Baab-ul-Ilm agriculture research centre',
        'Our institute of agricultural sciences turns research into practice. We test soil, trial modern methods and train farmers and students for a resilient, sustainable food system.',
        'Farm management',
        'Smart farming',
        'Farm-to-market',
        'Food security',
        'Field data',
        'Training',
        'Partner with Baab-ul-Ilm',
      ],
      Mudarabah: [
        'Corporate farming',
        'Mudarabah: Shariah-compliant corporate farming',
        'A partnership in place of lending. Capital and farming expertise come together, sharing the outcome fairly.',
        'Rabb-ul-mal',
        'capital investors, the silent partners',
        'Mudarib',
        'working partners who run the farm',
        'shared in an agreed ratio; losses borne by capital',
        'Discuss a partnership',
      ],
      'Consultation form': [
        'Free consultation',
        'Talk to us about agricultural investment',
        'Agriculture rewards a longer horizon. Our team will walk you through the options.',
        '(042) 111 111 333',
        'WhatsApp our client support',
        'connect@enrichers.com.pk',
        '24 hours, Monday to Friday',
        'Arid land partnership',
        'Mudarabah farming',
        'Research & training',
        'Dairy & livestock',
        'General enquiry',
        'Send message',
        'Your details stay confidential and are used only to reply to you.',
      ],
      'Investment guide': [
        'Investment guide',
        'Investing in Pakistani agriculture',
        "It employs over a third of Pakistan's workforce yet remains under-invested. Modern methods and structured capital can unlock that gap.",
        'Food-security pressure, affordable drone and sensor technology and rising export demand are reshaping the sector.',
        'Investors with a longer time horizon who want to diversify beyond financial markets. Results build over seasons, and returns are not guaranteed.',
      ],
      FAQs: [
        'Agriculture investment FAQs',
        'What is arid land development in Pakistan?',
        'Turning dry or barren land into productive cropland through levelling, irrigation and soil treatment. Enrichers manages the process for landowners and investors.',
        'Which crops does Enrichers grow?',
        'Rice, wheat, mustard, sugarcane, peanuts and potatoes, across several regions of Pakistan.',
        'How does Enrichers farm sustainably?',
        'Through efficient irrigation, crop rotation, organic fertiliser and rainwater harvesting.',
        'What is Baab-ul-Ilm?',
        "Enrichers' agriculture research centre. It tests soil, trials farming methods and trains farmers and students.",
        'How does Mudarabah farming work?',
        'Investors provide capital and working partners run the farm. Profits are shared in an agreed ratio, and financial losses are borne by the capital.',
        'How can I invest or partner with Enrichers in agriculture?',
        'Book a free consultation or message us on WhatsApp. We will explain the options, timelines and risks.',
      ],
      'Other Business Verticals': [
        'Offerings',
        'Explore the group',
        'Financial Markets',
        'PSX and PMEX brokerage through SECP-regulated group companies.',
        'Real Estate',
        'Communities in Lahore, a riverside hotel in Skardu, brokerage in Dubai.',
        'Business Brokerage',
        'Buying and selling businesses, from valuation to closing.',
        'AiBi Management Consultancies',
        'AI, digital transformation, and compliance consulting in Dubai.',
      ],
    },
  },
  {
    slug: 'real-estate',
    sections: {
      Hero: [
        'Real estate & hospitality',
        'Pakistan & UAE',
        'Real estate and hospitality',
        'in Pakistan and the UAE',
        'From residential communities in Lahore to a riverside luxury hotel in Skardu and licensed property brokerage in Dubai, Enrichers builds real estate that holds its value.',
        'Book a consultation',
        'Explore the Skardu hotel',
      ],
      'Sub-nav': ['Overview', 'Skardu hotel', 'Dubai', 'Why invest', 'FAQ'],
      'What we do': [
        'Overview',
        'Identify rare locations. Build enduring assets.',
        'Three ways we create value in real estate.',
        'Development',
        'Residential communities in Lahore, built with trusted development partners.',
        'Hospitality',
        'Luxury destinations in Northern Pakistan, starting with Skardu.',
        'Brokerage',
        'Buying, selling, and leasing property in the UAE, KSA and Pakistan through our Dubai-licensed arm.',
      ],
      'Skardu Riverside Hotel': [
        'Flagship project',
        'Hospitality',
        'Skardu Riverside Hotel',
        'A purpose-built luxury hotel on 40 kanals of riverside land in Skardu, Gilgit-Baltistan, where global hospitality standards meet the soul of Baltistan.',
        '40 kanal',
        'Riverside land',
        '100+',
        'Rooms planned',
        '6 km',
        'From Skardu city',
        '20 km',
        'From Skardu International Airport',
        'Design stage',
        'Luxury rooms',
        'Balti-style signature huts',
        'Riverside experience',
        'Architecture inspired by local heritage',
        'Shigar Valley',
        'Gateway to K2 Base Camp',
        'Sarfaranga Cold Desert',
        'Deosai Plains',
        'Sadpara Lake',
        'Designed by Abid Ali & Associates, led by Mr. Abid Ali Dada and Mr. Nayyar Ali Dada, under a formal MoU with Enrichers.',
        'Explore the hotel',
        'Partner with us',
      ],
      'Dubai: Enrichers Properties': [
        'Property brokerage',
        'Dubai',
        'Property brokerage in Dubai',
        'Enrichers Properties L.L.C. helps clients buy, sell, and lease property across the UAE, Saudi Arabia, and Pakistan. Licensed for real estate brokerage by the Department of Economy and Tourism, Dubai.',
        'Buying',
        'Selling',
        'Leasing',
        'Visit Enrichers Properties',
      ],
      'Why invest': [
        'Why Northern Pakistan',
        'Hospitality investment in Northern Pakistan',
        "Skardu is one of Pakistan's fastest-emerging tourism destinations, and quality hotels have not kept pace.",
        'Rising tourism',
        'Growing domestic and international visitors to Gilgit-Baltistan.',
        'Undersupply',
        'Few premium hotels, so early movers face less competition.',
        'Experiential travel',
        'Demand is shifting to nature-led luxury stays.',
        'Scarce land',
        'Prime riverside land near world-famous landmarks cannot be recreated.',
        'Skardu is the first of five planned destinations across Northern Pakistan.',
        'Hospitality projects are long-term investments. Returns are not guaranteed.',
      ],
      'Consultation form': [
        'Free consultation',
        'Talk to us about real estate investment',
        'Whether you want to partner on a project, buy property, or learn about the Skardu hotel, our team will guide you.',
        '(042) 111 111 333',
        'connect@enrichers.com.pk',
        'Skardu Riverside Hotel',
        'Lahore apartments',
        'Property in Dubai',
        'Partnership or co-development',
        'General enquiry',
        'Send message',
        'Your details stay confidential and are used only to reply to you.',
      ],
      FAQs: [
        'Real estate and hospitality FAQs',
        'What is the Skardu Riverside Hotel?',
        'A purpose-built luxury hotel by Enrichers on 40 kanals of riverside land in Skardu, Gilgit-Baltistan, with 100+ rooms planned. It is currently in the design stage.',
        'Where is the hotel located?',
        'On the riverside, 6 km from Skardu city and 20 km from Skardu International Airport, close to Shigar Valley, Deosai Plains and the gateway to K2 Base Camp.',
        'Why invest in hospitality in Northern Pakistan?',
        'Tourism to Gilgit-Baltistan is growing, while premium hotels remain scarce. That gives well-located, well-designed projects a long-term advantage.',
        'What residential projects does Enrichers have in Lahore?',
        'A 22-kanal apartment community near Defence Road, with four residential towers, developed with Falah Developers and Fifth Element Developers.',
        'Does Enrichers offer property services in Dubai?',
        "Yes. Enrichers Properties L.L.C. is licensed by Dubai's Department of Economy and Tourism for real estate brokerage, covering buying, selling and leasing.",
        'How can investors get involved?',
        'Through project partnerships or co-development. Book a free consultation and our team will explain the options, timelines and risks.',
      ],
      'Other Business Verticals': ['Offerings', 'Explore the group'],
    },
  },
  {
    slug: 'business-brokerage',
    sections: {
      Hero: [
        'Advisory',
        'Business brokerage',
        'in Pakistan',
        "There's always a bid for every ask.",
        "Whether you're buying, selling or valuing a business, Enrichers manages every step, from valuation and buyer matching to negotiation and closing, with complete discretion.",
        'Book a confidential consultation',
        'Get a valuation',
      ],
      'Sub-nav': ['Why us', 'Services', 'How it works', 'Guide', 'FAQ'],
      'Why Enrichers': [
        'Why choose us',
        'A trusted partner for every deal',
        'End-to-end support',
        'From pre-screening to paperwork, we run the whole process.',
        'Reduced risk',
        'Thorough due diligence vets every party and flags issues early.',
        'Strict confidentiality',
        'Sensitive information stays protected at every stage.',
        'Honest advice',
        'Data-backed guidance, not pressure to close a deal.',
      ],
      Services: [
        'Services',
        'Business brokerage services',
        'Buy & sell businesses',
        'We find the right buyer or business and secure a fair price.',
        'Mergers & acquisitions',
        'Expert support for mergers and acquisitions of every size.',
        'Business valuation',
        'An accurate value based on financials, operations and location.',
        'Franchise brokerage',
        'Guidance to choose a franchise that fits your goals and budget.',
        'Equity & start-up funding',
        'Introductions to investors for growth capital or equity stakes.',
        'Deal structuring',
        'Terms that protect both sides, not just a quick close.',
      ],
      'How it works': [
        'How it works',
        'From first conversation to closing',
        'Consultation',
        'a confidential discussion of your goals.',
        'Valuation',
        'an accurate, evidence-based value for the business.',
        'Matching',
        'vetted buyers, sellers or investors, approached discreetly.',
        'Negotiation',
        'deal terms structured to protect your interests.',
        'Closing',
        'due diligence, paperwork and a smooth handover.',
      ],
      Guide: [
        'Business brokerage guide',
        'Buying or selling a business in Pakistan',
        'What does a business broker do?',
        'Values the business on real financials, vets serious buyers, structures a fair deal and keeps the sale confidential.',
        'Buy an existing business or start one?',
        'Buying gives you cash flow, customers and a track record from day one. You pay a premium for that certainty, and a broker helps you judge whether it is worth it.',
        'Is M&A only for large companies?',
        'No. Small and mid-sized businesses in Pakistan merge, acquire and exit every year. Good due diligence makes the difference.',
        'Why consider a franchise?',
        'A proven brand and operating system lower your risk, in exchange for less independence and ongoing fees.',
      ],
      'Consultation form': [
        'Confidential consultation',
        'Talk to our business brokerage team',
        "Every conversation is confidential. Tell us what you want to achieve and we'll outline the best route.",
        '(042) 111 111 333',
        'connect@enrichers.com.pk',
        'Sell a business',
        'Buy a business',
        'Get a valuation',
        'Merger or acquisition',
        'Buy a franchise',
        'Raise funding',
        'Send message',
        'Your details stay confidential and are used only to reply to you.',
      ],
      FAQs: [
        'Business brokerage FAQs',
        'What is business brokerage in Pakistan?',
        'A professional service that helps owners and investors buy, sell, value or merge businesses. Enrichers handles valuation, buyer matching, due diligence, negotiation and paperwork.',
        'How does Enrichers value a business?',
        'We assess financial history, operational strength, assets, location and market conditions to reach a fair, evidence-based value.',
        'Can Enrichers help with mergers and acquisitions?',
        'Yes. We support M&A of every size, from finding the right partner to due diligence, deal structure and closing.',
        'Do you offer franchise brokerage?',
        'Yes. We help you compare franchise opportunities and understand the full terms before you commit.',
        'Can you help me raise funding for my business?',
        "We can introduce suitable businesses to investors seeking equity stakes. Funding depends on each investor's own assessment.",
        'Will my sale stay confidential?',
        'Yes. We share information only with vetted parties, so employees, customers and competitors are not told early.',
      ],
      'Other Business Verticals': ['Offerings', 'Explore the group'],
    },
  },
  {
    slug: 'aibi',
    sections: {
      Hero: [
        'Consultancy',
        'Dubai & Pakistan',
        'Management consultancy',
        'for the UAE and Pakistan',
        'Structured for growth. Governed for certainty.',
        'AiBi Management Consultancies, part of Enrichers Investment Group, helps enterprises, regulated businesses and institutions strengthen governance, streamline operations and adopt AI with confidence.',
        'Visit AiBi website',
        'Book a consultation',
      ],
      'Sub-nav': ['Consulting', 'Intelligence', 'Health Check', 'Why AiBi', 'FAQ'],
      'Trust strip': [
        'Dubai Mainland licensed (DET)',
        'UAE–Pakistan corridor expertise',
        'Partner network of CSPs, law firms and auditors',
        'Institutional AI and evidence advisory',
      ],
      'Two divisions': [
        'Our offerings',
        'Two divisions, one governance standard',
        'AiBi Consulting',
        'For founders, CEOs and compliance leaders handling UAE market entry, corporate tax, AML, operations and digital change.',
        'Regulatory compliance',
        'Corporate structuring, licensing readiness, AML and corporate tax, with filings through licensed UAE partners.',
        'Process optimisation',
        'Clear workflows, SOPs and KPIs that remove bottlenecks.',
        'Digital transformation & AI',
        'Practical AI roadmaps that lift productivity without disruption.',
        'Back-office technology',
        'Managed IT, cloud, ERP and CRM systems for lean teams.',
        'Residency & immigration',
        'Eligibility and document readiness for UAE Golden Visa, UK and Europe, processed through licensed partners.',
        'Explore AiBi Consulting',
        'AiBi Intelligence',
        'For schools, universities, ministries, UN agencies, NGOs and corporate L&D teams.',
        'Education & evidence advisory',
        'Policy, TVET design and Monitoring, Evaluation & Learning (MEL).',
        'AI+ Educator Programme',
        'Practical AI skills and ethics for teachers and school leaders.',
        'iDAT for AI',
        'A structured AI talent pathway for high-potential young people.',
        'Agentic AI training',
        'Hands-on training to design and govern AI agent workflows.',
        'Explore AiBi Intelligence',
      ],
      'Flagship offer': [
        'Flagship service',
        'Business process optimisation',
        'Remove approval bottlenecks, manual duplication and accountability gaps. AiBi maps your end-to-end workflows, redesigns core processes, writes clear SOPs and sets KPI frameworks, so your business is ready to scale or to face investor due diligence. Ideal for growing businesses facing operational friction, reporting delays or post-expansion complexity.',
        'Optimise your operations',
      ],
      'Why AiBi': [
        'Why choose us',
        'Why leaders choose AiBi',
        'One point of coordination',
        'We design your frameworks in-house and coordinate filings through vetted UAE partners.',
        'UAE–Pakistan corridor',
        'Deep experience helping Pakistani businesses expand into Dubai.',
        'Proof over promise',
        'Every recommendation rests on research, KPIs and regulatory reality.',
        'Practitioner-led',
        'Led by executives from capital markets, governance and AI adoption.',
        'Syed Abdullah Bukhari',
        'Founder & Chairman',
        'Dr. Athar Mansoor',
        'Senior Advisory Partner & Executive Education Lead',
        'Meet the team',
      ],
      'Closing banner': [
        'Ready to strengthen your structure, compliance or capability?',
        "Explore AiBi's full services or speak directly with its advisory team.",
        'Visit AiBi website',
        'Schedule a strategy call',
        'AiBi Management Consultancies L.L.C.',
        'Licensed by the Department of Economy and Tourism, Dubai Mainland',
        'Licence No. 1378170',
        'Office 61, Dubai Industrial City, Dubai',
        'info@aibi.ae',
      ],
      FAQs: [
        'AiBi Management Consultancies FAQs',
        'What is AiBi Management Consultancies?',
        'A Dubai Mainland management consultancy and part of Enrichers Investment Group. It advises on compliance, operations, digital transformation and institutional AI across the UAE and Pakistan.',
        'Can AiBi help a Pakistani business expand into the UAE?',
        'Yes. AiBi plans the structure, licensing and compliance, and coordinates entity formation through licensed UAE partners.',
        'Does AiBi offer corporate tax and AML readiness?',
        'Yes, as part of its regulatory compliance service, starting with the Regulatory & Process Health Check.',
        'What AI training does AiBi provide?',
        'Agentic AI training for professionals, the AI+ Educator Programme for teachers and the iDAT for AI programme for young people.',
        'Does AiBi handle Golden Visa applications?',
        'AiBi assesses eligibility and prepares documents. Formal applications are processed through licensed immigration partners.',
        'How do I get started?',
        'Visit the AiBi website or book a consultation. The advisory team aims to respond within one business day.',
      ],
      'Other Business Verticals': ['Offerings', 'Explore the group'],
    },
  },
]

const normalise = (value: string) =>
  value
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x27;|&apos;|&rsquo;|&lsquo;|[‘’]/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;|[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim()

const run = async () => {
  let missing = 0
  let checked = 0

  for (const page of PAGES) {
    const response = await fetch(`${ORIGIN}/${page.slug}`)
    const text = normalise(await response.text())
    console.log(`\n══ /${page.slug}  (HTTP ${response.status})`)

    for (const [section, strings] of Object.entries(page.sections)) {
      const absent = strings.filter((value) => !text.includes(normalise(value)))
      checked += strings.length
      missing += absent.length
      const mark = absent.length ? '✗' : '✓'
      console.log(
        `  ${mark} ${section.padEnd(28)} ${strings.length - absent.length}/${strings.length}`,
      )
      absent.forEach((value) => console.log(`       MISSING: "${value.slice(0, 96)}"`))
    }
  }

  console.log(
    missing === 0
      ? `\nAll ${checked} strings from the document are on the pages.`
      : `\n${missing} of ${checked} strings from the document are MISSING.`,
  )
  process.exit(missing === 0 ? 0 : 1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
