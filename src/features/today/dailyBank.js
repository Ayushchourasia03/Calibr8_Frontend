/*
 * Built-in daily question banks for aptitude and verbal (the backend has no bank for these yet),
 * plus a CS fallback used only when the study API cannot be reached.
 * Format: [question, options, correctIndex, explanation]. One question per bank per IST day.
 */

export const APTITUDE = [
  ['A 240 m long train passes a pole in 12 seconds. What is its speed in km/h?', ['60', '72', '80', '84'], 1, '240 / 12 = 20 m/s, and 20 × 18/5 = 72 km/h.'],
  ['What is 20% of 30% of 500?', ['15', '25', '30', '35'], 2, '30% of 500 = 150; 20% of 150 = 30.'],
  ['A finishes a job in 12 days and B in 18 days. How long do they take together?', ['6 days', '7.2 days', '7.5 days', '8 days'], 1, '1/12 + 1/18 = 5/36 per day, so 36/5 = 7.2 days.'],
  ['Simple interest on ₹5,000 at 8% a year for 3 years?', ['₹1,000', '₹1,200', '₹1,250', '₹1,300'], 1, '5000 × 8 × 3 / 100 = ₹1,200.'],
  ['Two numbers are in the ratio 3:5 and add up to 64. The larger one is:', ['24', '36', '40', '44'], 2, '64 / 8 = 8 per part; 5 × 8 = 40.'],
  ['The average of the first 10 natural numbers is:', ['5', '5.5', '6', '10'], 1, 'Sum is 55; 55 / 10 = 5.5.'],
  ['Bought for ₹400, sold for ₹460. Profit percentage?', ['12%', '15%', '16%', '18%'], 1, 'Profit 60 on 400 = 15%.'],
  ['Next in the series: 2, 6, 12, 20, 30, ?', ['40', '42', '44', '48'], 1, 'n(n+1): 6 × 7 = 42.'],
  ['Two fair coins are tossed. Probability of two heads?', ['1/2', '1/3', '1/4', '3/4'], 2, 'Only HH out of 4 equally likely outcomes.'],
  ['Angle between the hands of a clock at 3:15?', ['0°', '7.5°', '15°', '22.5°'], 1, 'The hour hand moves 0.5° a minute: 90 + 7.5 − 90 = 7.5°.'],
  ['LCM of 12, 18 and 30?', ['90', '120', '180', '360'], 2, '2² × 3² × 5 = 180.'],
  ['A number is increased by 25% and then decreased by 20%. Net change?', ['+5%', '0%', '−5%', '+2%'], 1, '1.25 × 0.8 = 1.00.'],
  ['Pipe A fills a tank in 10 h; pipe B empties it in 15 h. Both open: time to fill?', ['12 h', '20 h', '25 h', '30 h'], 3, '1/10 − 1/15 = 1/30 per hour.'],
  ['60 km/h for 2 h, then 40 km/h for 3 h. Average speed?', ['48 km/h', '50 km/h', '52 km/h', '45 km/h'], 0, 'Total 240 km in 5 h = 48 km/h.'],
  ['If CODE is written as DPEF, how is BOOK written?', ['CPPL', 'CNNL', 'DPPM', 'CPPK'], 0, 'Each letter shifts forward by one.'],
  ['Number of ways to arrange the letters of LEVEL:', ['30', '60', '120', '20'], 0, '5! / (2! × 2!) = 30.'],
  ['Compound interest on ₹10,000 at 10% for 2 years?', ['₹2,000', '₹2,100', '₹2,200', '₹2,010'], 1, '10000 × 1.21 − 10000 = ₹2,100.'],
  ['A is twice as old as B. Ten years ago A was three times as old as B. B’s age now?', ['10', '15', '20', '25'], 2, '2B − 10 = 3(B − 10), so B = 20.'],
  ['Odd one out: 3, 5, 7, 9, 11', ['3', '5', '9', '11'], 2, '9 is the only non-prime.'],
  ['15 workers finish a job in 20 days. How long for 25 workers?', ['10 days', '12 days', '14 days', '15 days'], 1, '15 × 20 / 25 = 12.'],
  ['Sum of the interior angles of a hexagon?', ['540°', '720°', '900°', '1080°'], 1, '(6 − 2) × 180 = 720°.'],
  ['A boat goes 10 km/h in still water; the stream flows at 2 km/h. Time for 36 km downstream?', ['3 h', '3.6 h', '4 h', '4.5 h'], 0, 'Downstream speed 12 km/h; 36 / 12 = 3 h.'],
  ['1/8 as a percentage is:', ['8%', '12.5%', '15%', '18%'], 1, '1/8 = 0.125.'],
  ['Next in the series: 1, 4, 9, 16, 25, ?', ['30', '35', '36', '49'], 2, 'Squares: 6² = 36.'],
  ['Pointing to a man, Riya says: “He is the son of my mother’s only brother.” He is Riya’s:', ['Brother', 'Uncle', 'Cousin', 'Nephew'], 2, 'Her maternal uncle’s son is her cousin.'],
  ['A card is drawn from a standard deck. Probability it is a king?', ['1/4', '1/13', '1/26', '4/13'], 1, '4 kings out of 52.'],
  ['Marked price ₹800 with a 15% discount. Selling price?', ['₹640', '₹660', '₹680', '₹700'], 2, '800 × 0.85 = ₹680.'],
  ['HCF of two numbers is 6 and LCM is 72. One number is 18. The other is:', ['12', '24', '36', '48'], 1, 'Product = HCF × LCM = 432; 432 / 18 = 24.'],
  ['All cats are animals. Some animals are dogs. Does “Some cats are dogs” follow?', ['Definitely true', 'Definitely false', 'Does not follow', 'Only if all dogs are cats'], 2, 'The dogs among animals need not overlap with cats.'],
  ['2 kg of tea at ₹200/kg is mixed with 3 kg at ₹300/kg. Price of the mix per kg?', ['₹240', '₹250', '₹260', '₹270'], 2, '(400 + 900) / 5 = ₹260.'],
];

export const VERBAL = [
  ['Synonym of “meticulous”:', ['Careless', 'Careful', 'Quick', 'Brave'], 1, 'Meticulous means showing great attention to detail.'],
  ['Antonym of “abundant”:', ['Plentiful', 'Scarce', 'Large', 'Rich'], 1, 'Abundant means plentiful; scarce is its opposite.'],
  ['“Neither of the answers ___ correct.”', ['are', 'is', 'were', 'be'], 1, '“Neither” takes a singular verb.'],
  ['One word for a person who speaks many languages:', ['Linguist', 'Polyglot', 'Bilingual', 'Orator'], 1, 'A linguist studies language; a polyglot speaks many.'],
  ['Correctly spelled:', ['Acommodate', 'Accomodate', 'Accommodate', 'Acomodate'], 2, 'Double c, double m.'],
  ['“Break the ice” means:', ['Start a conversation in an awkward situation', 'Cause trouble', 'Cool down', 'Win easily'], 0, 'It means easing initial tension.'],
  ['Synonym of “candid”:', ['Secretive', 'Frank', 'Polite', 'Shy'], 1, 'Candid means open and honest.'],
  ['Antonym of “transparent”:', ['Clear', 'Opaque', 'Thin', 'Bright'], 1, 'Opaque lets no light through.'],
  ['“She is good ___ mathematics.”', ['in', 'at', 'on', 'with'], 1, 'Good at a subject or skill.'],
  ['“If I ___ you, I would accept the offer.”', ['was', 'were', 'am', 'be'], 1, 'Subjunctive mood uses “were”.'],
  ['One word for the fear of heights:', ['Claustrophobia', 'Hydrophobia', 'Acrophobia', 'Agoraphobia'], 2, 'Acro- means height.'],
  ['Synonym of “ephemeral”:', ['Eternal', 'Short-lived', 'Ancient', 'Fragile'], 1, 'Ephemeral means lasting a very short time.'],
  ['Antonym of “benevolent”:', ['Kind', 'Generous', 'Malevolent', 'Humble'], 2, 'Benevolent means well-meaning; malevolent wishes harm.'],
  ['Find the error: “He don’t like coffee.”', ['He', 'don’t', 'like', 'coffee'], 1, 'Third person singular: “doesn’t”.'],
  ['“A blessing in disguise” means:', ['Something good that first seemed bad', 'A hidden enemy', 'A lucky charm', 'A secret gift'], 0, 'An apparent misfortune that turns out well.'],
  ['“The committee ___ reached a decision.”', ['have', 'has', 'are', 'were'], 1, 'A collective noun acting as one unit takes a singular verb.'],
  ['Synonym of “lucid”:', ['Confusing', 'Clear', 'Bright', 'Lazy'], 1, 'Lucid means easy to understand.'],
  ['Correctly spelled:', ['Neccessary', 'Necesary', 'Necessary', 'Neccesary'], 2, 'One c, double s.'],
  ['One word for a speech given without preparation:', ['Eulogy', 'Extempore', 'Monologue', 'Soliloquy'], 1, 'Extempore means unprepared.'],
  ['Antonym of “frugal”:', ['Thrifty', 'Extravagant', 'Careful', 'Simple'], 1, 'Frugal means sparing with money.'],
  ['“He is ___ honest man.”', ['a', 'an', 'the', 'no article'], 1, '“Honest” starts with a vowel sound.'],
  ['Synonym of “diligent”:', ['Lazy', 'Hard-working', 'Intelligent', 'Careless'], 1, 'Diligent means showing steady effort.'],
  ['“Hit the nail on the head” means:', ['Be exactly right', 'Hurt oneself', 'Work hard', 'Get angry'], 0, 'To describe something precisely.'],
  ['“She has been working here ___ 2019.”', ['for', 'from', 'since', 'by'], 2, '“Since” with a point in time.'],
  ['Antonym of “obscure”:', ['Hidden', 'Vague', 'Well-known', 'Dark'], 2, 'Obscure means not well known.'],
  ['Synonym of “resilient”:', ['Fragile', 'Quick to recover', 'Stubborn', 'Rigid'], 1, 'Resilient means recovering quickly from difficulty.'],
  ['One word for government by the people:', ['Monarchy', 'Democracy', 'Autocracy', 'Oligarchy'], 1, 'Demos (people) + kratos (rule).'],
  ['Which sentence is correct?', ['Each of the students have a book.', 'Each of the students has a book.', 'Each of the student has a book.', 'Each of students have books.'], 1, '“Each” takes a singular verb, with a plural noun after “of the”.'],
  ['Pen : Write :: Knife : ?', ['Sharp', 'Cut', 'Kitchen', 'Steel'], 1, 'Tool to its function.'],
  ['“Once in a blue moon” means:', ['Very rarely', 'Every month', 'At night', 'Never'], 0, 'It describes something that seldom happens.'],
];

export const CS_FALLBACK = [
  ['Which data structure works on Last In, First Out?', ['Queue', 'Stack', 'Heap', 'Tree'], 1, 'A stack pops the most recently pushed item.'],
  ['Which OSI layer handles routing between networks?', ['Data link', 'Network', 'Transport', 'Session'], 1, 'Routing by IP address happens at layer 3.'],
  ['Which normal form removes partial dependencies?', ['1NF', '2NF', '3NF', 'BCNF'], 1, '2NF requires full dependency on the whole key.'],
  ['Which scheduling algorithm can starve long processes?', ['Round robin', 'FCFS', 'Shortest job first', 'None of these'], 2, 'Short jobs keep jumping ahead of long ones.'],
  ['Default port for HTTPS?', ['80', '8080', '443', '21'], 2, 'HTTP uses 80; HTTPS uses 443.'],
  ['Same method name, different parameters, in one class is called:', ['Overriding', 'Overloading', 'Encapsulation', 'Abstraction'], 1, 'Overloading is resolved at compile time.'],
  ['In ACID, the “I” stands for:', ['Integrity', 'Isolation', 'Indexing', 'Immutability'], 1, 'Concurrent transactions do not see each other’s partial work.'],
  ['Which is NOT one of the four conditions for deadlock?', ['Mutual exclusion', 'Hold and wait', 'Preemption', 'Circular wait'], 2, 'The condition is no preemption.'],
  ['Which transport protocol is connectionless?', ['TCP', 'UDP', 'HTTP', 'FTP'], 1, 'UDP sends datagrams without a handshake.'],
  ['Which SQL clause filters groups after aggregation?', ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], 1, 'WHERE filters rows before grouping; HAVING after.'],
];

/** IST calendar date (YYYY-MM-DD) and a day number used to rotate the banks. */
export function istDay(now = new Date()) {
  const date = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return { date, n: Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) };
}

export const pick = (bank, n, salt = 0) => bank[(n + salt) % bank.length];
