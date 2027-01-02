## Two shops and a cut telephone line

A family runs two shops that share one stock of a rare lamp. Whenever one is sold, they phone each other. One lamp is left.

Then the telephone line is cut. A customer in each shop wants the lamp. What should the sellers do?

- **Refuse to sell** until the line works again. Nobody is promised something that does not exist, and both customers are annoyed.
- **Sell anyway** and sort it out later. Both customers are happy, and one will get a sorry call.

There is no third way. This little story is the **CAP theorem**.

## CAP, said correctly

When the network between copies of your data is broken (a **partition**), a system must choose:

- **Consistency (C)**: everyone sees the newest value, or gets an error.
- **Availability (A)**: everyone gets an answer, perhaps an old one.

```diagram
col a:client Anna ; b:client Ben
col m:data Copy in Mumbai ; d:data Copy in Delhi
col n:lock Last lamp
a > m
b > d
m <> d
m > n
d > n
step a m d : On a normal day the two copies agree before they answer. Anna buys the lamp and Delhi knows it at once.
step a m : Now the line between them is cut. Anna asks in Mumbai.
step b d : Ben asks in Delhi. Delhi cannot know what Mumbai has just done. It can say "try later" (**CP**) or "sold to you" (**AP**).
```

"Pick two of three" is how it is often told, and it misleads. You cannot give up P: cables do break, whether you like it or not. So the real question is: **during a break, do you prefer errors or old answers?** A system that calls itself "CA" has only not met its first broken cable.

And what about the other 99.9% of the time, when nothing is broken? The longer form, **PACELC**, adds the daily choice: **else**, between **latency** and **consistency**. Waiting until three cities agree takes 100 ms more, on every write, on every normal day. This choice matters far more often than the one in CAP.

## Choose for each question, not for each company

| Situation | Choice | Why |
|---|---|---|
| Paying, last seat, unique user name | Prefer an error | A wrong answer costs money or trust |
| Likes, views, "last seen" | Prefer an old answer | Nobody is harmed by 2 seconds |
| Shopping basket | Prefer to accept | Merge later, a lost sale is worse |
| Who is an administrator? | Prefer an error | Security |
| News feed | Prefer an old answer | An empty screen is worse than an old post |

A strong answer in the interview names both in one system: "The seat map may be two seconds old. The booking itself is strict."

## Steps between strict and loose

Consistency is not a switch. There is a staircase, and each step has a promise.

| Level | Promise | Everyday picture |
|---|---|---|
| Strong (linearizable) | It behaves as if there were one copy | One notebook on one table |
| Causal | Answers never come before the question | A group chat that makes sense |
| Read your own writes | You see your own changes | Your comment stays after reloading |
| Monotonic reads | Time never runs backwards for you | A score never falls from 120 to 117 |
| Eventual | When writes stop, all copies become equal | Gossip in a village |

"Eventually consistent" says nothing about **when**. Usually it takes milliseconds. Ask what happens if it takes a minute.

## Quorums: voting with copies

With `N` copies, let each write wait for `W` of them and each read ask `R` of them. If `W + R > N`, the two groups overlap in at least one machine, and the reader meets the newest value.

```steps
copies: *v2 *v2 v1 | | N = 3, W = 2. The new value v2 is stored on two machines. That is enough to say "saved". The third is slow and still has v1.
copies: v2 *v2 *v1 | | R = 2. The reader asks two machines. It gets v2 and v1, and takes the one with the higher version.
copies: v2 +v2 +v2 | | On the way it notices that the third machine is behind and repairs it. This is called **read repair**.
```

| N = 3 | Survives for writing | Survives for reading | Use |
|---|---|---|---|
| W = 2, R = 2 | One machine down | One machine down | The balanced standard |
| W = 3, R = 1 | None | Two down | Read all the time, changed rarely |
| W = 1, R = 1 | Two down | Two down | Fast, and sometimes old |

Overlap alone is still not perfect: two writes at the same moment need an order, and a write that reached only one machine may appear and vanish. If the promise must be absolute, you need the next idea.

## Consensus: agreeing although some are silent

Sometimes a group of machines must agree on **one** answer: who is the leader, who holds the lock, what is the next entry in the log. Algorithms such as **Raft** and **Paxos** do this. The idea in four lines:

1. One machine asks the others for their votes. With more than half, it is the leader for this round.
2. Every change goes to the leader, who sends it to all.
3. When **more than half** have written it down, it counts and is never lost.
4. If the leader is silent, somebody starts a new round with a higher number.

Two groups cannot both have more than half, so there are never two leaders in the same round. That is also why such groups have 3 or 5 members: 3 survive the loss of one, 5 the loss of two, and 4 are no safer than 3.

Nobody expects you to write Raft. In real systems you **use** it through etcd, ZooKeeper or Consul, for small and important things such as "who is the leader", and not for a million likes a second.

## Clocks do not agree

"The later write wins" needs to know which was later. But the clocks of two machines differ by some milliseconds, sometimes by seconds, and can jump backwards when they are corrected. Ordering by clock time silently loses writes.

Better tools:

- **One place that counts**: version 7 comes after version 6, whatever the clock says.
- **Conditional writes**: "set it to 90, but only if the version is still 6". If somebody was quicker, you get an error and read again. This is **optimistic locking**, and it is the answer to very many interview questions.
- **Version vectors** in systems without a leader: they can tell "this is newer" from "these two happened without knowing of each other".

```case
One user name, two owners
A game let people choose a name. The app first asked "is it free?" and then wrote it. Two people chose `tiger` within the same 40 milliseconds. Both asked, both heard "free", both wrote it.
Asking first and then acting is a **race**, and no copy or cache can repair it. The cure is to let one place decide in a single step: a unique index on the name. The second write fails, and the app says "just taken".
Whenever you hear "only one", "never twice" or "unique", look for the single place that decides.
```

```case
The balance that jumped back
A wallet app read the balance from the nearest copy. A man received 500 rupees, saw it, reloaded and saw the old balance, reloaded and saw the new one. He called the bank, sure that somebody was inside his account.
All numbers were "eventually" right. But money that appears and disappears destroys trust. They fixed each user to one copy for reading and showed "as of 14:32" beside the balance. The data was as old as before, and nobody called any more.
```

```think
Q: An ATM loses its connection to the bank. Should it still pay out money?
A: The strict answer is no, as the balance may be wrong. Many banks choose a middle way: **yes, up to a small limit**, for example 2,000 rupees, and settle it when the line is back.

It is a business decision, not a technical one. The bank weighs "a few people overdraw a little" against "customers stand without money in front of a dead machine". Availability with a **limited risk** is often the best answer, and saying it this way impresses.
```

```think
Q: "Our database is distributed and strongly consistent, and it is always available." What do you ask the salesperson?
A: "What does a user in the smaller half see when the network between your data centres is cut?"

Honest answers are "an error" (CP) or "maybe old data" (AP). There are systems that make such cuts very rare by using excellent private networks, and then the choice hardly ever comes up. But it is still there, and the good ones say which side they take.
```

```quiz
Q: During a network cut, a system answers "please try later" rather than give a possibly wrong answer. What did it choose?
- [x] Consistency over availability
- [ ] Availability over consistency
- [ ] Both
Why: It prefers an error to an old answer. That is called CP.
Q: Why is "CA" not a real option for data kept on several machines?
- [ ] It is too expensive
- [x] Network cuts happen whether you choose them or not
- [ ] The theorem has been proved wrong
Why: When the cut comes you must give up one of the two. You can only decide which.
Q: How many members of a group of 5 may fail so that it can still decide?
- [ ] 1
- [ ] 3
- [x] 2
Why: More than half must agree. With two gone, three of five remain.
Q: Two people edit the same record. What does "only if the version is still 6" achieve?
- [ ] Both changes are always merged
- [x] The second writer notices that the record has changed, and nothing is lost silently
- [ ] The first writer is blocked
Why: The second write fails, the person reads the new state and decides again.
```
