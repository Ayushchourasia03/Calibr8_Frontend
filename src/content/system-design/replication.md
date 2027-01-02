## Why keep the same data several times?

A single copy of your data is a bet that one machine never fails. Disks fail, power fails, and somebody trips over a cable. So we keep **copies**, called replicas, on other machines. They bring three things:

- **Safety**: if one machine is gone, the data is not.
- **Speed**: many machines can answer reads.
- **Nearness**: a copy in Chennai answers people in Chennai.

And one new problem runs through this whole lesson: **the copies are never perfectly equal at every moment.**

## One leader, many followers

The usual arrangement: one machine, the **leader**, takes all writes. It sends every change to the **followers**, which can only be read.

```diagram
col w:client Writer ; r:client Reader
col app:server App servers
col l:data Leader
col f1:data Follower 1 ; f2:data Follower 2
w > app
r > app
app > l
l ~> f1
l ~> f2
step w app l : All writes go to the leader. There is only one place where the truth is decided, so two people cannot overwrite each other without noticing.
step l f1 : The leader sends the change to its followers, in the same order as it happened.
step l f2 : The second follower is a little slower today. For a moment, the three machines do not agree.
step r app : Reads go to any follower. Ten times more readers? Add followers.
```

If 95 of 100 requests are reads, this arrangement carries you very far. It does nothing for writes: each follower must still take every one of them.

## Wait for the copies, or not?

When the leader has saved a write, should it say "done" at once, or wait for the followers?

| | Asynchronous | Synchronous | Semi-synchronous |
|---|---|---|---|
| The leader waits for | Nobody | All followers | One follower |
| Speed of a write | Fastest | As slow as the slowest | A little slower |
| If the leader dies right after | The last writes may be lost | Nothing is lost | Nothing is lost if that one lives |
| If a follower dies | Nobody notices | All writes stop | Another one takes its role |

Waiting for all sounds safe, and means that one broken follower stops everything. In practice teams let the leader wait for **one** copy, in another building, and send to the rest without waiting.

## Lag: the follower that is behind

Without waiting, a follower is usually a few milliseconds behind. Under load it can be seconds or minutes. Then strange things happen, and each has a name and a cure.

**"My comment is gone!"** Asha writes a comment (leader) and reloads (follower that does not have it yet). *Cure:* **read your own writes**. For a few seconds after somebody writes, read for that person from the leader.

**"The comment was there and disappeared."** The first reload hits a fresh follower, the second a slow one. Time seems to run backwards. *Cure:* **monotonic reads**. The same person always reads from the same follower.

**"The answer came before the question."** In a group, the reply arrives at a follower before the message it replies to. *Cure:* keep things that belong together in one order, for example all messages of a group in one place.

Notice the style of these cures. You do not make the whole system strict. You find the moment where a person is confused, and repair that one.

## When the leader dies

```diagram
col g:watch Guard ; app:server App servers
col old:data Old leader
col f1:data Follower 1 ; f2:data Follower 2
app > old
old ~> f1
old ~> f2
g > old
app > f1
g > f1
f1 ~> f2
new app g old f1 f2 -app>f1 -g>f1 -f1>f2 : All is well. A guard asks the leader every second: are you there?
new -old g : The leader is silent. Is it dead or only slow? After some missed answers the guard decides that it is gone.
new f1 app>f1 g>f1 f1>f2 : The guard picks the follower with the newest data and makes it the leader. The app servers are told, and the other follower now copies from the new leader.
```

This is called **failover**, and every step has a trap:

- **Too nervous.** With a limit of one second, a short network problem causes an unnecessary change. Too patient, and the site is down for minutes. Ten to thirty seconds is common.
- **Lost writes.** With asynchronous copies, the new leader may miss the last second. What about orders in that second?
- **Split brain.** The old leader was not dead, only cut off. It comes back and still believes it is the boss. Now two machines take writes, and the data goes two ways.

Against split brain two rules help. A machine may be leader only if **more than half** of the group agree, and there cannot be two majorities at once. And each new leader gets a higher number: everybody ignores orders that carry an old number (**fencing**). Algorithms such as **Raft** do exactly this. You need to know what they promise, not how to write one.

```story
Forty-three seconds that took a day
On 21 October 2018 a network link between GitHub's data centre on the US East Coast and its network hub was interrupted for 43 seconds. The automatic failover did its job and chose new leaders on the West Coast.
But the East Coast databases held some writes that had not been copied yet, and the West Coast now took new ones. Both sides had data that the other did not have. There was no clean way back.
GitHub decided that correct data was more important than a quick return. It took 24 hours and 11 minutes until everything worked normally again.
Automatic failover is not free safety. Ask in every design: "what happens to writes that were not copied yet?"
Source: GitHub, October 21 post-incident analysis | https://github.blog/2018-10-30-oct21-post-incident-analysis/
```

## More than one leader

Some systems let several machines take writes: a leader in Mumbai and one in Frankfurt, so writes are quick in both places. The price is **conflicts**: the same row is changed in both places at once.

Ways to settle a conflict:

- **The last write wins.** Simple, and the other write silently disappears. Clocks also never agree perfectly.
- **Keep both** and let the person decide, like the "conflicted copy" in a synced folder.
- **Merge by rule.** For a shopping basket: take everything from both. For a counter: add both changes.

The best conflict is the one that cannot happen. If every user has a home region and only that region writes their data, there is nothing to settle.

## No leader at all

In Cassandra and DynamoDB-like stores, a write goes to several machines at once, and so does a read. With `N` copies, a write waits for `W` answers and a read for `R`.

**If W + R is greater than N, every read meets at least one machine with the newest write.**

With `N = 3`, `W = 2`, `R = 2`: one machine may be down, and you still read the newest value. With `W = 1`, `R = 1` all is fast and some answers are old. You can choose per question, which makes this attractive. The lesson on consistency goes deeper.

## Copies are not backups

If somebody runs `DELETE FROM users` by mistake, every follower deletes the users too, within milliseconds. Copies protect against broken machines, not against wrong commands.

A **backup** is an older state that nobody can change, kept somewhere else, together with the log of changes since then, so you can go back to any minute. And a backup that nobody has ever tried to restore is a hope, not a backup.

```think
Q: A shop reads the stock from a follower that is two seconds behind. On a normal day nobody notices. What happens in a sale, and what do you change?
A: The last phone is sold, and for two seconds the follower still says "1 left". In a sale hundreds of people press Buy in that time.

Let the **product page** read from the follower. "Only a few left" may be two seconds old. But the moment of **buying** goes to the leader and changes the stock there in one step: `UPDATE ... SET stock = stock - 1 WHERE id = 42 AND stock > 0`. If no row was changed, it was sold out.
```

```think
Q: You have a leader and two followers, and W = 3, R = 1. What do you gain and what do you risk?
A: Reads are as fast as possible and always new, because every machine has every write.

But a write needs **all three**. If one machine is restarted for an update, nobody can write. This fits data that is read all the time and changed rarely, such as settings. For orders it would be a bad choice.
```

```quiz
Q: A user saves a new address, reloads, and sees the old one. What is the smallest good cure?
- [ ] Remove all followers
- [x] Read this user's data from the leader for a few seconds after a write
- [ ] Ask the user to wait
Why: Only the person who wrote is surprised by lag. Repair it for that person and keep the followers for everybody else.
Q: What does "split brain" mean?
- [ ] A database with two disks
- [ ] A follower that is behind
- [x] Two machines both believe they are the leader
Why: Both take writes and the data goes two ways. Majorities and growing leader numbers prevent it.
Q: N = 3 copies, W = 2. What is the smallest R that always sees the newest write?
- [x] 2
- [ ] 1
- [ ] 3
Why: W + R must be greater than N. 2 + 2 is greater than 3.
Q: Somebody deletes a table by mistake. Which of these saves you?
- [ ] Five followers
- [x] A backup with the log of changes
- [ ] Synchronous replication
Why: Copies repeat the mistake at once. Only an older state brings the data back.
```
