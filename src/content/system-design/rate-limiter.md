## The task

"Our public API is free for 100 requests a minute per user. Build the part that stops those who take more."

A rate limiter protects against three things: **attacks** (trying a million passwords), **accidents** (a customer's script in an endless loop), and **unfairness** (one user takes what was meant for all). It also keeps the bill under control, when each call costs you money.

### Questions to ask

| You ask | Answer |
|---|---|
| Who is counted: user, address or API key? | User if logged in, otherwise the address |
| Are the limits the same everywhere? | No. Log-in is strict, reading is generous |
| Must it be exact? | 103 instead of 100 is fine |
| How much delay is allowed? | A few milliseconds |
| What if the limiter itself fails? | The API must go on working |

Two of these answers save us a lot: it need not be exact, and it may fail open.

## The numbers

Say 10 million users and 50,000 requests a second in the busy hour. So the limiter decides **50,000 times a second**. For each active user we keep a key, a counter and a time, about 100 bytes. Two million active at once is 200 MB.

So it all fits into the memory of one Redis, and one Redis can do about a hundred thousand simple operations a second. We are inside, without much room. Keep that in mind.

## Where does it stand?

```diagram
col u:client Client
col g:balance API gateway
col r:cache Counters ; a:server API servers
col c:data Rules
u > g
g > r
g > a
g > c
step u g : Every request comes through the gateway. That is the right place: whatever is refused here costs the servers behind nothing.
step g c : The gateway knows the rules: "log-in, 5 a minute per address", "reading, 100 a minute per user". They are kept in memory and refreshed now and then.
step g r : It asks the shared counter: may user 7 go on?
step g a : Yes: the request goes through. No: the gateway answers `429 Too Many Requests` at once.
```

A polite refusal tells the client what to do: `Retry-After: 12` and `X-RateLimit-Remaining: 0`. Good clients wait. Without the hint they try again immediately.

## Four ways to count

**Fixed window.** One counter per user and minute. Simple, with a hole at the edge: 100 requests at 10:00:59 and 100 at 10:01:01 are 200 in two seconds.

**Sliding log.** Keep the time of every request and count those of the last 60 seconds. Exact, and expensive in memory.

**Sliding window counter.** Keep the counts of this and the last minute and weigh them. At 10:01:15, a quarter of the minute has passed, so count this minute fully and the last one with three quarters. Cheap and nearly exact.

**Token bucket.** Each user has a bucket with up to 100 tokens. A request takes one. New tokens drip in steadily. An empty bucket means "no".

| | Memory | Allows a short burst | Fair at the edge |
|---|---|---|---|
| Fixed window | Very small | Too much | No |
| Sliding log | Large | No | Yes |
| Sliding counter | Small | No | Nearly |
| Token bucket | Small | Yes, up to a limit you set | Yes |

There is also the **leaky bucket**: requests go into a line and leave at a steady pace. It is useful if something behind you can only take an even flow.

**Our choice: token bucket.** Real people come in bursts: opening a screen sends ten requests, then nothing for a minute. A bucket allows that and still holds the average.

## The token bucket in code

You do not need a timer that drips. When a request comes, work out how many tokens have arrived since the last one. Here a bucket of 3 that gets 1 token a second:

```python
class Bucket:
    def __init__(self, size, per_second):
        self.size, self.rate = size * 1000, per_second   # counted in thousandths
        self.tokens, self.last = self.size, 0

    def allow(self, now):                                # now in milliseconds
        self.tokens = min(self.size, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens < 1000:
            return False
        self.tokens -= 1000
        return True

bucket = Bucket(3, 1)
for now in [0, 100, 200, 300, 1000, 1200, 4000]:
    print(now, "yes" if bucket.allow(now) else "no")
```
```cpp
#include <bits/stdc++.h>
using namespace std;

class Bucket {
    long long size, rate, tokens, last = 0;
public:
    Bucket(long long n, long long perSecond) : size(n * 1000), rate(perSecond), tokens(n * 1000) {}  // in thousandths

    bool allow(long long now) {                          // now in milliseconds
        tokens = min(size, tokens + (now - last) * rate);
        last = now;
        if (tokens < 1000) return false;
        tokens -= 1000;
        return true;
    }
};

int main() {
    Bucket bucket(3, 1);
    for (int now : {0, 100, 200, 300, 1000, 1200, 4000})
        cout << now << (bucket.allow(now) ? " yes" : " no") << "\n";
}
```
```java
public class Main {
    static class Bucket {
        final long size, rate;
        long tokens, last = 0;

        Bucket(long n, long perSecond) {
            size = n * 1000;                             // counted in thousandths
            rate = perSecond;
            tokens = size;
        }

        boolean allow(long now) {                        // now in milliseconds
            tokens = Math.min(size, tokens + (now - last) * rate);
            last = now;
            if (tokens < 1000) return false;
            tokens -= 1000;
            return true;
        }
    }

    public static void main(String[] args) {
        Bucket bucket = new Bucket(3, 1);
        for (long now : new long[]{0, 100, 200, 300, 1000, 1200, 4000})
            System.out.println(now + (bucket.allow(now) ? " yes" : " no"));
    }
}
```
```output
0 yes
100 yes
200 yes
300 no
1000 yes
1200 no
4000 yes
```

Two numbers for each user are enough: how many tokens there were, and when.

## Hard part 1: two gateways, one user

We have ten gateways. If each counts for itself, a user gets ten times the limit. So the count must be shared, and now a race appears:

```steps
redis: 1 / gate A: *1 / gate B: *1 | | One token is left. Both gateways read the count at the same moment and see 1.
redis: *0 / gate A: +yes / gate B: +yes | | Both say yes and both write 0. Two requests went through with one token.
redis: *0 / gate A: +yes / gate B: ~no | | The cure: reading, working out and writing happen as **one step** inside Redis. The second gateway sees 0.
```

Redis runs one command after the other, and a small script (Lua) counts as one command. So the whole `allow` function runs there, and nobody can slip in between. For a fixed window, `INCR` alone is enough: it adds one and returns the new number in a single step.

Add an end time to each key, so that buckets of users who have gone disappear by themselves.

## Hard part 2: a question at every request

One Redis is the limit and a single point of failure. Three improvements, one after the other:

1. **Shard by user.** All requests of a user ask the same Redis, different users ask different ones.
2. **Count locally, compare often.** Each gateway keeps a small share, for example 10 tokens of each user, and goes back to Redis for more. Nine of ten questions need no network. The limit becomes slightly inexact, which was allowed.
3. **Refuse early.** If a user is far over the limit, remember "no until 10:02" in the gateway's own memory. An attacker then costs next to nothing.

## When things break

**Redis is down.** Two choices: **fail open** (let everybody through) or **fail closed** (let nobody through). A limiter is a helper, and a broken helper must not stop the shop. So: open, with a rough local limit as a net. For log-in attempts it is the other way: there the limit **is** the security, so use the strict local count.

**The wrong people are blocked.** A college with one address looks like an attacker. So count by user after log-in, and give addresses a much higher limit.

**Clocks differ.** Let Redis use its own clock, so ten gateways do not bring ten opinions about the time.

```case
One customer, half of the traffic
A weather service noticed that 50% of all requests came from a single customer. His program had a bug: on an error it asked again at once, without a pause. An error therefore produced ten thousand requests a minute, which produced more errors.
The limiter would have stopped him after 100. But there is a second lesson: he did not know. After introducing the limit, the company also sent a mail at 80% of it: "Your program asks unusually often." Most such customers were grateful.
```

```think
Q: How would you limit log-in attempts, so that passwords cannot be guessed, without locking out the real owner?
A: If you lock an **account** after 5 wrong tries, anybody can lock out anybody, just by typing nonsense. If you only count the **address**, the attacker uses a thousand addresses.

Combine them: few tries for each pair of account and address, a higher limit for the account from everywhere, and after that not a lock but an **obstacle**: a growing pause, a puzzle, or a code by e-mail. A device that has logged in before is treated more kindly.

The owner gets in with a little effort, while for the attacker each guess becomes expensive.
```

```think
Q: Some requests are cheap, others start a report that runs for 20 seconds. Is "100 requests a minute" still fair?
A: No. A hundred reports would bring down the system, a hundred small reads would not be noticed.

Let requests cost **different numbers of tokens**: 1 for reading, 20 for a report. The bucket stays the same.

For very long work, limit something else: how many may run **at the same time**. "At most 2 reports at once per customer" protects better than any count per minute.
```

```quiz
Q: What is the weakness of a fixed window?
- [ ] It needs much memory
- [x] Twice the limit can pass around the edge between two windows
- [ ] It is hard to build
Why: The end of one window and the start of the next lie close together, and each has a fresh count.
Q: Why does a token bucket suit an app that loads a screen with ten requests?
- [x] It allows a short burst and still limits the average
- [ ] It counts the ten requests as one
- [ ] It makes the requests faster
Why: The full bucket pays for the burst, and then it fills again slowly.
Q: Two gateways read "1 token left" at the same time and both let a request through. What is the cure?
- [ ] A faster network
- [ ] Only one gateway
- [x] Read, decide and write as one step in the shared store
Why: With a script inside Redis nothing can happen between reading and writing.
Q: The counter store is down. What should the limiter of a public reading API do?
- [ ] Refuse all requests
- [x] Let requests through, with a rough local limit
- [ ] Wait until it is back
Why: It is there to protect the service. It must not become the reason why the service is down.
```
