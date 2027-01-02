## The task

"Design a service like Bitly. People paste a long address and get a short one. Whoever opens the short one lands on the long one."

It sounds like an exercise for an afternoon, and that is why it is asked so often: it is small enough to finish and has enough corners to go deep.

### Questions to ask, with the answers we will assume

| You ask | Answer |
|---|---|
| Can people choose their own ending, like `/diwali-sale`? | Yes, if it is free |
| Do links expire? | Optionally |
| Do we count the clicks? | Yes, for the owner, a minute late is fine |
| How long may the redirect take? | Under 100 ms |
| What is worse: no new links for an hour, or old links not working? | Old links must **always** work. They are printed on posters |

The last answer shapes the design. Reading and creating have different importance.

## The numbers

```calc
people=10000000
write=0.1 links made
read=10 links opened
bytes=500
years=5
```

- About 12 new links a second on average. That is nothing.
- Over 1,000 redirects a second, over 3,000 in the busy hour. Easy with a cache.
- Under 1 TB in five years. One database could hold it.

So this is **not a storage problem and not a write problem**. It is about short codes that never repeat, and redirects that are quick and never fail.

How long must a code be? With `a-z`, `A-Z` and `0-9` there are 62 signs.

| Length | Possible codes |
|---|---|
| 5 | 916 million |
| 6 | 57 billion |
| 7 | 3.5 trillion |

In five years we make 1.8 billion links. Six signs are enough, and with seven nobody can find working links by trying.

## The API and the data

- `POST /links` with `{ "url": "https://...", "alias": "diwali-sale" }` gives back `201` and the short address.
- `GET /x7Kp2` answers with a redirect.
- `GET /links/x7Kp2/stats` gives the clicks.

One table does it: `code` (primary key), `url`, `owner_id`, `created_at`, `expires_at`.

The only question asked thousands of times a second is "which URL belongs to this code?" One key, one answer. A relational database does this well, and so does a key-value store. We take PostgreSQL, as the unique key on `code` gives us safety for free, and say when we would change: with a hundred times more links.

## The first version

```diagram
col u:client Visitor
col cdn:cdn CDN ; lb:balance Load balancer
col app:server Redirect service ; mk:server Link maker
col c:cache Cache ; d:data Links
u > lb
u > cdn
cdn > app
lb > mk
app > c
mk > d
app > d
step u cdn app c : Somebody opens `/x7Kp2`. The redirect service asks the cache first. Popular links are nearly always there.
step app d : If not, it asks the database, puts the answer into the cache and redirects.
step u lb mk d : Making a link takes another way: the link maker finds a free code and stores the row.
```

## Hard part 1: a code that nobody else has

**Way A: hash the address.** Take a hash of the long URL and use its first seven signs. The same address always gives the same code, which sounds nice. But two addresses can give the same seven signs, so you must check and try again. And two customers who shorten the same page want separate statistics.

**Way B: throw dice.** Choose seven random signs and insert them. If the unique key complains, throw again. With 1.8 billion codes out of 3.5 trillion, a collision happens about once in 2,000 tries. Simple and good.

**Way C: count.** Every link gets the next number, and the number is written in base 62. There is never a collision. Number 125 becomes `21`, and two billion still fit into six signs.

```python
SIGNS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def to_code(n):
    code = ""
    while True:
        n, rest = divmod(n, 62)
        code = SIGNS[rest] + code
        if n == 0:
            return code

def to_number(code):
    n = 0
    for sign in code:
        n = n * 62 + SIGNS.index(sign)
    return n

for n in [7, 125, 1000000, 2000000000]:
    print(n, to_code(n), to_number(to_code(n)))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

const string SIGNS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

string toCode(long long n) {
    string code;
    do {
        code += SIGNS[n % 62];
        n /= 62;
    } while (n > 0);
    reverse(code.begin(), code.end());
    return code;
}

long long toNumber(const string& code) {
    long long n = 0;
    for (char sign : code) n = n * 62 + (long long)SIGNS.find(sign);
    return n;
}

int main() {
    for (long long n : {7LL, 125LL, 1000000LL, 2000000000LL})
        cout << n << " " << toCode(n) << " " << toNumber(toCode(n)) << "\n";
}
```
```java
public class Main {
    static final String SIGNS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

    static String toCode(long n) {
        StringBuilder code = new StringBuilder();
        do {
            code.append(SIGNS.charAt((int) (n % 62)));
            n /= 62;
        } while (n > 0);
        return code.reverse().toString();
    }

    static long toNumber(String code) {
        long n = 0;
        for (char sign : code.toCharArray()) n = n * 62 + SIGNS.indexOf(sign);
        return n;
    }

    public static void main(String[] args) {
        for (long n : new long[]{7, 125, 1000000, 2000000000L})
            System.out.println(n + " " + toCode(n) + " " + toNumber(toCode(n)));
    }
}
```
```output
7 7 7
125 21 125
1000000 4c92 1000000
2000000000 2blNmw 2000000000
```

Counting has two weaknesses. Codes can be **guessed**: after `21` comes `22`, and a stranger walks through all your links. And one counter for all servers is a single place that everybody waits for.

**Our choice:** counting, with two repairs. Each server fetches a **block** of 1,000 numbers at a time, so it needs the counter only once for every thousand links. If it crashes, some numbers are never used, which does not matter. And before converting, the number is **mixed** in a way that can be reversed, so neighbours look nothing alike.

Random codes are an equally good answer. What counts is that you can name the price of each.

## Hard part 2: which redirect?

| | `301` moved for good | `302` moved for now |
|---|---|---|
| The browser | Remembers it and does not ask us again | Asks us every time |
| Our load | Smaller | Larger |
| Counting clicks | We miss all repeats | We see every one |
| Changing the target later | Too late for those who remember | Works |

As the owner wants statistics and may correct a mistake, we take `302`. A candidate who says "it depends on whether we need to count" has understood it.

## Hard part 3: counting without slowing down

`UPDATE links SET clicks = clicks + 1` at every click would make a redirect wait for a write, and a popular link would become a **hot row** with a thousand people in line.

```diagram
col app:server Redirect service
col q:queue Click events
col w:worker Counter
col s:data Statistics
app ~> q ~> w > s
step app q : The service sends the redirect at once, and drops a small note into the queue: code, time, country, device.
step q w : A worker collects the notes for some seconds. A thousand clicks on the same link become **one** line: "+1000".
step w s : It writes one row for each link and minute. The owner sees the numbers a minute later, as agreed.
```

If the queue is down, we lose some clicks, and the redirect still works. That is the right order of importance.

## When things break

- **The cache is gone**: the database must carry 3,000 reads a second by primary key. It can. Keep a read copy ready.
- **The database is gone**: links in the cache still work. A copy in another zone takes over. No new links for a few minutes is acceptable.
- **One link goes viral**: everything hits one key. Keep the hottest links in the memory of each server for some seconds, or let the CDN answer.
- **Bad people**: short links hide dangerous pages. Check new addresses against lists of known bad sites, limit how many links one account can make, and be able to switch a link off at once.

```case
The short name that came back
A company let expired codes be used again "to save space". A code printed in 50,000 school books had expired and was given to somebody else, who pointed it at a gambling site.
With 3.5 trillion codes there is nothing to save. Never give a code out twice. An expired link shows a friendly page that says it has expired.
```

```think
Q: How would you let people choose their own ending, such as `/diwali-sale`?
A: Put it into the **same table** as a normal code. The unique key decides who was first, in a single step: insert, and if that fails, say "already taken".

Keep both kinds apart so that the counter never produces a word somebody has chosen: generated codes have exactly seven signs, own names must be longer, or contain a hyphen.

And reserve words you need yourself: `login`, `admin`, `help`, `api`.
```

```think
Q: The interviewer says: "Now a hundred times more." What changes?
A: 300,000 redirects a second and 1,000 new links a second. Storage is near 100 TB.

- **Redirects**: still easy to spread, since a link hardly ever changes. More servers, a cluster of caches, and answers from the CDN in many cities.
- **Storage**: now shard, by code. Each request has the code in it, so it always knows its shard. Or change to a key-value store that does this by itself.
- **Counter**: with blocks of 10,000 numbers it is asked less than once a second. It remains small, but needs a replacement ready.

The drawing stays the same. That is the sign of a good first version.
```

```quiz
Q: Why is this system simple to cache?
- [ ] The links are short
- [x] A link is read very often and hardly ever changes
- [ ] There are only a few links
Why: Few changes mean hardly any old copies, and most visitors want the same popular links.
Q: The owner wants to count every click. Which redirect fits?
- [ ] 301
- [x] 302
- [ ] 404
Why: With 301 the browser remembers the way and no longer asks you.
Q: What is the weakness of plain counting for the codes?
- [ ] Two links can get the same code
- [ ] Numbers run out quickly
- [x] The next code can be guessed
Why: Neighbouring numbers give neighbouring codes, so strangers can walk through all links. Mix the number first.
Q: The queue for clicks is down. What should happen to a visitor?
- [x] The redirect works as always, and this click may not be counted
- [ ] An error, as the click must be counted
- [ ] The visitor waits until the queue is back
Why: The redirect is the promise. Statistics are nice to have.
```
