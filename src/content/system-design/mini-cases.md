## How to use this lesson

Twelve short stories from production. In each, something is wrong. Read the facts, decide what you would do, say it aloud, and only then open the answer.

They follow the building blocks of the course. If one is hard, go back to the lesson that is named at the end of its answer.

A method that fits all twelve:

1. **What do users feel?** Slow, wrong, or not there?
2. **What changed?** A release, more visitors, a date?
3. **Which part is full or waiting?** Look there, not where it is loudest.
4. **Stop the bleeding first**, then find the cause.

## Cases about traffic

```think
Q: **1. Every day at 9:00.** An attendance app is slow from 9:00 to 9:15 and perfect for the rest of the day. 60,000 employees press "I am here" between 8:58 and 9:05. Each press writes a row and sends an e-mail before it answers. What do you change?
A: 60,000 in seven minutes is about 140 a second, with a peak of perhaps 1,000. A database can write that easily. The **e-mail** is the problem: half a second of waiting for each press.

Put the mail into a **queue** and answer as soon as the row is saved. The mails arrive a few minutes later and nobody minds.

Even cheaper, ask the business: must everybody get an e-mail at all? One summary for the manager may be what they really want.

*Lesson: Queues and events.*
```

```think
Q: **2. The new server that made it worse.** A site has 4 app servers at 90% load. You add 4 more. Now the app servers are at 45%, and the site is slower than before. The database has a limit of 200 connections, and each app server opens 50. What happened?
A: Four servers used 200 connections, which was exactly the limit. Eight servers want 400. Half of the requests now wait for a connection, or fail.

Use fewer connections for each server, or put a **connection pooler** between the app and the database, which shares a few connections among many.

Then ask what the 50 connections were doing. If queries are quick, 10 for each server are plenty. And remember: app servers are easy to multiply, and with them the pressure on the one part that is not.

*Lesson: From one server to millions of users.*
```

```think
Q: **3. One city cannot log in.** Users in Jaipur report errors, everyone else is fine. Your servers, database and dashboards are all green. You released nothing. Where do you look?
A: If one **region** is affected, look at what only this region shares: a CDN location, a mobile network, a DNS resolver, a broken line.

Ask for details: which network? Does it work on Wi-Fi and not on mobile data? Does a check from outside, in that city, fail?

Possible first aid: take that CDN location out, so that its visitors are led to the next one. Your own dashboards could not show this, since the requests never arrived. That is why you also measure **from outside**.

*Lessons: The life of one request, Seeing what production does.*
```

## Cases about data

```think
Q: **4. The slow search for a name.** `SELECT * FROM students WHERE LOWER(name) LIKE '%kumar%'` takes 9 seconds on 4 million rows, although there is an index on `name`. Why does the index not help, and what does?
A: Two reasons. The index is sorted by the **beginning** of the name, and `%kumar%` may stand anywhere. And `LOWER(name)` is not what is in the index.

Ways out, from small to large:

- Is searching from the beginning enough? An index on `LOWER(name)` and `LIKE 'kumar%'` is immediate.
- An index of **three-letter pieces** (trigrams), which PostgreSQL offers, makes "anywhere" quick.
- A **search engine**, if you also want typing mistakes, ranking and several fields.

*Lesson: Choosing a database.*
```

```think
Q: **5. The comment that hides.** People write a comment, the page reloads, and it is missing. After a second reload it is there. Support calls it "the ghost bug". It happens only at busy times. What is it?
A: The comment goes to the leader, the page is read from a **follower** that is behind. At busy times the lag grows from 20 ms to 2 seconds.

The smallest cure: for ten seconds after a person has written something, read **for this person** from the leader. Or show the new comment at once in the browser, without asking the server.

Do not switch all reads to the leader. That would take away the reason for having followers.

*Lesson: Copies of the data.*
```

```think
Q: **6. The last shard is on fire.** A logging system splits its data by day, one shard for each. Thirty machines, and 29 of them do nothing while one is at 100%. What went wrong, and what would be a better key?
A: All new lines are from **today**, so all writes hit one machine. Tomorrow it will be another one, but always only one.

Use a key with two parts: first something that spreads, such as the ID of the sending server, then the time. Writes go to all machines, and "the last hour of server 17" is still together on one.

The price: "the last hour of **all** servers" must now ask every shard. For logs this is acceptable, as people usually know what they are looking for.

*Lesson: Splitting the data.*
```

```think
Q: **7. Minus one in stock.** A shop has 1 mixer left. Two people buy it in the same second. The code reads the stock, checks that it is over 0, and writes the stock minus 1. Afterwards the stock is 0, and there are two orders. How do you make this impossible?
A: Reading, checking and writing are three steps, and the other person slips in between. Make it **one step** in the database:

`UPDATE products SET stock = stock - 1 WHERE id = 42 AND stock > 0`

The database lets one of them through. For the other, no row is changed, and that means "sold out". Do it in the same transaction as writing the order.

A lock in the app's memory does not help: there are several servers.

*Lessons: Consistency and the CAP theorem, and the case study on ticket booking.*
```

## Cases about failure

```think
Q: **8. The app that attacked itself.** After a 2-minute network problem your servers get 40 times the normal traffic and do not recover. All of it comes from your own mobile app. What did the app do, and how do you get out?
A: The app retries every failed request at once, again and again. Two million phones are doing this together: a **retry storm**.

Now: refuse most requests right at the entrance (`429` or `503`), which is cheap, and let in a growing share.

For good: growing pauses between tries, with a **random** part, and a limit for the number of tries. And as you cannot update two million phones tonight, let the server be able to say "come back in 60 seconds" (`Retry-After`), and make the app obey.

*Lesson: Staying up when things break.*
```

```think
Q: **9. Paid twice.** On one evening 1,100 customers were charged twice. The payment provider had been slow, and the app showed an error after 10 seconds. What happened, and which two changes do you make?
A: The provider **had** taken the money, only its answer came too late. The customers saw an error and pressed again, and the second payment went through as well.

1. An **idempotency key** for each order, sent with each try. The provider then recognises the second one.
2. "No answer" becomes the state **pending** and not an error. The button disappears, and a worker asks the provider for the truth.

And for that evening: compare your list with the provider's and pay back what is double, before the customers write.

*Lessons: One action, many services, and the case study on payments.*
```

```think
Q: **10. The cache that took the site with it.** Redis is restarted for an update. It is back after 20 seconds, but the site stays down for 40 minutes. The database is at 100%. Why did it not recover by itself?
A: The cache came back **empty**. Now every request goes to the database, which is made for a twentieth of that. Queries take so long that they time out before their results reach the cache, so the cache never fills.

To get out: let in only a part of the visitors, and raise the share as the cache warms up.

To prevent it: run Redis with a **replica** that takes over, let only one request fetch a missing key while the others wait, and limit how many queries may run at once.

*Lesson: Caching.*
```

## Cases about judgement

```think
Q: **11. "We need microservices."** A team of 6 has one program with 90,000 lines. Releases happen every two weeks and always go wrong somewhere. The manager wants to split it into 15 services. What do you advise?
A: Ask first **why** releases go wrong. Usually the reasons are: no automatic tests, large releases with many changes, no quick way back. Fifteen services would make each of these worse, as there are now 15 things to release and a network in between.

Advice: tests for the five most important paths, release **daily in small pieces**, canary with automatic return, and clear modules inside the one program.

If after half a year one module still has needs of its own, take out that one. Six people can run two services well, and hardly fifteen.

*Lesson: One program or many services.*
```

```think
Q: **12. Real time, please.** A customer wants the dashboard with the sales of 300 shops "in real time". Today it is calculated every night. Real time would cost three months of work. What do you ask before you begin?
A: "What would you **do** differently if you saw it at once?"

Perhaps a manager wants to react when a shop sells nothing by noon. Then every 15 minutes is enough, which is a small change to what exists. If it is for a screen in the entrance hall, every 5 minutes is enough. If it is to stop fraud, then you really need seconds, but only for a few kinds of events and not for the whole dashboard.

The cheapest system is often found by asking a question, and not by choosing a technology.

*Lesson: What system design is.*
```

## What the twelve have in common

| Pattern | Cases |
|---|---|
| Something slow was done while a person waited | 1 |
| The limit was in another place than the noise | 2, 3, 4 |
| Two things happened at the same moment | 5, 7, 9 |
| Everything hit one place | 6, 10 |
| A small problem was made large by the reaction to it | 8, 10 |
| The question was the wrong one | 11, 12 |

Keep two of these patterns in mind: **everything hit one place**, and **the reaction made it larger**. Very many big outages are of these two kinds. When you design, ask of each part: "what if everybody comes to you at once?" and "what will the others do when you are slow?"

## Make your own

The best practice is your own project. Take something that you built at college and answer in writing:

- What happens when 100 times more people use it tomorrow? What breaks **first**?
- What happens when the database is gone for five minutes?
- Which action would be bad if it happened twice?
- Which number may be old, and how old?

Interviewers love to ask about your own project. With these four answers you are better prepared than most.

```quiz
Q: A site is slow. The app servers are at 30%, the database at 100%. What helps least?
- [ ] An index for the slowest query
- [ ] A cache for the most read data
- [x] More app servers
Why: They would send even more to the part that is already full.
Q: Errors began three minutes after a release. What comes first?
- [x] Go back to the version before
- [ ] Find the line with the mistake
- [ ] Write to the customers
Why: End the harm first. The cause can be studied calmly afterwards.
Q: `UPDATE ... SET stock = stock - 1 WHERE id = 42 AND stock > 0` changes no row. What does this mean?
- [ ] The database is broken
- [x] It is sold out
- [ ] Try again at once
Why: The condition was not true. Check and change happen in a single step, so nobody can slip in between.
Q: What do a retry storm and a cold cache have in common?
- [ ] Both are attacks from outside
- [ ] Both disappear when you restart the servers
- [x] The reaction to a short problem keeps the system down long after it is over
Why: So recovery needs a plan of its own: let the traffic back in slowly.
```
