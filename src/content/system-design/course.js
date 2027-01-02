/*
 * The system design course: its parts and lessons, in reading order.
 * Every lesson is the Markdown file with the same name beside this one (format: src/lib/lesson.js).
 *
 * To add its video, put the address into the last argument of `video`. A file in public/videos, a file on
 * our own storage and a YouTube link all work. While it is empty the lesson says "Video coming soon".
 */
const video = (title, about, src = '') => ({ title, about, src });
const lesson = (slug, name, blurb, clip) => ({ slug, name, blurb, video: clip });

export const DESIGN_PARTS = [
  {
    id: 'zero', name: 'From zero', note: 'No earlier knowledge needed', color: '#34d399', icon: 'Sparkles',
    lessons: [
      lesson('what-is-system-design', 'What system design is', 'Client, server, database, and the words every later lesson uses', video('Your first system', 'A tea stall, a website, and why both break in the same way.')),
      lesson('one-request', 'The life of one request', 'From pressing Enter to a page on the screen: DNS, TCP, TLS and HTTP', video('What happens when you press Enter', 'One request followed across the world and back.')),
      lesson('zero-to-millions', 'From one server to millions of users', 'One small site grows step by step, and every new part has a reason', video('One server to ten million users', 'The same drawing, growing one problem at a time.')),
      lesson('estimation', 'Numbers on the back of an envelope', 'Requests per second, storage and memory, worked out in two minutes', video('Estimate anything in two minutes', 'Three sums you can do for every question.')),
    ],
  },
  {
    id: 'blocks', name: 'Building blocks', note: 'The parts every design is made of', color: '#38bdf8', icon: 'Box',
    lessons: [
      lesson('load-balancing', 'Load balancers', 'Sharing work between servers, and noticing when one dies', video('Who gets the next request?', 'Four ways to share work, and what a health check does.')),
      lesson('caching', 'Caching', 'Keeping answers close, and the trouble that comes with it', video('The fastest query is the one you skip', 'Hits, misses, expiry and three classic failures.')),
      lesson('cdn-and-files', 'Files, photos and CDNs', 'Where big files live and how they reach a phone quickly', video('Why a photo never touches your server', 'Object storage, direct uploads and edge servers.')),
      lesson('databases', 'Choosing a database', 'Tables, documents, keys and graphs, and what an index really does', video('SQL or NoSQL?', 'Five kinds of database and one honest way to choose.')),
      lesson('replication', 'Copies of the data', 'Replicas, lag, failover, and who is allowed to write', video('One leader, many copies', 'Reading from copies, and the night the leader dies.')),
      lesson('sharding', 'Splitting the data', 'Shard keys, hot shards and consistent hashing', video('When one database is not enough', 'Good and bad keys, and the ring that saves your weekend.')),
      lesson('queues', 'Queues and events', 'Answer now, work later: messages, topics, retries and order', video('Do it later, but do it', 'A queue, a worker, and a message that arrives twice.')),
      lesson('apis', 'APIs and live updates', 'REST, GraphQL, gRPC, pages, log-in and WebSockets', video('A good contract', 'Designing five endpoints, and pushing data to a phone.')),
    ],
  },
  {
    id: 'hard', name: 'The hard parts', note: 'What goes wrong, and what you do about it', color: '#a78bfa', icon: 'ShieldCheck',
    lessons: [
      lesson('consistency', 'Consistency and the CAP theorem', 'What people may see while copies disagree', video('Two shops, one last item', 'CAP explained with a cut phone line.')),
      lesson('distributed-transactions', 'One action, many services', 'Sagas, two-phase commit and the outbox', video('Paid, but no ticket', 'Undoing a half-finished order without losing money.')),
      lesson('reliability', 'Staying up when things break', 'Timeouts, retries, circuit breakers and plans for a bad day', video('How one slow service stops ten others', 'A failure that spreads, and five ways to stop it.')),
      lesson('services', 'One program or many services', 'Monoliths, microservices, and where to cut', video('Do not start with microservices', 'When splitting helps, and what it costs.')),
      lesson('observability', 'Seeing what production does', 'Metrics, logs, traces, alerts and safe releases', video('It is slow. Where?', 'One slow request, found in three minutes.')),
    ],
  },
  {
    id: 'interview', name: 'The interview', note: 'How to turn knowledge into an answer', color: '#fb7185', icon: 'Users',
    lessons: [
      lesson('interview', 'Forty-five minutes, step by step', 'A plan for the whole interview, with sentences you can use', video('A full mock interview', 'The same question answered badly, then well.')),
      lesson('mini-cases', 'Twelve small cases', 'Short production mysteries to solve before the big designs', video('Be the engineer on call', 'Three of the cases, solved out loud.')),
    ],
  },
  {
    id: 'cases-1', name: 'Case studies, set one', note: 'Seven designs asked again and again', color: '#f59e0b', icon: 'Puzzle',
    lessons: [
      lesson('url-shortener', 'URL shortener', 'Like Bitly: short codes, fast redirects and honest counts', video('Design a URL shortener', 'The classic first question, in twenty minutes.')),
      lesson('rate-limiter', 'Rate limiter', 'Stopping one user from taking everything', video('Design a rate limiter', 'Token bucket, and two servers that must agree.')),
      lesson('unique-ids', 'Unique ID generator', 'Numbers that never repeat, made on many machines at once', video('Design an ID generator', 'Sixty-four bits, and what each group is for.')),
      lesson('leaderboard', 'Live leaderboard', 'Ranking millions of players while the scores move', video('Design a leaderboard', 'Why ORDER BY dies, and what replaces it.')),
      lesson('notifications', 'Notification service', 'Push, SMS and email that arrive once, and only when wanted', video('Design a notification service', 'One OTP, five crore offers, and who goes first.')),
      lesson('autocomplete', 'Search suggestions', 'Ten guesses after every letter, in under 100 milliseconds', video('Design search suggestions', 'A tree of letters with the answers stored inside.')),
      lesson('news-feed', 'News feed', 'Like Instagram: posts from people you follow, the newest first', video('Design a news feed', 'Push, pull, and the celebrity problem.')),
    ],
  },
  {
    id: 'cases-2', name: 'Case studies, set two', note: 'Nine larger systems, one hard idea in each', color: '#22d3ee', icon: 'Layers',
    lessons: [
      lesson('chat', 'Chat app', 'Like WhatsApp: live delivery, ticks, groups and people who are offline', video('Design a chat app', 'Two phones, a thousand socket servers, one message.')),
      lesson('ticket-booking', 'Ticket booking', 'Like BookMyShow: one seat, two people, one second', video('Design ticket booking', 'Holding a seat, and a fair queue for the rush.')),
      lesson('file-sync', 'File storage and sync', 'Like Google Drive: big files, many devices, edits at the same time', video('Design Google Drive', 'Blocks, versions and the conflicted copy.')),
      lesson('video-streaming', 'Video and live cricket', 'Like YouTube and Hotstar: uploads, qualities and a sudden crore of viewers', video('Design video streaming', 'From an upload to a smooth match on a slow network.')),
      lesson('ride-hailing', 'Ride hailing', 'Like Ola and Uber: finding the nearest driver among lakhs that move', video('Design ride hailing', 'Squares on a map, and one driver for one rider.')),
      lesson('payments', 'Payments and wallets', 'Like UPI: money that is never lost, doubled or half sent', video('Design a payment system', 'A ledger, an idempotency key, and the word pending.')),
      lesson('web-crawler', 'Web crawler', 'Reading billions of pages politely, each of them once', video('Design a web crawler', 'A queue that is fair, and a filter that forgets nothing.')),
      lesson('online-judge', 'Online code judge', 'Like the one you use here: running code you cannot trust', video('Design an online judge', 'A sandbox, a queue, and ten thousand contest entries.')),
      lesson('key-value-store', 'Key-value store', 'Like DynamoDB: everything from the course in one design', video('Design a key-value store', 'Rings, quorums and repair, put together.')),
    ],
  },
];

export const DESIGN_LESSONS = DESIGN_PARTS.flatMap((p, i) => p.lessons.map((l) => ({ ...l, part: p, partNumber: i + 1 })));
export const CASE_STUDIES = DESIGN_LESSONS.filter((l) => l.part.id.startsWith('cases')).length;
export const DESIGN_ABOUT = `${DESIGN_LESSONS.length} lessons from your first server to ${CASE_STUDIES} complete designs.`;

/** Addresses of the earlier, shorter lessons, and the lesson that covers each of them now. */
export const DESIGN_MOVED = {
  'foundations-and-framework': 'what-is-system-design',
  'networking-and-api-gateways': 'one-request',
  'vertical-vs-horizontal-scaling': 'zero-to-millions',
  'back-of-the-envelope-calculations': 'estimation',
  'load-balancing-and-reverse-proxies': 'load-balancing',
  'load-balancing-algorithms-and-autoscaling': 'load-balancing',
  'caching-strategies-and-eviction': 'caching',
  'caching-strategies-and-invalidation': 'caching',
  'cdn-object-storage-and-search': 'cdn-and-files',
  'sql-vs-nosql-and-cap-theorem': 'databases',
  'replication-and-sharding': 'replication',
  'sql-vs-nosql-and-sharding': 'sharding',
  'message-queues-and-event-driven-architecture': 'queues',
  'kafka-rabbitmq-and-event-streaming': 'queues',
  'rest-graphql-grpc-and-auth': 'apis',
  'cap-theorem-and-consensus': 'consistency',
  'sagas-two-phase-commit-and-outbox': 'distributed-transactions',
  'resilience-patterns-and-rate-limiting': 'reliability',
  'monoliths-microservices-and-event-driven': 'services',
  'observability-metrics-tracing-and-deployments': 'observability',
  'interview-mastery-and-tradeoffs': 'interview',
  'designing-a-url-shortener-tinyurl': 'url-shortener',
  'case-study-url-shortener-and-rate-limiter': 'url-shortener',
  'designing-a-rate-limiter': 'rate-limiter',
};
