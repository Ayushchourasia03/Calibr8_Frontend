/*
 * Company hiring processes for the tracks page.
 *
 * These describe the typical campus / fresher process as reported publicly by candidates.
 * Processes change between years, roles and campuses, so the page labels them as typical.
 * Calibr8 is not affiliated with any company listed here.
 *
 * Each company picks a process template by `kind` and can override parts of it.
 * Steps link to the Calibr8 pages that prepare you for them.
 */

import { MORE } from './moreCompanies';

export const KINDS = {
  service: 'IT services',
  product: 'Product and big tech',
  finance: 'Banks and fintech',
  startup: 'Startups',
  core: 'Core and hardware',
};

const RESUME = (focus) => ({
  id: 'resume',
  name: 'Resume shortlist',
  icon: 'NotebookPen',
  duration: 'Before the drive',
  what: 'Your resume is screened by an applicant tracking system (ATS) and then by a recruiter. It must match the job description closely enough to be shortlisted.',
  topics: ['One page, clean single-column layout', 'Skills section that mirrors the job description', 'Projects with measurable results', ...focus],
  tips: ['Use the exact keywords from the job description where they are true for you.', 'Avoid tables, images and text boxes: many ATS parsers skip them.', 'Lead each bullet with an action verb and a number.'],
  ats: true,
});

const HR = {
  id: 'hr',
  name: 'HR interview',
  icon: 'Users',
  duration: '15–30 min',
  what: 'A conversation about you, your fit with the company and practical details such as location and joining date.',
  topics: ['Tell me about yourself', 'Why this company?', 'Strengths, weaknesses and a challenge you faced', 'Relocation, shifts and service agreements'],
  tips: ['Prepare a 60-second introduction that ends with why you want this role.', 'Read the company’s recent news and values before the interview.'],
  practice: [['/practice', 'Verbal and communication practice']],
};

const TEMPLATES = {
  service: [
    RESUME(['Academic scores and no active backlogs, if the drive sets a cutoff']),
    {
      id: 'oa',
      name: 'Online assessment',
      icon: 'Puzzle',
      duration: '90–180 min',
      what: 'An aptitude-heavy test with an easy-to-medium coding section. Sections are usually timed separately and some have negative marking.',
      sections: [['Quantitative aptitude', 'Percentages, ratios, time and work, probability'], ['Logical reasoning', 'Series, puzzles, seating, syllogisms'], ['Verbal ability', 'Grammar, vocabulary, reading comprehension'], ['Coding', '1–2 problems on arrays, strings and basic math']],
      tips: ['Speed matters more than depth: practise under a timer.', 'Skip and return: every question usually carries the same marks.'],
      practice: [['/practice', 'Aptitude and verbal practice'], ['/problems?difficulty=easy', 'Easy coding problems']],
      mock: 'service',
    },
    {
      id: 'tech',
      name: 'Technical interview',
      icon: 'Code2',
      duration: '30–45 min',
      what: 'Fundamentals and your projects. Expect to write or explain a short program on paper or a shared editor.',
      topics: ['OOPs: classes, inheritance, polymorphism', 'DBMS: keys, joins, normalisation, simple SQL', 'One language in depth (C, C++, Java or Python)', 'Your final-year project, end to end'],
      tips: ['Know every line of your resume.', 'Explain your approach out loud before writing code.'],
      practice: [['/study/oops', 'OOPs lessons'], ['/study/dbms', 'DBMS lessons'], ['/library', 'Coding topics']],
    },
    HR,
  ],
  product: [
    RESUME(['Competitive programming or open-source work, if you have it']),
    {
      id: 'oa',
      name: 'Online coding assessment',
      icon: 'Code2',
      duration: '60–120 min',
      what: 'Two to four algorithmic problems judged on hidden tests, sometimes with CS-fundamentals multiple-choice questions.',
      sections: [['Coding', '2–4 problems, medium to hard'], ['CS fundamentals', 'OS, DBMS, networks and OOPs (some companies)']],
      tips: ['Partial scores count: submit a brute force first, then optimise.', 'Watch the constraints to pick the target complexity.'],
      practice: [['/problems?difficulty=medium', 'Medium problems'], ['/algorithms', 'Algorithms library']],
      mock: 'big-tech',
    },
    {
      id: 'dsa',
      name: 'Technical interviews (DSA)',
      icon: 'GitBranch',
      duration: '2–3 rounds · 45–60 min each',
      what: 'Live problem solving with an engineer. You are judged on approach, communication, code quality and follow-ups.',
      topics: ['Arrays, strings, hashing, two pointers', 'Trees, graphs, BFS and DFS', 'Dynamic programming and greedy', 'Complexity analysis and edge cases'],
      tips: ['Clarify the problem and constraints before coding.', 'Talk through brute force, then improve it.', 'Test your code with your own small cases.'],
      practice: [['/problems?difficulty=hard', 'Hard problems'], ['/library', 'Coding topics']],
    },
    {
      id: 'design',
      name: 'Design and fundamentals round',
      icon: 'Network',
      duration: '45–60 min',
      what: 'For freshers this is usually object-oriented design or CS fundamentals; full system design is asked more for experienced roles.',
      topics: ['Low-level design: classes for a parking lot, library or cache', 'OS: processes, threads, deadlocks, memory', 'DBMS: indexing and transactions', 'Networks: HTTP, DNS, TCP vs UDP'],
      practice: [['/study/system-design', 'System design lessons'], ['/study/os', 'Operating systems lessons']],
    },
    { ...HR, name: 'Behavioural / hiring manager round', topics: ['Stories about ownership, conflict and failure (STAR format)', 'Why this team and product?', 'What you would build next on your project'] },
  ],
  finance: [
    RESUME(['Interest in finance or quantitative problems, if genuine']),
    {
      id: 'oa',
      name: 'Online assessment',
      icon: 'Puzzle',
      duration: '90–120 min',
      what: 'A mix of coding, quantitative aptitude and CS multiple-choice questions, often with negative marking.',
      sections: [['Coding', '2–3 problems, easy to medium'], ['Quantitative', 'Probability, statistics, mental math'], ['CS fundamentals', 'OOPs, DBMS, OS'], ['Written', 'A short essay or situational question (some firms)']],
      practice: [['/problems?difficulty=medium', 'Medium problems'], ['/practice', 'Quant practice']],
      mock: 'mid-tier',
    },
    {
      id: 'tech',
      name: 'Technical interviews',
      icon: 'Code2',
      duration: '2–3 rounds · 45 min each',
      what: 'DSA problems plus fundamentals and puzzles. Some rounds go deep into one language.',
      topics: ['DSA: arrays, linked lists, trees, DP', 'OOPs and design patterns', 'SQL queries and DBMS', 'Probability puzzles'],
      practice: [['/library', 'Coding topics'], ['/study/dbms', 'DBMS lessons']],
    },
    HR,
  ],
  startup: [
    RESUME(['Shipped projects with live links or GitHub repos']),
    {
      id: 'oa',
      name: 'Coding assessment or take-home',
      icon: 'Code2',
      duration: '60–90 min, or a 1–3 day take-home',
      what: 'Either a short DSA test or a small real-world assignment such as an API or a UI feature.',
      sections: [['Coding', '2–3 DSA problems'], ['Take-home', 'A small app, judged on structure and code quality']],
      practice: [['/problems', 'Problem set']],
      mock: 'mid-tier',
    },
    {
      id: 'mc',
      name: 'Machine coding round',
      icon: 'Terminal',
      duration: '90–120 min',
      what: 'Build a working, well-structured mini system in your language of choice, then extend it live.',
      topics: ['Clean classes and interfaces', 'Extensibility for a new requirement', 'Basic tests and edge cases'],
      practice: [['/study/oops', 'OOPs lessons']],
    },
    {
      id: 'design',
      name: 'Design discussion',
      icon: 'Network',
      duration: '45–60 min',
      what: 'How you would design and scale a feature the company actually ships.',
      topics: ['APIs and data models', 'Caching, queues and databases', 'Trade-offs you would make at small scale'],
      practice: [['/study/system-design', 'System design lessons']],
    },
    { ...HR, name: 'Founder / culture fit', topics: ['Why a startup, and why this one?', 'Ownership: something you built end to end', 'Comfort with ambiguity and fast change'] },
  ],
  core: [
    RESUME(['Domain projects and internships (embedded, VLSI, networking)']),
    {
      id: 'oa',
      name: 'Online assessment',
      icon: 'Cpu',
      duration: '60–120 min',
      what: 'Aptitude plus domain multiple-choice questions, sometimes with a coding section in C or C++.',
      sections: [['Aptitude', 'Quant and logical reasoning'], ['Domain', 'Digital electronics, computer architecture, OS'], ['Coding', '1–2 problems, often in C']],
      practice: [['/practice', 'Aptitude practice'], ['/study/os', 'Operating systems lessons']],
      mock: 'service',
    },
    {
      id: 'tech',
      name: 'Technical interviews',
      icon: 'Code2',
      duration: '1–3 rounds',
      what: 'Deep questions on C/C++, operating systems and your domain, plus your projects.',
      topics: ['Pointers, memory layout and bit manipulation in C', 'OS: scheduling, synchronisation, memory management', 'Computer architecture and networking basics'],
      practice: [['/library/bit-manipulation', 'Bit manipulation'], ['/study/cn', 'Computer networks lessons']],
    },
    HR,
  ],
};

/* ---------------------------------------------------------------- */
/* Roles                                                             */
/* ---------------------------------------------------------------- */

/** What each kind of role needs, and how it changes the default (software) process. */
export const ROLE_TYPES = {
  sde: {
    label: 'Software engineering',
    skills: ['Data structures and algorithms', 'One language in depth (C++, Java or Python)', 'OOPs', 'DBMS and SQL', 'Git', 'Two solid projects'],
  },
  analyst: {
    label: 'Data and analytics',
    skills: ['SQL: joins, group by, window functions', 'Excel: pivots and lookups', 'Python with pandas', 'Statistics basics', 'Power BI or Tableau', 'Explaining numbers simply'],
    oaSection: ['SQL and data interpretation', 'Queries on given tables, charts and tables to read'],
    interview: { name: 'Analytics interview', what: 'SQL on a whiteboard or shared editor, then a business case built on data.', topics: ['Write SQL for a business question', 'Statistics: mean vs median, distributions, A/B tests', 'Case: a key metric dropped 20% overnight, why?', 'Walk through a dashboard or analysis you built'], practice: [['/study/dbms', 'DBMS and SQL lessons'], ['/practice', 'Data interpretation practice']] },
    jd: 'Data analyst. Skills: SQL, Excel, Python, pandas, statistics, Power BI, Tableau, data visualisation, dashboards, A/B testing, communication, problem solving.',
  },
  qa: {
    label: 'Testing and quality',
    skills: ['Testing concepts: levels and types', 'Writing test cases', 'Selenium or another automation tool', 'Java or Python basics', 'SQL basics', 'Clear bug reports'],
    oaSection: ['Testing and coding', 'Testing MCQs plus 1–2 easy coding problems'],
    interview: { name: 'QA technical interview', what: 'Testing fundamentals, a hands-on test-design exercise and some automation questions.', topics: ['Write test cases for a login page or a lift', 'Smoke vs sanity vs regression testing', 'Bug life cycle and severity vs priority', 'Selenium locators and waits'], practice: [['/problems?difficulty=easy', 'Easy coding problems'], ['/study/oops', 'OOPs lessons']] },
    jd: 'Quality assurance engineer. Skills: manual testing, test cases, automation testing, Selenium, Java, Python, SQL, API testing, Postman, Agile, JIRA, bug tracking.',
  },
  cloud: {
    label: 'Cloud and infrastructure',
    skills: ['Linux and shell scripting', 'Networking: TCP/IP, DNS, HTTP', 'AWS, Azure or GCP basics', 'Docker and CI/CD', 'Python or Bash scripting', 'Troubleshooting under pressure'],
    oaSection: ['Technical', 'Linux, networking and cloud MCQs, plus one scripting problem'],
    interview: { name: 'Cloud and systems interview', what: 'How the internet and servers actually work, plus a debugging scenario.', topics: ['What happens when you type a URL', 'Linux commands, permissions and processes', 'Design a highly available web app on the cloud', 'Debug: the site is slow, where do you start?'], practice: [['/study/cn', 'Computer networks lessons'], ['/study/os', 'Operating systems lessons']] },
    jd: 'Cloud engineer. Skills: Linux, networking, AWS, Azure, Docker, Kubernetes, CI/CD, shell scripting, Python, Terraform, monitoring, troubleshooting.',
  },
  support: {
    label: 'Technical support',
    skills: ['Clear spoken and written English', 'Networking and OS basics', 'Troubleshooting steps', 'Customer empathy', 'Ticketing tools', 'Basic SQL'],
    oaSection: ['Communication', 'Spoken English, listening and email writing'],
    interview: { name: 'Support and communication round', what: 'Role-plays with an unhappy customer and basic technical troubleshooting.', topics: ['Role-play: a customer cannot log in', 'Explain DNS or an IP address to a non-technical person', 'Prioritising several urgent tickets', 'Night shifts and rotational support'], practice: [['/practice', 'Verbal and communication practice'], ['/study/cn', 'Computer networks lessons']] },
    jd: 'Technical support engineer. Skills: communication, troubleshooting, networking, Windows, Linux, customer service, ticketing, SQL, ITIL, problem solving.',
  },
  business: {
    label: 'Business and product',
    skills: ['Structured problem solving', 'Guesstimates and case studies', 'Excel and basic SQL', 'Product sense', 'Written communication', 'Stakeholder management'],
    oaSection: ['Business aptitude', 'Case-based reasoning, data interpretation and a short essay'],
    interview: { name: 'Case interview', what: 'Live business or product cases where you think out loud.', topics: ['Guesstimate: how many cabs run in Bengaluru at 9 am?', 'Product case: improve a feature you use every day', 'Prioritise three projects with one team', 'Tell me about a time you influenced a decision'], practice: [['/practice', 'Logical reasoning practice']] },
    jd: 'Business analyst. Skills: requirements gathering, stakeholder management, Excel, SQL, data analysis, documentation, Agile, product thinking, communication, problem solving.',
  },
  embedded: {
    label: 'Embedded and hardware',
    skills: ['C and pointers', 'Microcontrollers and RTOS basics', 'Digital electronics', 'Computer architecture', 'Communication protocols (I2C, SPI, UART)', 'Debugging with hardware tools'],
    oaSection: ['Domain', 'Digital electronics, C output prediction and architecture MCQs'],
    interview: { name: 'Embedded technical interview', what: 'C at the bit level, how hardware and software meet, and your lab projects.', topics: ['Volatile, pointers and memory-mapped registers', 'Interrupts and RTOS scheduling', 'Flip-flops, timing and state machines', 'Walk through your hardware project'], practice: [['/library/bit-manipulation', 'Bit manipulation'], ['/study/os', 'Operating systems lessons']] },
    jd: 'Embedded software engineer. Skills: C, C++, embedded systems, microcontrollers, RTOS, I2C, SPI, UART, digital electronics, debugging, Linux, Python.',
  },
};

const DEFAULT_ROLES = {
  service: [['Software Engineer Trainee', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa'], ['Cloud and Infrastructure Engineer', 'cloud'], ['Technical Support Engineer', 'support'], ['Business Analyst', 'business']],
  product: [['Software Development Engineer 1', 'sde'], ['Software Engineering Intern', 'sde'], ['Data Analyst', 'analyst'], ['Quality Assurance Engineer', 'qa'], ['Site Reliability Engineer', 'cloud'], ['Product Analyst', 'business']],
  finance: [['Technology Analyst', 'sde'], ['Data Analyst', 'analyst'], ['Operations Analyst', 'business'], ['Quality Assurance Engineer', 'qa'], ['Infrastructure Engineer', 'cloud']],
  startup: [['Backend Engineer', 'sde'], ['Frontend Engineer', 'sde'], ['Full-stack Engineer', 'sde'], ['Data Analyst', 'analyst'], ['DevOps Engineer', 'cloud'], ['Product Analyst', 'business']],
  core: [['Embedded Software Engineer', 'embedded'], ['Hardware Design Engineer', 'embedded'], ['Software Engineer', 'sde'], ['Test and Validation Engineer', 'qa']],
};

/** [slug, name, kind, colour, roles (null = defaults for the kind), process overrides] */
const LIST = [
  ['tcs', 'TCS', 'service', '#3b4cc0', [['TCS Ninja', 'sde'], ['TCS Digital', 'sde'], ['TCS Prime', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa'], ['Cloud Engineer', 'cloud'], ['Business Process Associate', 'support']], { oa: { name: 'TCS National Qualifier Test (NQT)' } }],
  ['infosys', 'Infosys', 'service', '#007cc3', [['Systems Engineer', 'sde'], ['Specialist Programmer', 'sde'], ['Digital Specialist Engineer', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa'], ['Process Executive', 'support']]],
  ['wipro', 'Wipro', 'service', '#7b3fb0', [['Project Engineer', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa'], ['Cloud Engineer', 'cloud'], ['Technical Support Associate', 'support']]],
  ['accenture', 'Accenture', 'service', '#a100ff', [['Associate Software Engineer', 'sde'], ['Advanced Associate Software Engineer', 'sde'], ['Packaged App Development Associate', 'sde'], ['Data Analyst', 'analyst'], ['Cloud Associate', 'cloud'], ['Test Engineer', 'qa'], ['Business Analyst', 'business']], { oa: { sections: [['Cognitive', 'Aptitude, reasoning and English'], ['Technical', 'Pseudo-code, networking, cloud and MS Office basics'], ['Coding', '2 problems'], ['Communication', 'A short spoken English test']] } }],
  ['cognizant', 'Cognizant', 'service', '#1a4ca1', [['GenC', 'sde'], ['GenC Next', 'sde'], ['GenC Pro', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa'], ['Process Executive', 'support']]],
  ['capgemini', 'Capgemini', 'service', '#0070ad', [['Analyst', 'sde'], ['Senior Analyst', 'sde'], ['Data Analyst', 'analyst'], ['Test Engineer', 'qa']], { oa: { sections: [['Pseudo-code', 'Output prediction and logic'], ['Game-based aptitude', 'Short cognitive games'], ['English', 'Grammar and comprehension'], ['Behavioural', 'Personality questionnaire']] } }],
  ['hcltech', 'HCLTech', 'service', '#0f5fdc', null],
  ['tech-mahindra', 'Tech Mahindra', 'service', '#e31837', null],
  ['ltimindtree', 'LTIMindtree', 'service', '#2a5fa8', null],
  ['deloitte', 'Deloitte', 'service', '#86bc25', [['Analyst (Technology)', 'sde'], ['Data Analyst', 'analyst'], ['Business Analyst', 'business'], ['Cyber Security Analyst', 'cloud']]],
  ['ibm', 'IBM', 'service', '#1f70c1', [['Associate System Engineer', 'sde'], ['Data Analyst', 'analyst'], ['Cloud Engineer', 'cloud'], ['Test Specialist', 'qa']]],
  ['amazon', 'Amazon', 'product', '#ff9900', [['SDE 1', 'sde'], ['SDE Intern', 'sde'], ['Business Analyst', 'analyst'], ['Data Engineer', 'analyst'], ['Cloud Support Associate', 'cloud'], ['Quality Assurance Engineer', 'qa'], ['Program Manager', 'business']], { hr: { name: 'Bar raiser / Leadership Principles round', topics: ['Customer obsession, ownership, bias for action', 'Two or three stories per Leadership Principle, in STAR format', 'Dive deep into a decision you made'] } }],
  ['microsoft', 'Microsoft', 'product', '#00a4ef', [['Software Engineer', 'sde'], ['Software Engineering Intern', 'sde'], ['Support Engineer', 'support'], ['Data Analyst', 'analyst'], ['Product Manager', 'business']]],
  ['google', 'Google', 'product', '#4285f4', [['Software Engineer', 'sde'], ['STEP Intern', 'sde'], ['Site Reliability Engineer', 'cloud'], ['Technical Solutions Engineer', 'support'], ['Data Analyst', 'analyst']]],
  ['adobe', 'Adobe', 'product', '#fa0f00', [['Member of Technical Staff', 'sde'], ['Data Analyst', 'analyst'], ['Quality Engineer', 'qa'], ['Product Analyst', 'business']]],
  ['atlassian', 'Atlassian', 'product', '#0052cc', null, { hr: { name: 'Values interview', topics: ['Atlassian’s company values, with real examples', 'Teamwork and open communication'] } }],
  ['salesforce', 'Salesforce', 'product', '#00a1e0', null],
  ['oracle', 'Oracle', 'product', '#c74634', [['Server Technology Engineer', 'sde'], ['Applications Engineer', 'sde'], ['Cloud Engineer', 'cloud'], ['Technical Support Analyst', 'support'], ['QA Engineer', 'qa']]],
  ['uber', 'Uber', 'product', '#3a3a3a', null],
  ['walmart', 'Walmart Global Tech', 'product', '#0071ce', null],
  ['flipkart', 'Flipkart', 'product', '#2874f0', null, { design: { name: 'Machine coding round', topics: ['Build a working mini system in 90 minutes', 'Clean classes and extensibility', 'Live extension of the requirements'] } }],
  ['intuit', 'Intuit', 'product', '#236cff', null],
  ['goldman-sachs', 'Goldman Sachs', 'finance', '#7399c6', [['Engineering Analyst', 'sde'], ['Operations Analyst', 'business'], ['Data Analyst', 'analyst'], ['Quant Strategist Analyst', 'analyst']]],
  ['jpmorgan', 'JPMorgan Chase', 'finance', '#5a4636', [['Software Engineer Program', 'sde'], ['Data Analyst', 'analyst'], ['Operations Analyst', 'business'], ['Infrastructure Engineer', 'cloud']]],
  ['morgan-stanley', 'Morgan Stanley', 'finance', '#1b3a6b', null],
  ['de-shaw', 'D. E. Shaw', 'finance', '#4b5563', [['Member of Technical Staff', 'sde'], ['Quality Assurance Engineer', 'qa'], ['Systems Engineer', 'cloud']]],
  ['paypal', 'PayPal', 'finance', '#003087', null],
  ['phonepe', 'PhonePe', 'finance', '#5f259f', null],
  ['razorpay', 'Razorpay', 'finance', '#3395ff', null],
  ['zomato', 'Zomato', 'product', '#e23744', null],
  ['swiggy', 'Swiggy', 'product', '#fc8019', null],
  ['cred', 'CRED', 'finance', '#2d2d2d', null],
  ['meesho', 'Meesho', 'product', '#9f2089', null],
  ['zoho', 'Zoho', 'startup', '#e42527', [['Member Technical Staff', 'sde'], ['Software Developer', 'sde'], ['Quality Assurance Engineer', 'qa'], ['Technical Support Engineer', 'support']], { oa: { sections: [['Aptitude and C output', 'Programme output and logic questions'], ['Basic programming', 'Several short coding problems'], ['Advanced programming', 'A larger application-style problem']] } }],
  ['freshworks', 'Freshworks', 'startup', '#25c16f', null],
  ['samsung-rnd', 'Samsung R&D', 'core', '#1428a0', [['Software Engineer', 'sde'], ['Embedded Software Engineer', 'embedded'], ['Test Engineer', 'qa']], { oa: { name: 'Samsung coding test', sections: [['Coding', 'One long problem in 3 hours, often graph or simulation based']] } }],
  ['qualcomm', 'Qualcomm', 'core', '#3253dc', null],
  ['intel', 'Intel', 'core', '#0068b5', null],
  ['cisco', 'Cisco', 'core', '#049fd9', [['Software Engineer', 'sde'], ['Network Engineer', 'cloud'], ['Test Engineer', 'qa'], ['Technical Support Engineer', 'support']]],
  ['texas-instruments', 'Texas Instruments', 'core', '#c8102e', null],
];

const MORE_SLUGS = new Set(MORE.map(([slug]) => slug));

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function build([slug, name, kind, color, roles, overrides = {}]) {
  const steps = TEMPLATES[kind].map((s) => (overrides[s.id] ? { ...s, ...overrides[s.id] } : s));
  const roleList = (roles ?? DEFAULT_ROLES[kind]).map(([roleName, type]) => ({ slug: slugify(roleName), name: roleName, type, typeLabel: ROLE_TYPES[type].label }));
  return { slug, name, kind, kindLabel: KINDS[kind], color, roles: roleList, steps };
}

/** Circle size on the tracks page: 4 = largest employers and campus recruiters, 1 = smaller companies. */
const SIZE = {
  tcs: 4, infosys: 4, accenture: 4, cognizant: 4, amazon: 4, microsoft: 4, google: 4, wipro: 4,
  capgemini: 3, hcltech: 3, 'tech-mahindra': 3, ibm: 3, deloitte: 3, oracle: 3, walmart: 3, 'samsung-rnd': 3,
  ltimindtree: 3, salesforce: 3, adobe: 3, flipkart: 3, 'goldman-sachs': 3, jpmorgan: 3, intel: 3, cisco: 3, qualcomm: 3,
  'morgan-stanley': 2, uber: 2, atlassian: 2, intuit: 2, paypal: 2, phonepe: 2, zoho: 2, 'texas-instruments': 2, swiggy: 2, zomato: 2,
  'de-shaw': 1, razorpay: 1, cred: 1, meesho: 1, freshworks: 1,
};

export const COMPANIES = [...LIST, ...MORE.map(([slug, name, kind, color]) => [slug, name, kind, color, null])].map(build).map((c) => ({ ...c, size: SIZE[c.slug] ?? (MORE_SLUGS.has(c.slug) ? 1 : 2) })).sort((a, b) => a.name.localeCompare(b.name));

/** The full process for one role at one company: the company's process, adjusted for the kind of role. */
export function roleProcess(company, role) {
  const t = ROLE_TYPES[role.type];
  if (role.type === 'sde' || (role.type === 'embedded' && company.kind === 'core')) {
    return company.steps.map((s) => (s.id === 'resume' ? { ...s, topics: [...t.skills.slice(0, 3).map((k) => `${k} on your resume`), ...s.topics.slice(0, 2)] } : s));
  }
  const out = [];
  let interviewDone = false;
  for (const s of company.steps) {
    if (s.id === 'resume') out.push({ ...s, topics: [...t.skills.slice(0, 3).map((k) => `${k} on your resume`), ...s.topics.slice(0, 2)] });
    else if (s.id === 'oa') {
      const sections = (s.sections ?? []).map((row) => (/coding|take-home|domain/i.test(row[0]) ? t.oaSection : row));
      out.push({ ...s, sections: sections.some((r) => r === t.oaSection) ? sections : [...sections, t.oaSection], mock: ['analyst', 'support', 'business'].includes(role.type) ? 'service' : s.mock, practice: ['analyst', 'support', 'business'].includes(role.type) ? s.practice?.filter(([to]) => !to.startsWith('/problems')) : s.practice });
    } else if (['tech', 'dsa', 'mc', 'design'].includes(s.id)) {
      if (!interviewDone) out.push({ ...s, id: 'role-interview', icon: 'Target', duration: s.duration, ...t.interview, tips: s.tips });
      interviewDone = true;
    } else out.push(s);
  }
  return out;
}

/** Job description used by the ATS check when none is pasted: per company kind (software roles). */
export const DEFAULT_JD = {
  service: 'Software engineer trainee. Skills: Java, Python, C++, SQL, DBMS, OOPs, data structures, problem solving, communication, teamwork, Agile, Git, HTML, CSS, JavaScript, cloud basics.',
  product: 'Software development engineer. Skills: data structures, algorithms, Java, C++, Python, system design, distributed systems, REST APIs, SQL, NoSQL, Git, testing, scalability, problem solving, ownership.',
  finance: 'Technology analyst. Skills: Java, C++, Python, SQL, data structures, algorithms, OOPs, multithreading, Linux, problem solving, communication, financial markets, probability.',
  startup: 'Software engineer. Skills: JavaScript, TypeScript, React, Node.js, Python, Go, REST APIs, PostgreSQL, MongoDB, Docker, AWS, Git, system design, ownership, shipping.',
  core: 'Engineer. Skills: C, C++, embedded systems, microcontrollers, operating systems, computer architecture, digital electronics, Verilog, Linux, networking, debugging, Python.',
};
