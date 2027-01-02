## Keep the answer close

You call your grandmother for her recipe once and write it on the fridge. The next twenty times you look at the fridge. That note is a **cache**: a copy of an answer, kept in a place that is faster to reach than the original.

It works because people ask for the same things. On a shopping site a few thousand products get most of the views. Reading one from memory takes under a millisecond, while asking the database takes 5 to 50 and uses up a resource that is hard to multiply.

**The sentence to remember:** a cache makes reads cheap, and the price is that an answer may be old.

Two words measure it. A **hit** finds the answer in the cache, a **miss** does not. With a hit rate of 90% the database gets a tenth of the traffic. Raising it to 95% sounds small, and halves the database's work again.

## Caches are everywhere

One request passes many of them on its way: the browser, the CDN, the reverse proxy, the memory of the app server, a shared cache such as Redis, and the database's own memory. The closer to the user an answer is found, the cheaper it is, and the harder it is to take back.

## Who fills it? Four patterns

```diagram
col app:server App server
col c:cache Cache
col d:data Database
app > c
c > d
step app c : **Ask the cache first.** Is product 42 there? If yes, we are done in a millisecond.
step c d : **On a miss** the answer comes from the database. In *cache-aside* the app does this itself. In *read-through* the cache does it.
step d c app : The answer is stored with an end date, say five minutes, and returned. The next thousand people get it from memory.
```

| Pattern | On a write | Strong side | Weak side |
|---|---|---|---|
| Cache-aside | Write to the database, delete the cached copy | Simple, and the app survives without the cache | The first reader after a change waits |
| Read-through | The same, but the cache library does the reading | Less code in the app | Tied to what the library can do |
| Write-through | Write to cache and database together | The cache is always fresh | Every write is slower, also for things nobody reads |
| Write-behind | Write to the cache, to the database later | Very fast writes | A crash can lose the last seconds |

Most systems use cache-aside. Write-behind fits for counters and likes, and never for money.

## Delete, do not update

When a price changes, should you write the new price into the cache, or delete the old one? **Delete.** Two updates at the same time can overtake each other:

```steps
price: 100 / cache: 100 | | The price is 100 everywhere.
price: *120 / cache: 100 | | Anna sets the price to 120. Before she reaches the cache, the line stutters.
price: *110 / cache: *110 | | Ben corrects it to 110, in the database and in the cache.
price: 110 / cache: *120 | | Now Anna's old message arrives and writes 120. The cache is wrong and nothing will repair it until it expires.
price: 110 / cache: _ | | With "delete" both only remove the copy. The next reader fetches 110. The order does not matter any more.
```

Always add an end date (TTL) as well. It is the safety net for every mistake you have not thought of.

## What to throw away

Memory is small, so something must go.

- **LRU**, least recently used: remove what nobody has touched for the longest time. The usual choice.
- **LFU**, least frequently used: remove what is asked for most rarely. Better when favourites stay favourites for weeks.
- **FIFO**, first in, first out: remove the oldest. Simple, and often wrong, because old can still be popular.
- **TTL**: remove what has expired.

LRU is also a favourite coding question. It needs a hash map to find an entry and an order to know which was used last. Every language has a tool for that:

```python
from collections import OrderedDict

class LRUCache:
    def __init__(self, size):
        self.size, self.items = size, OrderedDict()

    def get(self, key):
        if key not in self.items:
            return None                    # a miss
        self.items.move_to_end(key)        # used just now
        return self.items[key]

    def put(self, key, value):
        self.items[key] = value
        self.items.move_to_end(key)
        if len(self.items) > self.size:
            self.items.popitem(last=False)  # the one not used for longest

cache = LRUCache(2)
cache.put("tea", 10)
cache.put("milk", 30)
cache.get("tea")            # tea is fresh again
cache.put("rice", 60)       # no room: milk has to go
for name in ["tea", "milk", "rice"]:
    print(name, cache.get(name) or "miss")
```
```cpp
#include <bits/stdc++.h>
using namespace std;

class LRUCache {
    size_t size;
    list<pair<string, int>> items;  // newest at the front
    unordered_map<string, list<pair<string, int>>::iterator> where;
public:
    explicit LRUCache(size_t n) : size(n) {}

    int get(const string& key) {
        auto it = where.find(key);
        if (it == where.end()) return -1;                     // a miss
        items.splice(items.begin(), items, it->second);       // used just now
        return it->second->second;
    }
    void put(const string& key, int value) {
        if (get(key) != -1) { items.front().second = value; return; }
        items.push_front({key, value});
        where[key] = items.begin();
        if (items.size() > size) {                            // the one not used for longest
            where.erase(items.back().first);
            items.pop_back();
        }
    }
};

int main() {
    LRUCache cache(2);
    cache.put("tea", 10);
    cache.put("milk", 30);
    cache.get("tea");        // tea is fresh again
    cache.put("rice", 60);   // no room: milk has to go
    for (string name : {"tea", "milk", "rice"}) {
        int price = cache.get(name);
        cout << name << " " << (price == -1 ? "miss" : to_string(price)) << "\n";
    }
}
```
```java
import java.util.*;

public class Main {
    static class LRUCache extends LinkedHashMap<String, Integer> {
        private final int size;
        LRUCache(int size) {
            super(16, 0.75f, true);   // true: keep the order of use
            this.size = size;
        }
        @Override protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
            return size() > size;     // the one not used for longest goes
        }
    }

    public static void main(String[] args) {
        LRUCache cache = new LRUCache(2);
        cache.put("tea", 10);
        cache.put("milk", 30);
        cache.get("tea");         // tea is fresh again
        cache.put("rice", 60);    // no room: milk has to go
        for (String name : List.of("tea", "milk", "rice")) {
            Integer price = cache.get(name);
            System.out.println(name + " " + (price == null ? "miss" : price));
        }
    }
}
```
```output
tea 10
milk miss
rice 60
```

## Three famous ways to fail

**Stampede** (also called breakdown). The home page is cached for 60 seconds. At second 61, five thousand requests arrive, all miss, and all ask the database for the same thing. *Cures:* let only the first one fetch and the others wait for its result, or refresh popular entries shortly before they expire.

**Penetration.** Somebody asks for product `-1`, which does not exist. It is never in the cache, so every request goes through to the database. *Cures:* cache "does not exist" too, for a short time, or ask a **Bloom filter** first. That is a small table of bits that answers "certainly not here" or "maybe here".

**Avalanche.** Ten thousand entries were stored in the same minute, so they all expire in the same minute. Or the cache itself restarts empty. *Cures:* add some random seconds to every TTL, run the cache with copies, and limit how many requests may reach the database at once.

## Hot keys

One Redis machine handles a lot, until one key gets everything: the live score of a final. All requests go to the one machine that holds it, while the others are idle. More machines do not help, as one key lives in one place.

*Cures:* keep this one value in the memory of every app server for a second or two, or store it under ten names (`score:1` to `score:10`) and let each reader pick one at random.

## When not to cache

- Things that are written as often as they are read.
- Things that must be exact at the moment of a decision: a balance when paying, the last seat.
- Things that are asked for only once.
- Anything personal under a shared address. A CDN that stores `/my-orders` shows it to the next person.

```case
Diwali sale, 8 p.m.
A shop cached the product page for ten minutes. At 8 p.m. the sale price should appear. For some it did, for others it took until 8:09, and support received thousands of angry messages with screenshots.
What they changed: the sale price got its own entry, prepared before 8 p.m. with a start time inside it. The page decides by the clock which price to show. The checkout, as always, asks the database.
The lesson: a TTL is a promise about how old an answer may be. Ask the business people, "how long may this be wrong?", and write the number down.
```

```think
Q: The database copes with 2,000 queries a second. Traffic is 20,000 requests a second and the cache has a hit rate of 95%. What happens when the cache restarts empty?
A: Normally 5% reach the database, 1,000 a second. That is fine.

With an empty cache **all** 20,000 reach it, ten times more than it can take. It stops answering, so the cache never fills, and the site stays down although the cache is healthy again.

Prepare for this: fill the cache before sending traffic, let in only part of the users at first, and put a limit in front of the database so that it keeps working at 2,000 a second while the cache warms up.
```

```think
Q: A user changes her profile photo, reloads, and sees the old one. Her friends see the new one. Where do you look?
A: If her friends see the new one, the database and the shared cache are right. The copy that is old is the one **closest to her**: her own browser.

The usual cure for files is to never change them. Save the new photo under a new name, such as `asha-8f3a.jpg`. The old one can stay in every cache for ever, because nobody asks for it any more.
```

```quiz
Q: A price changes in the database. What should happen to the cached copy?
- [ ] Overwrite it with the new price
- [x] Delete it
- [ ] Leave it and hope for the TTL alone
Why: Deletes can arrive in any order without harm. Two overwrites can leave the older price behind.
Q: A popular entry expires and thousands of requests hit the database together. What is this called?
- [x] A stampede
- [ ] Penetration
- [ ] Write-behind
Why: One missing entry sends everybody to the database at once. Let a single request fetch it for all.
Q: Which of these fits write-behind?
- [ ] Money transfers
- [ ] Exam marks
- [x] The number of views of a video
Why: Losing the last second of view counts hurts nobody. Losing a transfer does.
Q: The hit rate rises from 90% to 95%. What does the database notice?
- [ ] Almost nothing, it is only 5%
- [x] Half as many queries
- [ ] Twice as many queries
Why: It serves the misses. They fall from 10% to 5%.
```
