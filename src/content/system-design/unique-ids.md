## The task

"We have fifty database shards. Every new order needs a number that no other order has, and newer orders should have larger numbers. Design the part that makes them."

With one database this is no question at all: a column that counts up by itself. With fifty, each shard would begin at 1, and order 1 would exist fifty times.

### Questions to ask

| You ask | Answer |
|---|---|
| How many a second? | 10,000, in a rush 100,000 |
| Must they be exactly in order? | No. Roughly by time is fine |
| Numbers or letters? | A 64-bit number, as it is stored in many tables |
| May there be gaps? | Yes |
| May strangers see them? | Yes, but they must not learn anything from them |

"Gaps are fine" and "roughly" are the two answers that make a good solution possible. Always ask for them.

## The numbers

64 bits allow about 9 billion billion values. At 100,000 a second they would last for nearly three million years. So there is plenty of room, and we can **waste** some of it on purpose: some bits will say when, some will say where.

Why not simply 128 bits? An ID is stored in the table, in every index and in every table that points to it. With a billion rows and ten such places, 8 extra bytes are 80 GB, most of it in expensive memory.

## Four ways

**A. Random (UUID version 4).** 128 random bits. Every machine makes them alone and collisions practically never happen. But they have no order. In a B-tree, each new row lands in a random place, so nearly the whole index must be in memory.

**B. One counter for all.** A small database that only counts. Simple, in order, and everybody waits for one machine.

**C. Counters in steps.** Two counters: one gives 1, 3, 5, the other 2, 4, 6. Neither must work alone. But adding a third is awkward, and the order between them is lost.

**D. Time + machine + counter.** Each machine builds IDs itself from the clock, its own number and a small counter. This idea became known through Twitter as **Snowflake**.

| | Size | In order | Needs others | Weak spot |
|---|---|---|---|---|
| UUID v4 | 128 bits | No | Nobody | Large, slows indexes |
| One counter | 64 | Exactly | One machine | Single point |
| Steps | 64 | Roughly | A few machines | Hard to grow |
| Snowflake | 64 | By time | Nobody at runtime | The clock |

There is also **UUID version 7**, which puts the time in front of the random part. If 128 bits are acceptable, it is the simplest good answer today.

## Our choice: 64 bits, three groups

```steps
bits: 0 | | The first bit stays 0, so that the number is never negative.
bits: 0 *41_time | | **41 bits for the time** in milliseconds since a day we choose. That is enough for 69 years.
bits: 0 41_time *10_machine | | **10 bits for the machine.** Up to 1,024 of them, each with its own number.
bits: 0 41_time 10_machine *12_count | | **12 bits for a counter.** It starts at 0 in each millisecond, so a machine can make 4,096 IDs in one.
```

The time comes **first**, therefore sorting by ID means sorting by time. One machine can make 4 million IDs a second, and all together over 4 billion. We need 100,000.

```python
START = 1_735_689_600_000   # 1 January 2025, in milliseconds

def make(now, machine, count):
    return (now - START) << 22 | machine << 12 | count

def read(number):
    return (number >> 22) + START, number >> 12 & 1023, number & 4095

now = 1_800_000_000_000
a = make(now, 5, 0)
b = make(now, 5, 1)         # same millisecond, next count
c = make(now + 1, 2, 0)     # one millisecond later, another machine
print(a)
print(a < b < c)
print(*read(b))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

const long long START = 1735689600000LL;   // 1 January 2025, in milliseconds

long long makeId(long long now, long long machine, long long count) {
    return ((now - START) << 22) | (machine << 12) | count;
}

int main() {
    long long now = 1800000000000LL;
    long long a = makeId(now, 5, 0);
    long long b = makeId(now, 5, 1);       // same millisecond, next count
    long long c = makeId(now + 1, 2, 0);   // one millisecond later, another machine
    cout << a << "\n";
    cout << (a < b && b < c ? "True" : "False") << "\n";
    cout << (b >> 22) + START << " " << ((b >> 12) & 1023) << " " << (b & 4095) << "\n";
}
```
```java
public class Main {
    static final long START = 1735689600000L;   // 1 January 2025, in milliseconds

    static long make(long now, long machine, long count) {
        return ((now - START) << 22) | (machine << 12) | count;
    }

    public static void main(String[] args) {
        long now = 1800000000000L;
        long a = make(now, 5, 0);
        long b = make(now, 5, 1);       // same millisecond, next count
        long c = make(now + 1, 2, 0);   // one millisecond later, another machine
        System.out.println(a);
        System.out.println(a < b && b < c ? "True" : "False");
        System.out.println(((b >> 22) + START) + " " + ((b >> 12) & 1023) + " " + (b & 4095));
    }
}
```
```output
269737367961620480
True
1800000000000 5 1
```

You can even read an ID backwards: when it was made, and by which machine. That is a gift when you hunt for a bug.

## Where does it run?

```diagram
col o:service Orders ; p:service Payments
col l:id ID library ; m:id ID library
col z:lock Machine numbers
o > l
p > m
l > z
m > z
step l z : When a service starts, it borrows a free machine number, for example 5, and renews it every few seconds.
step o l : From then on everything happens in its own memory. No network, no waiting, less than a microsecond.
step m z : If a machine dies, it stops renewing. After a while its number is free for another one.
```

A **library inside each service** is faster than a service of its own, and nothing can be down. The only shared thing is the list of machine numbers, which is needed when starting. ZooKeeper or etcd can keep it, or simply a table.

## Hard part 1: the clock runs backwards

Clocks are corrected over the network. Sometimes a correction sets the clock back by a few milliseconds. Then the same time comes **a second time**, and the same IDs could be made again.

Each machine remembers the last time it has used. If the clock shows something smaller:

- Only a few milliseconds: **wait** until it has caught up.
- More: **stop making IDs** and raise an alarm. No ID is better than a double one.
- After a restart, also wait until the clock is beyond the last time that was stored.

## Hard part 2: more than 4,096 in a millisecond

The counter is full. Simply wait for the next millisecond. In an extreme rush this costs at most a millisecond, which nobody will notice.

If it happens often, change the split: more bits for the counter and fewer for machines. The 41, 10 and 12 are not laws of nature.

```story
How Instagram split its 64 bits
In its early years Instagram moved its data onto many PostgreSQL shards, and did not want another system only for numbers. So the database itself makes the ID, in a small function: 41 bits for the time, **13 bits for the shard**, and 10 bits for a counter that runs in every shard, which allows 1,024 IDs per shard and millisecond.
The nice trick is in the middle. As the shard is written inside the ID, a photo's number already tells you where the photo lives. No lookup is needed.
Ask yourself in every design: which information would be useful inside the ID?
Source: Instagram Engineering, Sharding and IDs at Instagram | https://instagram-engineering.com/1cf5a71e5a5c
```

## What an ID gives away

If your order number today is 50,120 and a week later 50,890, a competitor knows that you have about 110 orders a day. Counting numbers tell a story, and can be tried out one after the other.

Snowflake IDs do not show how many there are, but when something was made. For most things this is harmless. If it is not, use **two IDs**: a number inside, and a random code for the outside, such as `ord_8fK2x`. And an ID is never a protection. Whether somebody may see order 50,121 must always be checked.

## When things break

- **The list of machine numbers is down**: running services do not notice. New ones cannot start, so let them wait and try again.
- **Two machines with the same number**: the worst case, double IDs. So numbers are only borrowed with an end time, and a machine that cannot renew in time **stops**. The unique key in the database is the last net.
- **After 69 years** the time bits are used up. Write it down for your grandchildren. Choose a recent start day, and not 1970, which would waste over 50 of the 69 years.

```think
Q: A colleague suggests: "Take the time in microseconds as the ID. Two orders will never arrive in the same microsecond." Is he right?
A: No. With 100,000 orders a second there are 10 microseconds between two on average, and real traffic comes in bursts. With fifty machines, two in the same microsecond happen many times a second. And many clocks do not even count that finely: they jump in steps.

The idea is half of the right answer, though. Time is good for the **order**. Uniqueness needs the other two parts: who made it, and which one it was within this moment.
```

```think
Q: Your database has used 32-bit numbers for orders. They end at 2.1 billion, and you are at 1.9 billion. What do you do?
A: At 2,147,483,647 all inserts would fail, and this has stopped real companies. Work out the date first: 200 million left, 2 million a day, makes 100 days.

Then change step by step, without stopping: add a 64-bit column, write both, copy the old values in the background, switch the reads, and rename at the end. All tables that point to orders need the same, as do the apps: some programming languages and old app versions cannot hold larger numbers.

And set an alarm for **every** counter at 50% of its limit.
```

```quiz
Q: Why does the time stand at the front of a Snowflake ID?
- [ ] To make it shorter
- [x] So that sorting by ID is sorting by time
- [ ] As the clock is always right
Why: The highest bits decide the order. New rows also land at the end of an index, which keeps it quick.
Q: What is the disadvantage of random UUIDs as primary keys?
- [x] New rows land all over the index
- [ ] They repeat often
- [ ] They need a central server
Why: Without order, nearly the whole index must be in memory. They are also twice as large as a 64-bit number.
Q: A machine notices that its clock has been set back by 5 milliseconds. What should it do?
- [ ] Carry on as if nothing had happened
- [ ] Take another machine number at random
- [x] Wait until the clock has passed the last time it used
Why: Otherwise it lives through the same milliseconds again, and may make the same IDs.
Q: Do services need the network for each new ID?
- [ ] Yes, to ask the others
- [x] No, only to borrow a machine number when they start
- [ ] Yes, to read the time
Why: Time, machine number and counter are all at hand. That makes it fast and independent.
```
