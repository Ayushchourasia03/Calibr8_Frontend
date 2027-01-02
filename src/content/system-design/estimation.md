## Why guess at all?

"How many servers do we need?" Nobody expects the exact answer. They want to see whether you can tell **ten** from **ten thousand**, because that decides the design. At 50 writes a second one database is bored. At 50,000 it is dead.

So round hard. 86,400 seconds in a day become 100,000. A number that is right to one digit is good enough to choose between two designs.

## The few numbers worth knowing by heart

### Sizes

| Name | Bytes | About as much as |
|---|---|---|
| 1 KB | a thousand | A few lines of text |
| 1 MB | a million | A photo from a phone, compressed |
| 1 GB | a billion | A film |
| 1 TB | a thousand GB | A laptop disk |
| 1 PB | a thousand TB | A thousand laptops |

**Times.** The exact values change with every generation of hardware. The distances between them stay.

| Action | About | If 1 ns were one second |
|---|---|---|
| Read from the processor's cache | 1 ns | 1 second |
| Read from memory | 100 ns | 2 minutes |
| Read 4 KB from an SSD | 100 µs | 1 day |
| Round trip inside a data centre | 500 µs | 6 days |
| Move a spinning disk's arm | 10 ms | 4 months |
| Round trip from India to the US | 200 ms | 6 years |

Three conclusions come out of this table, and they shape most of this course:

1. Memory is about a thousand times faster than an SSD. That is why caches exist.
2. One trip to another city costs more than hundreds of trips inside the data centre.
3. Ten small questions, one after the other, cost ten trips. Ask for ten things at once.

**Time in a day**: 86,400 seconds, call it 100,000. So **1 million a day is about 12 a second**, and 1 billion a day is about 12,000 a second.

**What a machine can do**, very roughly, with a good setup: an app server some hundreds to a few thousand simple requests a second. A relational database a few thousand to some tens of thousands of simple queries a second. Redis about a hundred thousand operations a second. Say these as assumptions, never as facts.

## The recipe

Five steps, always the same:

1. **People per day.** Not registered users, but those who come on a normal day.
2. **Actions per person per day**, writes and reads apart.
3. Divide by 86,400 for the **average per second**.
4. Multiply by 2 to 5 for the **busy hour**. India does not order dinner at 4 in the morning.
5. Multiply writes by size and days for **storage**.

Try it with a photo app. Change the numbers and watch which result moves. The sum is written under each one, so you can do it on paper next time.

```calc
people=10000000
write=0.2 photos posted
read=60 photos seen
bytes=300000
years=5
```

What do these numbers tell us? About 70 writes a second: any database can note down who posted what. But more than a petabyte of photos in five years, and several gigabytes a second going out. So the photos must not live in the database, and they must not travel through our servers. The design has just begun to write itself.

**The sentence to remember:** an estimate is finished when it has ruled something out.

## Memory for a cache

How big should a cache be? Most traffic goes to few things. A common assumption is that 20% of the items get 80% of the requests.

Say 100 million product pages are read each day, and each needs 2 KB. That is 200 GB a day. A fifth of that is 40 GB. One or two Redis machines are enough, and now you know it is worth doing.

## A worked example: a chat app

"Forty million people, each sends 40 messages a day."

- **Messages**: 40 million × 40 = 1.6 billion a day.
- **Per second**: 1.6 billion ÷ 100,000 = 16,000. Busy hour: about 50,000.
- **Size**: 100 bytes of text, and 100 more for who, when and where. 200 bytes.
- **Per day**: 1.6 billion × 200 bytes = 320 GB.
- **Five years**: 320 GB × 365 × 5 is about 600 TB. With three copies, 1.8 PB.
- **Open connections**: if a quarter are online at once, 10 million. If a server holds 100,000, that is 100 servers only to keep the lines open.

Every line leads to a decision. 50,000 writes a second and hundreds of terabytes: one relational machine is out. 10 million open connections: a special group of servers that does nothing else.

## Mistakes that cost points

- **Bits and bytes.** Network speed is sold in bits, files are measured in bytes. A line of 100 megabits carries about 12 megabytes a second. Forgetting this makes you wrong by eight times.
- **Only averages.** A food app at 8 in the evening has nothing to do with its daily average.
- **Forgetting copies.** Three copies of everything triple the storage.
- **False precision.** "11,574 a second" sounds learned and is not. Say "about 12,000".
- **Numbers without an end.** Do not fill five minutes with sums that change nothing. Two minutes, then say what they mean.

```case
Four engineers, one wrong zero
A team planned storage for a logging system: 5,000 servers, each writing 100 lines a second of 200 bytes. Somebody wrote "100 MB a second, so 360 GB a day".
The first number was right: 5,000 × 100 × 200 bytes is 100 MB a second. But a day has 86,400 seconds, not 3,600. It is 8.6 TB a day. The disks were full on the first evening.
A ten-second check would have saved it: say the steps out loud with their units. "MB per second, times seconds per day, is MB per day."
```

```think
Q: UPI handled about 25 billion payments in October 2026. How many is that per second on average, and in a busy minute?
A: 25 billion ÷ 31 days is about 800 million a day. Divided by 100,000 that is 8,000 a second. With the exact 86,400 seconds it is a little over 9,000.

People do not pay at 3 in the morning, and the first of the month and festival evenings are far above a normal day. Three to five times the average, 30,000 to 50,000 a second, is a fair figure to design for.

Each payment touches at least two banks and a switch in between, so the number of *messages* is several times higher.
```

```think
Q: How much storage do you need to keep the names and marks of 2 crore students for 10 years?
A: 20 million × about 200 bytes is 4 GB a year, and 40 GB for ten years. It fits on a phone.

This is the other purpose of an estimate: to find out that a problem is **small**. Do not design a cluster for it.
```

```quiz
Q: 500 million requests a day. About how many per second on average?
- [ ] 600
- [x] 6,000
- [ ] 60,000
Why: 1 million a day is about 12 a second. 500 times 12 is 6,000.
Q: Why is the busy hour more important than the average?
- [x] The system has to survive the moment with the most traffic
- [ ] The average is always wrong
- [ ] Storage depends on it
Why: Machines sized for the average fail every evening. Storage, in contrast, depends on totals.
Q: 2 million uploads a day, 500 KB each. How much new data is that per day?
- [ ] 1 GB
- [ ] 100 GB
- [x] 1 TB
Why: 2 million × 500 KB = 1,000 million KB, which is 1,000 GB or 1 TB.
Q: A connection is sold as 80 megabits per second. How long does a file of 100 megabytes take, at best?
- [ ] About 1 second
- [x] About 10 seconds
- [ ] About 80 seconds
Why: 80 megabits are 10 megabytes. 100 ÷ 10 is 10 seconds.
```
