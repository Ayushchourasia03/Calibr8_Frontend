## Start with a tea stall

Ravi sells tea outside a college. He takes the order, makes the tea and takes the money. With ten customers an hour this works perfectly.

Then the college opens a second building. Now forty people stand in front of Ravi at 11 o'clock. What can he do?

- Buy a bigger stove, so he makes tea faster.
- Hire a second person, so two orders are made at once.
- Make a big flask of tea at 10:45, so most orders are only poured.
- Take the orders on a slip and call out names, so nobody blocks the counter.

Without using a computer, Ravi has met four ideas of this course: **scaling up**, **scaling out**, **caching** and **queues**. System design is the same kind of thinking, done for software: choosing the parts of a system and how they work together, so that it keeps its promises when many people use it and when something breaks.

**The sentence to remember:** system design is deciding which parts you need, how they talk, and what happens when one of them fails.

## The three parts every app has

Open any app. Behind the screen there are almost always these three.

```diagram
col phone:client Client
col app:server Server
col db:data Database
phone > app > db
step phone app : The **client** is what the person holds: a phone app or a browser. It shows things and asks for things.
step app db : The **server** is a program on a computer that is always on. It checks who is asking, applies the rules, and looks up what it needs.
step db app phone : The **database** keeps the facts safe, even when the power goes. The answer travels back the same way.
```

Why not let the phone talk to the database directly? Because the phone is in the hands of a stranger. Anyone could change the app on it and ask for somebody else's marks, or set their own balance to one crore. Rules must be checked in a place that you control. That place is the server.

## What it must do, and how well

Every design starts with two lists.

**Functional requirements** say what the system does. For a food app: search for restaurants, place an order, follow the delivery.

**Non-functional requirements** say how well it does it. They are the reason two apps with the same features can look completely different inside.

| Word | The question it answers | Example |
|---|---|---|
| Latency | How long does one person wait? | The menu opens in 200 ms |
| Throughput | How much work per second in total? | 5,000 orders a second |
| Availability | How often is it up? | 99.9% of the time |
| Durability | Can saved data get lost? | A paid order never disappears |
| Consistency | Does everybody see the same? | One seat is never sold twice |
| Scalability | What if ten times more people come? | Add machines, change no code |

Latency and throughput sound alike but are different. A bus is slow for one person and moves many. A motorbike is fast for one person and moves few. A good design says which of the two matters here.

## Averages lie

Suppose 99 requests take 50 ms and one takes 5 seconds. The average is about 100 ms, which sounds fine. But one person in a hundred waited five seconds, and if a page makes 30 requests, about one page in four contains such a slow one.

That is why engineers talk about **percentiles**:

- **p50** (the median): half of all requests are faster than this.
- **p95**: 95 of 100 are faster.
- **p99**: 99 of 100 are faster. This is where the unhappy users live.

In an interview say "p99 under 300 ms", not "fast". It shows that you know what you are promising.

## Counting the nines

Availability is written as a percentage, and each extra nine is ten times harder than the last.

| Availability | Down per year | Down per month |
|---|---|---|
| 99% | 3.65 days | 7.3 hours |
| 99.9% | 8.8 hours | 44 minutes |
| 99.99% | 53 minutes | 4.4 minutes |
| 99.999% | 5.3 minutes | 26 seconds |

With 99.99%, a person cannot wake up, open a laptop and repair things in time. The system has to repair itself.

Parts that depend on each other multiply. If a page needs three services and each is up 99.9% of the time, the page is up `0.999 × 0.999 × 0.999`, which is 99.7%. Two servers that can replace each other work the other way: if each is down 1% of the time, independently, both are down together only 0.01% of the time. Chains make a system weaker, spares make it stronger.

## High-level and low-level design

Interviews use two names, and it helps to ask which one is meant.

| | High-level design (HLD) | Low-level design (LLD) |
|---|---|---|
| Looks at | Services, databases, queues, traffic | Classes, methods, patterns |
| Typical task | Design WhatsApp | Design a parking lot |
| You draw | Boxes and arrows | Classes and their relations |
| You argue about | Scale, failure, cost | Clean code, extension, locking |

This course is about high-level design. The first rounds for freshers often mix a little of both.

```case
The result website on result day
For 364 days a university's result page has 200 visitors a day. On the day of the results, three lakh students press refresh at 10:00.
Nobody made a mistake in the code. It gives the right marks. But the one server can answer 300 requests a second, and 20,000 arrive. Requests wait, time out, and the students press refresh again, which makes the line longer.
The functional requirement was met. The non-functional one, "three lakh people in ten minutes", was never written down. Most famous outages start with a sentence that nobody said out loud.
```

## There is no perfect design

Every choice buys one thing and costs another.

- A copy of the data near the user is fast, and may be old.
- Waiting until three machines have saved a payment is safe, and slower.
- Ten small services let ten teams work alone, and now there are ten things that can fail.

So "which one is best?" is the wrong question. Ask "**best for what?**". A chat app may show "last seen" a few seconds late. A bank may not show a balance that is wrong. The same engineer chooses differently for each, and can say why.

```think
Q: A cricket score app and a bank app both show a number that changes. Where would you accept a number that is five seconds old, and where not?
A: **The score** can be five seconds old. Nobody loses anything, and the saving is huge: one answer can be kept and given to a crore of people.

**The balance** can also be a little old on the home screen, as long as it says so. But the moment money is *spent*, the check must use the true number, or the same 500 rupees can be spent twice.

Notice that the line does not run between two apps. It runs between *showing* a number and *deciding* with it.
```

```think
Q: Your friend says: "Our app has 100% availability, it has never been down." What do you ask?
A: How do you measure it, and since when? An app with no monitoring is often "never down" because nobody noticed.

Also ask from where it is measured. The server can be fine while people on one mobile network cannot reach it. What counts is what the user sees.
```

```quiz
Q: A page needs four services, one after the other, and each is up 99.9% of the time. What is the best availability the page can have?
- [ ] 99.9%, as they are all equally good
- [x] About 99.6%
- [ ] 99.99%, as four services are safer than one
Why: They form a chain, so the chances multiply: 0.999 four times is about 0.996.
Q: Why must a price be checked on the server and not in the phone app?
- [ ] The phone is too slow for it
- [ ] The server has a better screen
- [x] Anyone can change what their own phone sends
Why: The phone belongs to the user. Whatever it sends is a request, not a fact.
Q: Which sentence is a non-functional requirement?
- [x] Search answers within 300 ms for 99 of 100 people
- [ ] A user can save a restaurant as a favourite
- [ ] A user can cancel an order
Why: It says how well the system does something. The other two say what it does.
Q: p99 latency is 2 seconds and p50 is 60 ms. What does that tell you?
- [ ] The system is broken for everybody
- [x] Most people are fine, and one in a hundred waits 2 seconds or more
- [ ] The average is 2 seconds
Why: Half of the requests are faster than 60 ms. The slowest hundredth is where to look next.
```
