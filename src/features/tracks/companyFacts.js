/*
 * Company facts for the tracks company panel.
 *
 * Stable facts (HQ, founding year, size, what they do) are public company information, rounded.
 * Pay and cutoffs are what candidates commonly report for Indian campus / fresher hiring.
 * They change every year and between colleges, so the UI always labels them "reported, may vary".
 * Review and correct here: one entry per company slug from companies.js.
 *
 * pay:      [label, fresher CTC per year in India]. Big-tech figures are total CTC (base + bonus + stock).
 * cutoffs:  eligibility commonly set for campus drives. Omit to use the default for the company kind.
 * hiring:   the named test or programme freshers usually go through.
 */

const SERVICE_CUTOFFS = ['60% (or 6 CGPA) in 10th, 12th and degree', 'No active backlogs at the time of the drive', 'Education gap of at most 1–2 years'];
const PRODUCT_CUTOFFS = ['Often no fixed percentage; some campus drives ask for 6.5–7+ CGPA', 'No active backlogs', 'Open to CS, IT and circuit branches; some roles to all branches'];
const FINANCE_CUTOFFS = ['7+ CGPA is common for campus shortlists', 'No active backlogs', 'Strong maths and problem solving'];
const STARTUP_CUTOFFS = ['Rarely a CGPA cutoff; projects and skills matter more', 'No active backlogs when joining'];
const CORE_CUTOFFS = ['7+ CGPA is common for campus shortlists', 'ECE, EEE, CS and related branches', 'No active backlogs'];

export const DEFAULT_CUTOFFS = { service: SERVICE_CUTOFFS, product: PRODUCT_CUTOFFS, finance: FINANCE_CUTOFFS, startup: STARTUP_CUTOFFS, core: CORE_CUTOFFS };

/** How hard the hiring process usually is, by kind: 1 easy-moderate, 2 moderate-hard, 3 hard. */
export const DIFFICULTY = { service: 1, core: 2, startup: 2, finance: 3, product: 3 };

export const FACTS = {
  tcs: {
    about: 'India’s largest IT services company and part of the Tata Group. Builds and runs software for banks, retailers and governments worldwide.',
    hq: 'Mumbai', founded: 1968, people: '600,000+', careers: 'https://www.tcs.com/careers',
    hiring: 'TCS National Qualifier Test (NQT). Your NQT score decides whether you are offered Ninja, Digital or Prime.',
    pay: [['Ninja', '3.4–3.6 LPA'], ['Digital', '7–7.3 LPA'], ['Prime', '9–11.5 LPA']],
    cutoffs: ['60% in 10th, 12th (or diploma) and degree', 'At most one active backlog when applying, all cleared by joining', 'Education gap of at most 2 years'],
  },
  infosys: {
    about: 'One of India’s largest IT services and consulting companies, known for its Mysuru training campus.',
    hq: 'Bengaluru', founded: 1981, people: '310,000+', careers: 'https://www.infosys.com/careers',
    hiring: 'Campus or off-campus test for Systems Engineer. HackWithInfy and the Specialist Programmer test lead to the higher-paid roles.',
    pay: [['Systems Engineer', '3.6 LPA'], ['Digital Specialist Engineer', '6.2–6.5 LPA'], ['Specialist Programmer', '9.5 LPA and up']],
    cutoffs: ['60% in 10th, 12th and degree', 'No active backlogs', 'Education gap of at most 2 years'],
  },
  wipro: {
    about: 'A large Indian IT services and consulting company that also runs infrastructure and BPO work.',
    hq: 'Bengaluru', founded: 1945, people: '230,000+', careers: 'https://careers.wipro.com',
    hiring: 'Wipro Elite National Talent Hunt (NTH) for Project Engineer; Wipro Turbo for higher-paid roles.',
    pay: [['Elite Project Engineer', '3.5 LPA'], ['Turbo', '6.5 LPA']],
    cutoffs: ['60% in 10th, 12th and degree', 'At most one active backlog', 'Education gap of at most 3 years'],
  },
  accenture: {
    about: 'A global professional services company: consulting, technology and operations, with one of its largest workforces in India.',
    hq: 'Dublin', founded: 1989, people: '770,000+', careers: 'https://www.accenture.com/in-en/careers',
    hiring: 'Campus or off-campus assessment: cognitive, technical, coding and a spoken-English test.',
    pay: [['Associate Software Engineer', '4.5 LPA'], ['Advanced Associate Software Engineer', '6.5 LPA']],
  },
  cognizant: {
    about: 'An American IT services company with most of its engineers in India, serving healthcare, banking and retail clients.',
    hq: 'Teaneck, New Jersey', founded: 1994, people: '340,000+', careers: 'https://careers.cognizant.com',
    hiring: 'GenC hiring tracks. One assessment; your score and skills decide GenC, GenC Pro or GenC Next.',
    pay: [['GenC', '4–4.5 LPA'], ['GenC Pro', '5.4 LPA'], ['GenC Next', '6.75 LPA']],
  },
  capgemini: {
    about: 'A French IT services and consulting group with a very large engineering base in India.',
    hq: 'Paris', founded: 1967, people: '340,000+', careers: 'https://www.capgemini.com/in-en/careers',
    hiring: 'Online test with pseudo-code, game-based aptitude, English and a behavioural questionnaire.',
    pay: [['Analyst', '4–4.25 LPA'], ['Senior Analyst', '7.5 LPA']],
  },
  hcltech: {
    about: 'An Indian IT services company strong in infrastructure, engineering services and software products.',
    hq: 'Noida', founded: 1976, people: '220,000+', careers: 'https://www.hcltech.com/careers',
    hiring: 'Campus test and interviews for Graduate Engineer Trainee.',
    pay: [['Graduate Engineer Trainee', '3.5–4.25 LPA']],
  },
  'tech-mahindra': {
    about: 'The IT arm of the Mahindra Group, with deep work in telecom networks and enterprise software.',
    hq: 'Pune', founded: 1986, people: '145,000+', careers: 'https://careers.techmahindra.com',
    hiring: 'Online test with aptitude, coding and an essay, then technical and HR interviews.',
    pay: [['Associate Software Engineer', '3.25–5.5 LPA']],
  },
  ltimindtree: {
    about: 'An IT services company formed in 2022 by merging L&T Infotech and Mindtree, part of the Larsen & Toubro group.',
    hq: 'Mumbai', founded: 2022, people: '80,000+', careers: 'https://www.ltimindtree.com/careers',
    hiring: 'Campus test with aptitude and coding, then technical and HR interviews.',
    pay: [['Graduate Engineer Trainee', '4–4.5 LPA'], ['Higher coding track', '6–6.5 LPA']],
  },
  deloitte: {
    about: 'One of the Big Four professional services firms. In India, freshers mostly join its technology consulting and USI delivery centres.',
    hq: 'London', founded: 1845, people: '460,000+', careers: 'https://www2.deloitte.com/in/en/careers.html',
    hiring: 'Aptitude and technical test, a group discussion at some campuses, then interviews.',
    pay: [['Analyst', '6–8 LPA']],
  },
  ibm: {
    about: 'An American technology company focused on hybrid cloud, AI and consulting. Its India labs do product and services work.',
    hq: 'Armonk, New York', founded: 1911, people: '270,000+', careers: 'https://www.ibm.com/careers',
    hiring: 'Cognitive games and a coding test, then a technical and HR interview.',
    pay: [['Associate System Engineer', '4.5 LPA']],
  },
  amazon: {
    about: 'E-commerce and cloud (AWS). Its India offices build retail, payments and AWS products.',
    hq: 'Seattle', founded: 1994, people: '1,500,000+', careers: 'https://www.amazon.jobs',
    hiring: 'Online coding test, then 3–4 interviews built around Amazon’s 16 Leadership Principles, including a bar raiser.',
    pay: [['SDE 1 (total CTC)', '25–45 LPA'], ['SDE Intern (stipend)', '₹80,000–1,10,000 per month']],
  },
  microsoft: {
    about: 'Software, cloud (Azure) and AI. Its India Development Centre in Hyderabad and Bengaluru builds core products.',
    hq: 'Redmond, Washington', founded: 1975, people: '220,000+', careers: 'https://careers.microsoft.com',
    hiring: 'Online coding test, then 3–4 technical interviews including an “as appropriate” round with a senior engineer.',
    pay: [['Software Engineer (total CTC)', '40–55 LPA']],
  },
  google: {
    about: 'Search, Android, YouTube and Google Cloud, part of Alphabet. Engineering offices in Bengaluru and Hyderabad.',
    hq: 'Mountain View, California', founded: 1998, people: '180,000+ (Alphabet)', careers: 'https://careers.google.com',
    hiring: 'Online coding test, then 4–5 interviews on problem solving and “Googleyness”. STEP internships are for first and second-year students.',
    pay: [['Software Engineer L3 (total CTC)', '30–45 LPA']],
  },
  adobe: {
    about: 'Creative and document software: Photoshop, Acrobat and the Experience Cloud. Large R&D centres in Noida and Bengaluru.',
    hq: 'San Jose, California', founded: 1982, people: '30,000+', careers: 'https://careers.adobe.com',
    hiring: 'Online coding test, then 3–4 technical interviews and a hiring-manager round.',
    pay: [['Member of Technical Staff (total CTC)', '25–40 LPA']],
  },
  atlassian: {
    about: 'Team software: Jira, Confluence and Trello. Its Bengaluru office is one of its main engineering hubs.',
    hq: 'Sydney', founded: 2002, people: '12,000+', careers: 'https://www.atlassian.com/company/careers',
    hiring: 'Online coding test, data-structures and code-design interviews, then a values interview.',
    pay: [['Graduate Software Engineer (total CTC)', '45–60 LPA']],
  },
  salesforce: {
    about: 'Cloud customer-relationship software. Engineering centres in Hyderabad and Bengaluru.',
    hq: 'San Francisco', founded: 1999, people: '70,000+', careers: 'https://careers.salesforce.com',
    hiring: 'Online coding test, then technical interviews and a hiring-manager round.',
    pay: [['Associate Member of Technical Staff (total CTC)', '25–40 LPA']],
  },
  oracle: {
    about: 'Databases, cloud infrastructure and business applications. Large engineering presence in Bengaluru and Hyderabad.',
    hq: 'Austin, Texas', founded: 1977, people: '160,000+', careers: 'https://www.oracle.com/careers',
    hiring: 'Online test with aptitude, CS fundamentals and coding, then 2–3 interviews.',
    pay: [['Server Technology / Applications Engineer', '12–20 LPA'], ['Financial Services (OFSS) roles', '8–9 LPA']],
  },
  uber: {
    about: 'Ride-hailing, delivery and freight. Its Bengaluru and Hyderabad offices build core platform and maps systems.',
    hq: 'San Francisco', founded: 2009, people: '30,000+', careers: 'https://www.uber.com/careers',
    hiring: 'Online coding test, then DSA, machine-coding or design, and a hiring-manager round.',
    pay: [['Software Engineer I (total CTC)', '40–60 LPA']],
  },
  walmart: {
    about: 'The technology arm of Walmart, the world’s largest retailer. Builds e-commerce, supply-chain and store systems from Bengaluru and Chennai.',
    hq: 'Bentonville, Arkansas', founded: 1962, people: '2,100,000+ (Walmart)', careers: 'https://careers.walmart.com',
    hiring: 'Online coding test, then 2–3 technical interviews and a hiring-manager round.',
    pay: [['Software Engineer (total CTC)', '20–30 LPA']],
  },
  flipkart: {
    about: 'India’s largest e-commerce company, majority-owned by Walmart.',
    hq: 'Bengaluru', founded: 2007, people: '20,000+', careers: 'https://www.flipkartcareers.com',
    hiring: 'Online coding test, a machine-coding round, DSA interviews and a hiring-manager round.',
    pay: [['SDE 1 (total CTC)', '25–35 LPA']],
  },
  intuit: {
    about: 'Financial software: TurboTax, QuickBooks, Credit Karma and Mailchimp. Its Bengaluru office is a major engineering site.',
    hq: 'Mountain View, California', founded: 1983, people: '18,000+', careers: 'https://www.intuit.com/careers',
    hiring: 'Online coding test, a craft (technical) interview and a values round.',
    pay: [['Software Engineer 1 (total CTC)', '25–35 LPA']],
  },
  'goldman-sachs': {
    about: 'A global investment bank. Its Bengaluru and Hyderabad offices are among its largest engineering centres.',
    hq: 'New York', founded: 1869, people: '45,000+', careers: 'https://www.goldmansachs.com/careers',
    hiring: 'Online test with coding, maths and CS questions, then 3–5 technical and fit interviews. Engineering Analyst for freshers.',
    pay: [['Engineering Analyst (total CTC)', '20–30 LPA']],
  },
  jpmorgan: {
    about: 'The largest US bank. Its India technology centres in Mumbai, Bengaluru and Hyderabad build trading and banking systems.',
    hq: 'New York', founded: 1799, people: '310,000+', careers: 'https://careers.jpmorgan.com',
    hiring: 'Code for Good hackathon at many campuses, or an online test plus a recorded video interview, then a final round.',
    pay: [['Software Engineer Program (total CTC)', '15–20 LPA']],
  },
  'morgan-stanley': {
    about: 'A global investment bank and wealth manager with large technology offices in Mumbai and Bengaluru.',
    hq: 'New York', founded: 1935, people: '80,000+', careers: 'https://www.morganstanley.com/careers',
    hiring: 'Online coding and aptitude test, then 2–3 technical interviews and an HR round.',
    pay: [['Technology Analyst (total CTC)', '18–25 LPA']],
  },
  'de-shaw': {
    about: 'A global investment and technology firm known for computational finance. Its Hyderabad and Bengaluru offices hire engineers.',
    hq: 'New York', founded: 1988, people: '2,500+', careers: 'https://www.deshaw.com/careers',
    hiring: 'Online test with aptitude and tough coding, then several DSA and fundamentals interviews.',
    pay: [['Member of Technical Staff (total CTC)', '40–55 LPA']],
  },
  paypal: {
    about: 'Online payments, including PayPal and Venmo. Engineering centres in Chennai, Bengaluru and Hyderabad.',
    hq: 'San Jose, California', founded: 1998, people: '25,000+', careers: 'https://careers.pypl.com',
    hiring: 'Online coding test, then DSA and design interviews and a hiring-manager round.',
    pay: [['Software Engineer (total CTC)', '20–30 LPA']],
  },
  phonepe: {
    about: 'India’s largest UPI payments app, also in insurance, lending and stock broking.',
    hq: 'Bengaluru', founded: 2015, people: '5,000+', careers: 'https://www.phonepe.com/careers',
    hiring: 'Online coding test, a machine-coding round, DSA and design interviews.',
    pay: [['Software Engineer (total CTC)', '20–30 LPA']],
  },
  razorpay: {
    about: 'Payment gateway and business banking for Indian companies.',
    hq: 'Bengaluru', founded: 2014, people: '3,000+', careers: 'https://razorpay.com/jobs',
    hiring: 'Coding test or take-home, a machine-coding round, then design and culture interviews.',
    pay: [['Software Engineer (total CTC)', '18–28 LPA']],
  },
  zomato: {
    about: 'Food delivery and quick commerce (Blinkit). The listed parent company was renamed Eternal in 2025.',
    hq: 'Gurugram', founded: 2008, people: '5,000+', careers: 'https://www.zomato.com/careers',
    hiring: 'Coding test, then DSA, machine-coding or design, and a culture round.',
    pay: [['SDE 1 (total CTC)', '20–30 LPA']],
  },
  swiggy: {
    about: 'Food delivery and quick commerce (Instamart).',
    hq: 'Bengaluru', founded: 2014, people: '5,000+', careers: 'https://careers.swiggy.com',
    hiring: 'Coding test, a machine-coding round, DSA and design interviews.',
    pay: [['SDE 1 (total CTC)', '18–28 LPA']],
  },
  cred: {
    about: 'A members-only app for credit-card payments, rewards and lending, known for its design and engineering culture.',
    hq: 'Bengaluru', founded: 2018, people: '1,000+', careers: 'https://careers.cred.club',
    hiring: 'Coding test or take-home, machine coding, then design and culture interviews.',
    pay: [['Software Engineer (total CTC)', '25–35 LPA']],
  },
  meesho: {
    about: 'A low-cost e-commerce marketplace aimed at India’s smaller towns.',
    hq: 'Bengaluru', founded: 2015, people: '2,000+', careers: 'https://www.meesho.io/careers',
    hiring: 'Coding test, a machine-coding round, DSA and hiring-manager interviews.',
    pay: [['SDE 1 (total CTC)', '20–30 LPA']],
  },
  zoho: {
    about: 'A privately held software company behind 55+ business apps (Zoho CRM, Mail, Books). Known for hiring without degree requirements.',
    hq: 'Chennai', founded: 1996, people: '18,000+', careers: 'https://www.zoho.com/careers',
    hiring: 'Several rounds: C output and aptitude, basic programming, an advanced application-style problem, then technical and HR interviews.',
    pay: [['Member Technical Staff', '5–8 LPA']],
    cutoffs: ['No CGPA or degree cutoff; Zoho hires on skills', 'Strong C or Java fundamentals'],
  },
  freshworks: {
    about: 'Customer-service and IT-service software (Freshdesk, Freshservice), listed on Nasdaq.',
    hq: 'Chennai and San Mateo', founded: 2010, people: '4,500+', careers: 'https://www.freshworks.com/company/careers',
    hiring: 'Coding test, DSA and design interviews, and a culture round.',
    pay: [['Software Engineer (total CTC)', '12–20 LPA']],
  },
  'samsung-rnd': {
    about: 'Samsung’s research and development institutes in India (Bengaluru, Noida, Delhi), building software for phones, TVs and networks.',
    hq: 'Suwon, South Korea', founded: 1969, people: '260,000+ (Samsung Electronics)', careers: 'https://www.samsung.com/in/about-us/careers',
    hiring: 'Samsung’s own coding test: one long problem in about 3 hours, then technical and HR interviews.',
    pay: [['Software Engineer', '15–22 LPA']],
  },
  qualcomm: {
    about: 'Designs Snapdragon mobile chips and wireless technology. Large engineering sites in Bengaluru, Hyderabad and Chennai.',
    hq: 'San Diego, California', founded: 1985, people: '49,000+', careers: 'https://careers.qualcomm.com',
    hiring: 'Online test with aptitude, C and domain questions, then 2–3 technical interviews.',
    pay: [['Engineer (total CTC)', '18–30 LPA']],
  },
  intel: {
    about: 'Designs and makes processors. Its Bengaluru campus is one of its largest design centres outside the US.',
    hq: 'Santa Clara, California', founded: 1968, people: '100,000+', careers: 'https://jobs.intel.com',
    hiring: 'Shortlist on CGPA and projects, then 2–3 technical interviews on architecture, C and your domain.',
    pay: [['Graduate Technical Intern / Engineer', '15–20 LPA']],
  },
  cisco: {
    about: 'Networking hardware, security and collaboration software (Webex). Bengaluru is its largest site outside the US.',
    hq: 'San Jose, California', founded: 1984, people: '90,000+', careers: 'https://jobs.cisco.com',
    hiring: 'Online test with aptitude, networking and coding, then technical and managerial interviews.',
    pay: [['Software Engineer (total CTC)', '15–25 LPA']],
  },
  'texas-instruments': {
    about: 'Analog and embedded chips. Its Bengaluru centre, opened in 1985, was the first multinational R&D centre in India.',
    hq: 'Dallas, Texas', founded: 1930, people: '34,000+', careers: 'https://careers.ti.com',
    hiring: 'Shortlist on CGPA, a domain test (analog, digital or embedded), then technical interviews.',
    pay: [['Engineer (total CTC)', '18–28 LPA']],
  },
};

/** Facts for a company, with the kind's defaults filled in. */
export function factsFor(c) {
  const f = FACTS[c.slug] ?? {};
  return { ...f, cutoffs: f.cutoffs ?? DEFAULT_CUTOFFS[c.kind], difficulty: DIFFICULTY[c.kind] };
}
