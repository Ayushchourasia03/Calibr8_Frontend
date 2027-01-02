## "It is slow." Where?

On your laptop you find a mistake with a print statement. In production there are forty machines, a thousand requests a second, and the customer who complains is called "somebody". You need to be able to ask the running system questions. That ability is **observability**, and it has three kinds of data.

| Kind | Looks like | Answers |
|---|---|---|
| **Metrics** | Numbers over time | Is something wrong? Since when? |
| **Traces** | The path of one request with times | Where is it wrong? |
| **Logs** | One line for each event | Why is it wrong? |

Use them in this order: the metric rings the bell, the trace shows the room, the log tells the story.

## Four numbers for every service

If you can only watch four things, watch these, the **four golden signals**:

1. **Latency**: how long answers take, as p50, p95 and p99. Measure failed requests separately, since an error after 2 ms makes your average look wonderful.
2. **Traffic**: how many requests a second.
3. **Errors**: what share fails.
4. **Saturation**: how full is it? Processor, memory, threads, and above all the length of queues.

Then add two or three numbers of the **business**: orders per minute, log-ins per minute. If orders per minute fall to zero while all machines are green, believe the orders.

## Following one request

A trace gives every request an ID at the door. Each service passes it on and notes when it began and ended.

```diagram
col g:balance Gateway, 2,140 ms
col o:service Orders, 2,130 ms
col p:service Prices, 20 ms ; s:service Stock, 2,060 ms
col d:data Stock data, 2,050 ms
g > o
o > p
o > s > d
step g o : A customer waited 2.1 seconds. The trace with her ID shows each part and its time.
step o p : Prices needed only 20 ms. Not guilty.
step o s d : Stock needed 2,060 ms, and nearly all of it was one query in its database. Three minutes, and you know where to look.
```

Without the shared ID you would have four logs of four services, each saying "something was slow around noon".

Keeping every trace is too much. Keep all that failed or were slow, and one in a hundred of the others.

## Logs that can be searched

"Error in payment!!!" helps nobody. Write logs as fields, so a machine can filter them:

`level=error event=payment_failed order=812 user=77 provider=bank_a code=TIMEOUT ms=3004 trace=8f3a`

Now "all timeouts of bank A since 10 o'clock" is one question. Three rules:

- **Never** write passwords, card numbers, OTPs or tokens into a log. Many people read logs, and they live long.
- Use levels, and mean them. If nobody has to act on it, it is not an error.
- Send them away from the machine at once. The log of a dead server is exactly the one you want.

## Promises with numbers

Three abbreviations that sound alike:

| Name | Meaning | Example |
|---|---|---|
| **SLI** | What you measure | Share of searches answered within 300 ms |
| **SLO** | What you aim for | 99.9% over 30 days |
| **SLA** | What you promised a customer, with a penalty | 99.5%, or money back |

Out of 99.9% comes a useful idea: the **error budget**. 0.1% of 30 days is 43 minutes. As long as there is budget left, release boldly. When it is used up, stop new features and repair. This ends the old fight between "faster!" and "safer!" with a number.

## Alarms that deserve the night

Every alarm wakes a person. Too many, and people switch them off in their heads.

- Ring for what **users feel**: errors, slowness, no orders. Not for "processor at 85%", which may be perfectly healthy.
- Every alarm must need an **action**. If the answer is always "wait, it goes away", delete it.
- Ring by **speed**: "at this rate the error budget of the month is gone in two hours" is urgent. "One error more than yesterday" can wait until morning.
- Link the **runbook** in the alarm itself.

## Releasing without fear

Most outages begin with a change. So make changes small, and easy to take back.

```diagram
col lb:balance Load balancer
col o:server Version 1 ; c:server Version 2
col m:watch Metrics
lb > o
lb > c
o > m
c > m
step lb o m : All visitors use version 1. We know how many errors are normal.
step lb c m : **Canary**: 1% go to version 2. Its errors and speed are compared with those of version 1 at the same time.
step lb o : Worse? The 1% are sent back within seconds. Better or equal? 10%, 50%, 100%.
```

| Way | How | Good | Weak |
|---|---|---|---|
| Rolling | Replace a few servers at a time | Needs no extra machines | Going back is slow |
| Blue-green | A second complete set, then switch | Back in one second | Double machines for a while |
| Canary | A small share first | Mistakes hit few people | Needs good metrics |
| Feature flag | The code is there but switched off | Switch on for one group, off in a second | Old flags must be cleaned up |

**Changing the database** is the hard part, since old and new code run at the same time. Never rename a column in one step. **Expand, then contract**: add the new column, write both, copy the old data, read the new one, and only after weeks remove the old one. Each step can be undone.

```case
Everything green, nobody can buy
One Saturday the dashboards of a shop were perfect: no errors, fast answers, low load. The load was low because nobody came through: a certificate had expired, and the app refused to connect before a single request reached the servers.
Servers can only report what reaches them. Since then a small program outside their own network buys a test article every minute, like a customer. If that fails twice, somebody is called.
They also have an alarm 30 days before any certificate ends. That is the cheapest alarm in the world.
```

```case
The metric that killed the metrics
A developer wanted to see the response time **per user** and added the user ID as a label. With 20 million users, one metric became 20 million metrics. The monitoring system ran out of memory, and the team was blind during a real incident.
Labels are for small groups: country, version, status code. What is different for everybody belongs into logs and traces.
```

```think
Q: The average response time is unchanged, but support gets complaints that the site is slow. How can both be true?
A: The average hides the unhappy few. Perhaps one customer in a hundred waits ten seconds.

Look at **p99**, and split by what such users have in common: country, app version, one server of ten, or customers with very much data. Often it is the last: the account with 50,000 orders, whose page loads all of them. Your best customers have the slowest pages.
```

```think
Q: You get the alarm "error rate 8%" five minutes after a release. What is the first thing you do?
A: **Go back to the old version.** Not "find the reason".

People are suffering now, and the release is the most likely cause. Going back takes a minute, understanding may take hours. Logs and traces are still there afterwards.

If going back does not help, you have learned something too: it was not the release. Only then look for the cause. First stop the bleeding, then study the wound.
```

```quiz
Q: An alarm says that checkouts are slow. Which tool shows which of six services is to blame?
- [ ] A metric
- [x] A trace
- [ ] A backup
Why: A trace shows the whole path of a request with the time each service took.
Q: What is an error budget?
- [x] The amount of failure the goal allows, for example 43 minutes in a month
- [ ] The money for repairing errors
- [ ] The number of bugs a team may have
Why: It is the gap between the goal and 100%. While it lasts, you can take risks.
Q: Which alarm is worth waking somebody for?
- [ ] The processor of one server is at 85%
- [ ] One log line contains the word "error"
- [x] No order has come in for five minutes, on a Friday evening
Why: It describes what users feel, and somebody must act at once.
Q: You want to rename a column while the system is running. What is the safe way?
- [ ] Rename it at night
- [x] Add a new column, write both, copy, switch the reads, and drop the old one later
- [ ] Stop all servers for an hour
Why: Old and new code run side by side during a release, so both forms must work for a while.
```
