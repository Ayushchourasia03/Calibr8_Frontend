## Everything fails, all the time

With one server, a broken disk is a bad day. With a thousand servers a disk breaks every week. At that size failure is not an accident, it is weather. You do not prevent rain. You build a roof.

So reliability is not "nothing breaks". It is: **when something breaks, people hardly notice.** Three questions for every box in your drawing:

1. What happens if it is **gone**?
2. What happens if it is **slow**?
3. What happens if it comes **back**?

The second is the most dangerous and the one most often forgotten.

## How one slow part stops ten others

```diagram
col u:client Users
col web:server Web servers
col o:service Orders ; r:service Reviews
col d:data Orders data ; x:data Reviews data
u > web
web > o > d
web > r > x
step u web o d : The product page needs orders and reviews. Everything is quick.
step web r x : Now the reviews database becomes slow. Each request for reviews takes 30 seconds instead of 30 ms.
step u web : The web servers wait. Each waiting request holds a thread. After a minute all 200 threads of every server wait for reviews.
step web o : Nobody can order any more, although the order service is perfectly healthy. A small extra has stopped the shop.
```

This is a **cascading failure**. A dead service gives an error at once, and that is almost a kindness. A slow one eats its callers from the inside.

## Tool 1: timeouts

Never wait for ever. Every call over a network gets a limit.

- Choose it from measurements: a little above the normal p99. If 99% of answers come within 200 ms, 500 ms is a fair limit.
- The limits shrink on the way down. If the user waits 3 seconds at most, the service behind can have 1 second, and its database 300 ms.
- Many libraries have **no** limit by default. This single line of configuration has caused more outages than most bugs.

## Tool 2: retries, but politely

Many errors are gone a moment later, so trying again helps. Done badly it is a weapon: a service is weak, all clients repeat three times, and it gets four times the load at its worst moment. This is a **retry storm**.

Rules for good retries:

1. Only for things that are **safe to repeat**.
2. Only for errors that can pass: a timeout, a `503`. Not for `400`, which will be just as wrong the next time.
3. **Growing pauses**: 1, 2, 4, 8 seconds.
4. With **jitter**, a random part. Otherwise ten thousand clients all come back at the same second.
5. In **one** place only. If three layers each try three times, one click becomes 27 calls.
6. With a **budget**: at most 10% of the traffic may be repeats.

```steps
second0: *9 / second1: *9 / second2: 0 / second3: *9 | | **Without jitter.** Nine clients fail together, and come back together, again and again. Each wave knocks the service over.
second0: *9 / second1: 3 / second2: 3 / second3: 3 | | **With jitter.** The same nine tries are spread over three seconds. The service gets time to breathe and answers them all.
```

## Tool 3: the circuit breaker

The fuse in your house cuts the current when something is wrong, before the cable burns. A **circuit breaker** does this for calls.

| State | What it does | Changes when |
|---|---|---|
| Closed | Lets everything through and counts errors | Half of the last 20 calls failed: open |
| Open | Refuses at once, without calling | 30 seconds have passed: half open |
| Half open | Lets a few test calls through | They work: closed. They fail: open again |

Two are helped: the caller gets a quick answer and does not wait, and the weak service gets peace to recover.

## Tool 4: bulkheads and giving up gracefully

Ships have separate chambers, so one hole does not sink them. Do the same: give reviews at most 20 of the 200 threads. When reviews hang, 180 remain for orders.

Then decide for each part what the page shows **without** it:

| Missing | Show instead |
|---|---|
| Reviews | The page without reviews |
| Personal suggestions | The most popular items |
| Exact delivery time | "3 to 5 days" |
| Payment | Nothing can replace it: say so honestly |

This is **graceful degradation**. In an interview, divide the system into "must" and "nice to have" and say which parts may go missing.

## Tool 5: refuse in time

A server that can answer 1,000 requests a second and gets 3,000 answers **none** of them in time. One that refuses 2,000 at once with `503` or `429` serves 1,000 people well. Refusing is not rude, it is rescue. This is **load shedding**, and it knows priorities: a payment goes before a suggestion.

If you control who sends, slow them down at the source. That is called **backpressure**.

## Two of everything, in different places

A single point of failure is a part that stops everything when it stops. Look for them with a finger on the drawing: cover one box after the other and ask "what now?"

| Level | Protects against | Costs |
|---|---|---|
| Two servers | A broken machine | Little |
| Two zones (buildings) | Fire, power cut | A little delay, double machines |
| Two regions (cities) | A flood, a big network problem | The hard questions about data |

With two regions you choose between **active-passive** (the second waits; switching takes minutes, and was hopefully practised) and **active-active** (both work; quick, and you must solve conflicts).

Two terms that go with it: **RPO**, how much data you may lose (the last 5 minutes?), and **RTO**, how long you may be away (one hour?). Ask the business for these numbers. They decide the price.

```story
One command, too many servers
On 28 February 2017 an engineer at Amazon wanted to take a few servers of the S3 storage in Virginia out of service, following a written guide. One part of the command was mistyped, and far more servers were removed than intended.
Important parts of S3 had to be restarted completely. That had not been done for years, and took hours, as the system had grown so much since. Countless websites that kept their pictures or files there were broken, and even Amazon's own status page could not show the trouble, because it depended on S3.
Three lessons: a tool must refuse to remove too much at once. Practise a full restart. And do not let your fire alarm run on the electricity of the house that burns.
Source: Amazon Web Services, summary of the S3 disruption | https://aws.amazon.com/message/41926/
```

## Practise the bad day

- **Restore a backup** every month, and measure how long it takes.
- **Switch off** a server on purpose during working hours. Netflix made this famous as **chaos engineering**.
- **Write a runbook**: if this alarm rings, look here first, then do that. At 3 in the morning nobody thinks clearly.
- After an incident write down what happened **without looking for a guilty person**. People who fear blame hide the facts you need.

```case
The birthday that never ended
A chat app showed a cake on people's birthdays. The birthday service was a side project of two interns. One evening its disk was full, and it no longer answered. The start screen waited for it, without a timeout. For 50 minutes nobody in the country could open their chats.
The repair was one line: a limit of 100 ms, and no cake if it is exceeded.
Your system is only as reliable as the least important service that you wait for.
```

```think
Q: The app shows "3 seconds, then an error" when the payment provider is slow. Somebody suggests three automatic retries. What do you think?
A: Careful. First, paying is **not safe to repeat** unless every try carries the same idempotency key. Second, if the provider is slow because it is overloaded, retries make it worse. Third, the user would wait up to 12 seconds.

Better: one try with a sensible limit, then the state "pending". A worker asks the provider for the status in the background, with growing pauses. If the provider keeps failing, a circuit breaker opens and the app offers another way to pay.
```

```think
Q: After an outage of ten minutes your service is back, and it dies again within seconds. Why, and what do you do?
A: Everybody was waiting. Apps reconnect together, queues are full, caches are empty. The first minute after an outage can bring **ten times** the normal load. This is the **thundering herd**.

Let traffic in gradually: 10%, then 30%, then all. Refuse the rest politely at the load balancer. Clients should have random pauses before they reconnect. Fill the caches before you open the doors, and work through old queue messages slowly, or drop those that no longer matter.
```

```quiz
Q: Which is usually more dangerous for the services that call it?
- [ ] A service that gives an error at once
- [x] A service that answers after 30 seconds
- [ ] A service that is switched off
Why: Waiting calls hold threads and connections until the callers have none left.
Q: What is jitter for?
- [x] It spreads the repeats, so that not all clients return in the same moment
- [ ] It makes retries faster
- [ ] It hides errors from the user
Why: Equal pauses keep clients in step. A random part breaks the wave.
Q: The circuit breaker is open. What happens to a call?
- [ ] It waits until the service is healthy
- [ ] It is sent three times
- [x] It is refused at once
Why: The caller can react immediately, and the weak service gets a rest.
Q: A server can do 1,000 requests a second and gets 3,000. What serves the most people?
- [ ] Accept all of them
- [x] Refuse about 2,000 quickly and answer the rest well
- [ ] Make the timeout longer
Why: With all 3,000 inside, everyone waits too long and nobody gets a useful answer.
```
