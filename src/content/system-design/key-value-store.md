## The task

"Design the database itself: `put(key, value)` and `get(key)`. It must hold more than one machine can, and keep working when machines die."

This is the last case study, because it needs nearly everything you have learnt: splitting, copies, majorities, queues, clocks. So far you have **used** such a system. Now you open it.

### Questions to ask

| You ask | Answer |
|---|---|
| How large are the values? | Small, under 10 KB |
| How much altogether? | 100 TB |
| How many requests? | 5 lakh a second |
| What matters more, always answering or always being right? | Always answering. It is for shopping carts |
| Do we need ranges or joins? | No, only by key |

The fourth answer decides everything else. If it were "always right", we would build it with one leader for each part and accept short pauses (see the lessons on replication and consistency).

## The numbers

100 TB with 3 copies are 300 TB. With 4 TB on each machine: **75 machines**. With 5 lakh requests a second and 3 copies for each, every machine has about 20,000 operations a second. Possible.

With 75 machines, one of them is broken at nearly any time. So a dead machine is **not an exception** here but the normal state.

## Step 1: which machine has the key?

Consistent hashing, as in the lesson on sharding. All machines stand on a ring. A key goes to its place on the ring, and from there to the next machine in clockwise direction. If a machine comes or goes, only its neighbours have to move something.

Two additions make it usable:

- **Virtual places**: every machine stands on the ring 100 to 200 times. Then the load is even, and when a machine dies, its work is shared by **all** others and not by one neighbour. A stronger machine simply gets more places.
- **Copies**: the key goes not to one but to the next **three different** machines. Best in three different buildings.

Each machine knows the whole ring. So there is no central place that could fail.

## Step 2: writing and reading with a majority

```diagram
col c:client Service
col k:server Coordinator
col a:data Machine A ; b:data Machine B ; d:data Machine C
c > k
k > a
k > b
k > d
step c k : A request can go to any machine. This one plays the coordinator for it.
step k a : Writing: it sends the value to all three machines that are responsible for the key.
step k b : It waits for **two** confirmations and says "done". The third may be slow or dead, and nobody waits for it.
step k d : Reading: it asks all three, waits for two answers and takes the newer one.
```

Three numbers describe it: **N** copies, **W** confirmations for writing, **R** answers for reading.

| Setting | Meaning | Good for |
|---|---|---|
| N=3, W=2, R=2 | R + W > N: the two groups overlap, so at least one answer is new | The usual choice |
| N=3, W=1, R=1 | Very quick, and may return something old | Counters, logs |
| N=3, W=3, R=1 | Reading is cheap, and one dead machine stops all writing | Hardly ever |

Be careful with the word "correct": even with R + W > N there are short moments in which two readers see different things. For a shopping cart that is fine. For an account balance, take a system with a leader.

## Step 3: two truths at once

The network between two buildings fails. Asha puts a book into her cart from the phone, and it reaches machine A. From the laptop she adds a pen, which reaches machine C. Both writes were accepted. When the connection is back there are **two different carts**.

Which is newer? The clocks cannot tell reliably, and it is the wrong question, as neither of them is "newer". They happened side by side.

A **version vector** notices this. Every value carries a small list: how many changes has each machine made?

```steps
A: A1 / C: A1 | | The cart with a book. It was changed once by A, and both machines have it.
A: *A2 / C: A1 | | Connection lost. The phone adds something on A. Its list now says "A: 2".
A: A2 / C: *A1+C1 | | The laptop adds something on C. Its list says "A: 1, C: 1".
A: +A2+C1 / C: +A2+C1 | | Compared: neither list contains the other, so both are real. The shop **joins** the carts, and the result contains both lists.
```

If one list contains the other, it is simply newer and wins. If not, somebody has to decide:

- **The last one wins** (by the clock). Simple, and it silently loses a change.
- **The application joins them.** For a cart: keep everything from both. The worst case is that a deleted thing comes back, which is much better than a lost one.

```story
A shopping cart that always says yes
In 2007 Amazon described Dynamo, the store behind services such as its shopping cart. The demand was unusual: customers must be able to look at the cart and add things even while disks are failing or a whole data centre is unreachable.
So Dynamo never refuses a write. If this leads to two versions, they are brought together when **reading**, and the application itself may say how. In the case of the cart: join both.
The paper became the model for a whole family of databases, among them Cassandra and Riak. Nearly everything in this lesson, the ring, the numbers N, R and W, the version lists, can be found in it.
Source: Werner Vogels, Amazon's Dynamo | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html
```

## Step 4: inside one machine

How does a machine write 20,000 times a second to a disk? By **never searching for the place** and only adding at the end.

```diagram
col k:server Request
col l:queue Log on disk ; m:cache Table in memory
col s:files Sorted files
col c:worker Merger
k > l
k > m
m ~> s
c > s
step k l : A write first goes to the end of a log. Writing at the end is the quickest thing a disk can do. After a crash the log brings everything back.
step k m : Then into a sorted table in memory. Now the write is finished.
step m s : When the table is full, it is written to disk as one sorted file. This file is never changed again.
step c s : A merger joins old files into larger ones in the background, and throws away values that have been replaced.
```

Reading: first the table in memory, then the files, from new to old. That could be many files. So each has a **Bloom filter** in memory, which says "certainly not in here". Most files are never opened.

This structure is called an **LSM tree**. Cassandra, RocksDB and many others are built on it. To compare: a B-tree (PostgreSQL, MySQL) looks for the right place and changes it there. It reads more evenly and writes more slowly.

**Deleting** is a write as well. A note "deleted" (a *tombstone*) is stored. If you simply removed the value, a machine that was away would bring it back.

## Step 5: when machines die

**For a short time.** Machine B restarts and is away for five minutes. Another one takes the writes for it and puts a note on them: "belongs to B". When B is back, it gets them. This is called **hinted handoff**.

**For a long time.** Copies slowly drift apart. Comparing 4 TB key by key would take days. So each machine keeps a **tree of hashes** (Merkle tree): every leaf is the hash of a small range of keys, every node above is the hash of its children. Two machines compare the top. If it is equal, everything is equal. If not, they go down only where it differs, and find the few ranges that have to be sent.

**While reading.** If the coordinator sees that one of the answers is old, it sends the new value there right away (**read repair**). What is read often heals itself.

**Who is alive?** There is no boss who could say. Every second each machine tells a random other one what it knows about all the others. After some rounds everybody knows it. This is called **gossip**, and it works just like in a village.

## Everything on one page

| Problem | Answer | Lesson |
|---|---|---|
| Too large for one machine | Ring with virtual places | Sharding |
| Machines die | Three copies in three buildings | Replication |
| When is a write finished? | N, W, R | Consistency |
| Two versions | Version vectors, joining | Consistency |
| Short failure | Notes for the neighbour | Queues |
| Long failure | Trees of hashes | This one |
| Many writes | Log, memory, sorted files | Databases |
| Who is alive? | Gossip | Reliability |

If you can explain this table, you have understood system design. Everything else is a combination of it.

```case
The key that everybody wanted
A company stored its settings under a single key, `config`, and every one of its services read it at each request. 75 machines stood ready, and **three** of them did all the work, since a key lives only on its three copies. The other 72 were bored.
More machines did not help: the key stayed where it was. What helped was a small cache of five seconds in each service. 300,000 reads a second became 200.
A ring spreads **keys** evenly, and not requests. Against a single hot key only a cache or several copies under different names help.
```

```think
Q: W=2 of 3. Machines A and B have confirmed, the customer has read "saved". One second later both burn down, and C does not have the value yet. What now?
A: Then the value is lost. No setting excludes this completely, you only choose how **unlikely** it is.

- The three copies stand in three buildings, so A and B hardly ever burn at the same moment.
- W=3 would be safer for this value, but then one broken machine stops all writing.
- C usually gets the value within milliseconds. So the dangerous time is very short.

A mature answer in an interview contains a sentence such as: "This can happen, it is very unlikely, and for carts we accept it. For payments I would choose differently."
```

```think
Q: Now somebody wants: "give me all keys from `order:100` to `order:200`". What does this mean for the design?
A: The ring has thrown the keys all over the place on purpose. To find a range you would have to ask all 75 machines.

Two ways out:

- **A key in two parts**: the first is hashed and chooses the machine (`customer:77`), the second sorts inside (`order:100`). Then "all orders of customer 77 from 100 to 200" is one question to one machine. DynamoDB and Cassandra do it like this.
- **Split by ranges instead of hashes**: neighbours stay together, ranges are quick, and there are hot spots if the keys grow with time.

So the questions you will ask have to be known **before** the key is chosen. This sentence is true for every database in this course.
```

```quiz
Q: N=3, W=2, R=2. Why does a reader nearly always see the last write?
- [ ] All three machines are always the same
- [x] Two that were written and two that are read must have one in common
- [ ] The reader waits for the slowest machine
Why: 2 + 2 is more than 3, so the groups overlap.
Q: Two version vectors, and neither contains the other. What does this mean?
- [x] The changes were made side by side, and both have to be considered
- [ ] One of them is broken
- [ ] The longer one is newer
Why: Nobody knew about the other. They have to be joined, or a rule has to choose.
Q: Why does a machine write to a log first?
- [ ] So that reading becomes faster
- [ ] So that other machines can read it
- [x] Adding at the end is quick, and after a crash nothing is lost
Why: The table in memory would disappear with the power. The log brings it back.
Q: What is a tombstone for?
- [ ] It marks broken machines
- [x] It tells copies that were away that a value has been deleted
- [ ] It saves space
Why: Without it, an old copy would bring the deleted value back to life.
```
