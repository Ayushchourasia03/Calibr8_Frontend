## When one machine cannot hold it

Followers multiply reads. When the **writes** are too many or the data no longer fits, there is one way left: cut the data into pieces and give each piece to another machine. Each piece is a **shard**, and the cutting is called **sharding** or partitioning.

A library with one million books in one room is full. So it opens four buildings: A to F, G to M, N to S, T to Z. Each building is a normal library. The only new thing is that you must know which building to go to.

Do it late. First try better indexes, a cache, moving old rows away, and a bigger machine. Sharding makes many simple things difficult, and it is hard to undo.

## The most important choice: the shard key

The shard key decides where a row lives. A good key does three things:

1. It **spreads** data and traffic evenly.
2. It **keeps together** what is asked for together, so most questions need only one shard.
3. It has **many** different values, and does not change.

| Data | Key | Good or bad? |
|---|---|---|
| Orders | `user_id` | Good: "my orders" is one shard |
| Orders | `created_at` | Bad: all of today's writes hit the last shard |
| Users | `country` | Bad: India is a thousand times larger than Malta |
| Chat messages | `chat_id` | Good: a chat is read as a whole |
| Chat messages | `sender_id` | Bad: reading one chat asks many shards |

Say the questions out loud before you choose: "Most reads are 'the last 50 messages of a chat', so I shard by chat."

## Three ways to find the shard

```diagram
col app:server App server
col r:balance Router
col s1:data Shard 1 ; s2:data Shard 2 ; s3:data Shard 3
app > r
r > s1
r > s2
r > s3
step app r : "Give me the orders of user 7,301." The app does not need to know where they are.
step r s2 : The router works it out from the key. One shard answers, the others know nothing about it.
step r s1 : But "the ten largest orders of all users" has no user in it. The router must ask **every** shard and merge the answers. The slowest one decides how long it takes.
```

- **By range**: users 1 to 1 million here, the next million there. Good for "from ... to" questions. Danger: the newest range gets all the work.
- **By hash**: work out a number from the key and use that. Spreads beautifully. "From ... to" now asks every shard.
- **By a table**: a small directory says where each key lives. You can move a single big customer to an own machine. The directory itself must never fail.

## Why "hash modulo N" hurts

The obvious formula is `shard = hash(key) % 4`. It works until you add a fifth machine. Then it is `% 5`, and almost every key has a new home. With a cache this means that everything is missing at once. With a database it means moving nearly all your data.

## Consistent hashing: the ring

Imagine a clock face. Each **server** gets a place on the clock by its hash. Each **key** gets a place too, and belongs to the next server clockwise.

Now add a server: it takes over only the keys between itself and the server before it. All the others stay where they are. Remove one, and only its keys move on to the next.

```steps
ring: *A 3 9 *B 17 22 *C 30 38 | | Three servers, A, B and C, and six keys on the ring, drawn here as a line. A key belongs to the **next server on its right**.
ring: A 3 9 *B 17 22 C 30 38 | | So 3 and 9 belong to B, and 17 and 22 to C. After C the ring starts again, so 30 and 38 belong to A.
ring: A 3 9 B +17 *D 22 C 30 38 | | Server D joins between 17 and 22. Key 17 now meets D first. Key 22 still belongs to C.
ring: ~A ~3 ~9 ~B +17 D ~22 ~C ~30 ~38 | | One key out of six had to move. With "modulo" most of them would have.
```

With only a few points on the ring, one server may get a huge arc by bad luck. So each server gets **many** places, say 100, called **virtual nodes**. The arcs even out, a stronger machine can have more of them, and when one fails its keys spread over all the others instead of burying its neighbour.

Let us measure it. 10,000 keys, four servers, then a fifth joins:

```python
from bisect import bisect

def hash32(text):
    x = 2166136261
    for c in text.encode():
        x = (x ^ c) * 16777619 & 0xFFFFFFFF
    x = (x ^ x >> 16) * 0x85EBCA6B & 0xFFFFFFFF
    return x ^ x >> 13

def ring(servers):
    return sorted((hash32(f"{s}#{v}"), s) for s in servers for v in range(100))

def owner(points, key):
    return points[bisect(points, (hash32(key), "")) % len(points)][1]

keys = [f"user:{i}" for i in range(10000)]
four, five = list("ABCD"), list("ABCDE")

moved = sum(four[hash32(k) % 4] != five[hash32(k) % 5] for k in keys)
print(f"modulo: {moved} of 10000 keys move")

old, new = ring(four), ring(five)
moved = sum(owner(old, k) != owner(new, k) for k in keys)
print(f"ring: {moved} of 10000 keys move")
```
```cpp
#include <bits/stdc++.h>
using namespace std;
using Ring = vector<pair<uint32_t, string>>;

uint32_t hash32(const string& text) {
    uint32_t x = 2166136261u;
    for (unsigned char c : text) x = (x ^ c) * 16777619u;
    x = (x ^ x >> 16) * 0x85EBCA6Bu;
    return x ^ x >> 13;
}

Ring makeRing(const string& servers) {
    Ring points;
    for (char s : servers)
        for (int v = 0; v < 100; v++) points.push_back({hash32(string(1, s) + "#" + to_string(v)), string(1, s)});
    sort(points.begin(), points.end());
    return points;
}

string owner(const Ring& points, const string& key) {
    auto it = lower_bound(points.begin(), points.end(), make_pair(hash32(key), string()));
    return it == points.end() ? points[0].second : it->second;
}

int main() {
    string four = "ABCD", five = "ABCDE";
    Ring before = makeRing(four), after = makeRing(five);
    int modulo = 0, ring = 0;
    for (int i = 0; i < 10000; i++) {
        string key = "user:" + to_string(i);
        modulo += four[hash32(key) % 4] != five[hash32(key) % 5];
        ring += owner(before, key) != owner(after, key);
    }
    cout << "modulo: " << modulo << " of 10000 keys move\n";
    cout << "ring: " << ring << " of 10000 keys move\n";
}
```
```java
import java.util.*;

public class Main {
    static long hash32(String text) {
        int x = (int) 2166136261L;
        for (char c : text.toCharArray()) x = (x ^ c) * 16777619;
        x = (x ^ x >>> 16) * 0x85EBCA6B;
        return (x ^ x >>> 13) & 0xFFFFFFFFL;
    }

    static TreeMap<Long, Character> ring(String servers) {
        TreeMap<Long, Character> points = new TreeMap<>();
        for (char s : servers.toCharArray())
            for (int v = 0; v < 100; v++) points.put(hash32(s + "#" + v), s);
        return points;
    }

    static char owner(TreeMap<Long, Character> points, String key) {
        var next = points.ceilingEntry(hash32(key));
        return (next != null ? next : points.firstEntry()).getValue();
    }

    public static void main(String[] args) {
        String four = "ABCD", five = "ABCDE";
        var before = ring(four);
        var after = ring(five);
        int modulo = 0, moved = 0;
        for (int i = 0; i < 10000; i++) {
            String key = "user:" + i;
            if (four.charAt((int) (hash32(key) % 4)) != five.charAt((int) (hash32(key) % 5))) modulo++;
            if (owner(before, key) != owner(after, key)) moved++;
        }
        System.out.println("modulo: " + modulo + " of 10000 keys move");
        System.out.println("ring: " + moved + " of 10000 keys move");
    }
}
```
```output
modulo: 8082 of 10000 keys move
ring: 2013 of 10000 keys move
```

A perfect split would move 2,000 keys, the fifth part that the new server should own. The ring comes close, and modulo moves four times as many.

Many systems use a cousin of this idea: cut the data into a **fixed number of small buckets** from the start, say 1,024, and give each server a number of whole buckets. A new server takes some buckets from everybody. Redis Cluster does this with 16,384 slots.

## The celebrity problem

Even a perfect key cannot help when **one** value gets everything. If posts are sharded by author, the shard of a film star glows while the others are cold.

- **Cache** what is read by everyone.
- **Split the one hot key**: store its counter as ten rows, `likes:42:0` to `likes:42:9`, add to one at random, and sum all ten when reading.
- **Give it its own machine.** The directory method makes this easy.

## What gets harder

| Before | After |
|---|---|
| `JOIN` orders with products | Join in the app, or store what you need twice |
| One transaction over two users | The two may live on different shards, see the lesson on sagas |
| `COUNT(*)` of everything | Ask all shards, or keep the total somewhere |
| Automatic row numbers | Two shards would give out the same one, see the ID generator |
| A unique e-mail address | Only unique inside one shard, so a separate lookup table is needed |

```case
The shard that grew by itself
A company that makes software for schools sharded by school. Fair and simple: no question ever needs two schools. Then a chain with 900 branches signed up and was stored as **one** school. It was larger than all the others on its shard together.
Hashing could not help, as it was a single key. They added a second part to the key for this customer, `school + branch`, and moved it in the background: copy the old rows, write new ones to both places, compare, switch the reads, then delete the old.
Plan from the first day how a shard can be split or moved. You will need it.
```

```think
Q: You shard the users by `user_id`. People log in with their e-mail address. How do you find the right shard?
A: The e-mail does not say where the user lives, and asking all shards on every log-in is slow.

Keep a second, small table: **e-mail → user_id**, sharded by the hash of the e-mail. Log-in asks this table first and then the right user shard: two quick questions instead of a hundred. The same table also guarantees that an e-mail exists only once.

This is a **global index**. Its price: creating a user now writes to two places.
```

```think
Q: A taxi app wants "all drivers near me". Should you shard drivers by `driver_id` or by area?
A: By id, every search would ask every shard, thousands of times a second. By **area**, one or two shards answer.

But areas are not equal: the centre of Mumbai has more drivers than a whole state. So use small squares and put many of them on each shard, so that busy squares can move. And drivers change their area while they drive, which means that a row moves between shards. The ride-hailing case study solves this.
```

```quiz
Q: Which shard key is best for the messages of a chat app that mostly shows "the last 50 of this chat"?
- [ ] The time of the message
- [x] The chat
- [ ] The country of the sender
Why: All messages of a chat are on one shard, and there are very many chats to spread.
Q: You use `hash(key) % 4` and add a fifth server. What happens?
- [ ] A fifth of the keys move
- [ ] Nothing moves
- [x] About four fifths of the keys move
Why: A key stays only if it has the same rest for 4 and for 5, which is true for one in five.
Q: What are virtual nodes good for?
- [x] They even out the shares, and spread the work of a failed server over all others
- [ ] They save electricity
- [ ] They make hashing faster
Why: With many small arcs for each server, luck averages out and nobody inherits a whole neighbour.
Q: Orders are sharded by user. Which question becomes expensive?
- [ ] All orders of user 7
- [x] The ten most sold products
- [ ] The last order of user 7
Why: It has no user in it, so every shard must be asked and the answers merged.
```
