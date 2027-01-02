## The task

"While somebody types into the search box, show ten suggestions. After every letter."

You use this dozens of times a day. It seems to be a search, but it is something else: a search may take half a second, whereas a suggestion that comes after the next letter has been typed is useless.

### Questions to ask

| You ask | Answer |
|---|---|
| How quick? | Under 100 ms, including the way |
| Which order? | What is searched for most often |
| How fresh? | A new trend may appear after an hour |
| Typing mistakes? | Later |
| Personal? | The same for all at first |
| Anything forbidden? | Yes: insults, names of private persons |

## The numbers

Say 1 crore people search 10 times a day. Each types about 20 letters. Without any tricks this makes 20 questions for every search: **2 billion a day, 23,000 a second**, and 70,000 in the busy hour. The actual searches are only a twentieth of it.

So it is a system that only reads, extremely often, with very small answers, and everything must already be **worked out** beforehand.

How much data? Say 10 crore different search texts of 20 letters: 2 GB of text. It fits into memory, even several times.

## Why not simply ask the database?

`SELECT text FROM searches WHERE text LIKE 'pho%' ORDER BY count DESC LIMIT 10`

The index finds the beginning quickly. But "pho" has perhaps 300,000 continuations, and all of them have to be sorted by count. For "p" it is millions. The **shortest** inputs are the most expensive ones, and they are also the most frequent.

## A tree of letters with answers inside

A **trie** is a tree in which every step is a letter. The words that begin with "ca" are all below the node "c → a".

```diagram
col r:search start
col c:search c ; d:search d
col ca:search ca ; do:search do
col car:data car, 90 ; cat:data cat, 60 ; dog:data dog, 70
r > c
r > d
c > ca
d > do
ca > car
ca > cat
do > dog
step r c ca : Somebody types "ca". Two steps down, and we are at the right node.
step ca car : Everything below it begins with "ca": car, cat, and in reality a hundred thousand more.
step r c ca : Walking through all of them takes too long. So each node **stores its ten best answers**. Now two steps are really all there is.
```

Storing the best ten in every node costs memory and makes the answer immediate. This is the main idea of the whole design: **do the work when building, not when asking.**

Even simpler, and better for many machines: forget the tree and keep a big hash map, `"ca" → ten suggestions`. Same content, one lookup.

```python
def build(counts, best=3):
    top = {}
    for text, _ in sorted(counts.items(), key=lambda x: (-x[1], x[0])):
        for end in range(1, len(text) + 1):
            row = top.setdefault(text[:end], [])
            if len(row) < best:          # the most frequent come first
                row.append(text)
    return top

counts = {"car": 90, "cart": 40, "card": 75, "cat": 60, "dog": 70, "door": 20}
top = build(counts)
for typed in ["c", "car", "cart", "do", "x"]:
    print(typed, top.get(typed, []))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

unordered_map<string, vector<string>> build(vector<pair<string, int>> counts, size_t best = 3) {
    sort(counts.begin(), counts.end(), [](const auto& a, const auto& b) {
        return a.second != b.second ? a.second > b.second : a.first < b.first;
    });
    unordered_map<string, vector<string>> top;
    for (auto& [text, count] : counts)
        for (size_t end = 1; end <= text.size(); end++) {
            auto& row = top[text.substr(0, end)];
            if (row.size() < best) row.push_back(text);   // the most frequent come first
        }
    return top;
}

int main() {
    auto top = build({{"car", 90}, {"cart", 40}, {"card", 75}, {"cat", 60}, {"dog", 70}, {"door", 20}});
    for (string typed : {"c", "car", "cart", "do", "x"}) {
        cout << typed << " [";
        auto& row = top[typed];
        for (size_t i = 0; i < row.size(); i++) cout << (i ? ", " : "") << "'" << row[i] << "'";
        cout << "]\n";
    }
}
```
```java
import java.util.*;
import java.util.stream.*;

public class Main {
    static Map<String, List<String>> build(Map<String, Integer> counts, int best) {
        List<String> order = new ArrayList<>(counts.keySet());
        order.sort((a, b) -> counts.get(b) != (int) counts.get(a) ? counts.get(b) - counts.get(a) : a.compareTo(b));
        Map<String, List<String>> top = new HashMap<>();
        for (String text : order)
            for (int end = 1; end <= text.length(); end++) {
                List<String> row = top.computeIfAbsent(text.substring(0, end), k -> new ArrayList<>());
                if (row.size() < best) row.add(text);   // the most frequent come first
            }
        return top;
    }

    public static void main(String[] args) {
        Map<String, Integer> counts = Map.of("car", 90, "cart", 40, "card", 75, "cat", 60, "dog", 70, "door", 20);
        Map<String, List<String>> top = build(counts, 3);
        for (String typed : List.of("c", "car", "cart", "do", "x"))
            System.out.println(typed + " " + top.getOrDefault(typed, List.of()).stream().map(s -> "'" + s + "'").collect(Collectors.joining(", ", "[", "]")));
    }
}
```
```output
c ['car', 'card', 'cat']
car ['car', 'card', 'cart']
cart ['cart']
do ['dog', 'door']
x []
```

## The design

```diagram
col u:client Search box
col cdn:cdn CDN ; s:server Search itself
col a:server Suggest servers ; l:queue Search log
col m:cache Ready answers ; b:worker Builder
u > cdn > a > m
u > s
s ~> l ~> b
b > m
step u cdn : The letters "ca" go to the nearest edge server. Popular beginnings are answered right there.
step cdn a m : Otherwise a suggest server looks it up in memory. One key, one answer.
step u s l : When somebody really searches, the text goes into a log. Only finished searches count, not half-typed words.
step l b m : Every hour the builder counts the log, makes a new table of answers and replaces the old one in one go.
```

Reading and building are completely separate. The reading side never writes, so it can be copied as often as you like, and a mistake in the builder leaves the old answers standing.

## Hard part 1: fewer questions

The cheapest request is the one that is never sent. Most of the work can be saved **on the phone**:

- **Wait for a pause**: ask only when nobody has typed for 100 ms. Fast typists then cause 5 questions instead of 20.
- **Remember**: whoever deletes a letter gets the old answer from the browser's own memory.
- **Use what you have**: if the answer for "cart" had only 4 entries, then the one for "carto" must be among them. No question needed.
- **Let it be cached**: the answer for "ca" is the same for everybody and may live in the CDN for an hour. The 1,000 most frequent beginnings cover a large part of all questions.

And a trap: answers can **overtake** each other. The one for "ca" arrives after the one for "cat" and replaces the right list with the wrong one. Number the questions and ignore answers that are older than what is shown.

## Hard part 2: counting a billion searches

You need not count every one. If only one in 100 is written down, the order of the frequent ones stays the same, and the log is a hundred times smaller.

Count so that the new weighs more than the old: each week multiply the old counts by a half and add the new ones. Otherwise "world cup 2023" would be at the top for ever.

**And what about something that happens now?** An earthquake cannot wait for the hourly table. A second, small counter looks only at the last ten minutes and finds texts that are suddenly searched ten times more often. The suggest server mixes two or three of those into the ready list.

## Hard part 3: what may not be suggested

A suggestion looks as if **you** had said it. So every text goes through a filter before it is added: insults, private persons, dangerous things. Two places:

- **When building**: a list and a model remove what is not allowed.
- **When answering**: a small list of blocked texts in memory, which takes effect within a minute. The hourly table is too slow if a newspaper is calling.

Only accept texts that many **different** people have searched for. That keeps out private things, such as somebody's phone number, and people who want to push their own shop by searching for it a million times.

## More than one machine

2 GB of text with ready answers for each beginning become about 50 to 100 GB. That is possible on one large machine, but splitting is easier.

Splitting by first letter sounds natural and is bad: "s" has far more than "x". Split by the **hash of the whole beginning**: all parts are equally full, and as each question is exactly one key, only one part has to be asked.

## When things break

- **A suggest server dies**: the others have the same data.
- **The builder fails**: the answers are some hours old. Nobody notices. An alarm rings if the table is older than a day.
- **A new table is broken**: keep the last three, and test the new one with a hundred known beginnings before it goes live.
- **Everything is down**: then there are no suggestions. The search box must work without them.

```case
Suggesting what is out of stock
A shop built suggestions from the searches of its customers. Very often they led to an empty page: thousands had searched for a game console that the shop did not have.
They changed the weight: not "how often searched" but "how often searched **and then something was bought**". The sales through search rose by more than any change of the ranking had brought.
Ask what the suggestions are for. They should not only guess what you type, but help you to arrive.
```

```think
Q: How would you make the suggestions personal, without working out a separate table for every user?
A: Mix at the last moment. The server gets the ten (or better fifty) general answers for "ca" and, from the user's own small list, the last 100 searches that begin with "ca". It puts the personal ones on top and fills up with general ones.

The large table stays the same for all and can still be cached. The personal list is tiny and can even stay **on the phone**, which is quicker and better for privacy.
```

```think
Q: Somebody types "ihpone". How could you still suggest "iphone"?
A: Simple and good: take **typical mistakes from your own log**. Many people type "ihpone", get nothing, correct it, and search for "iphone". From such pairs you learn a table "ihpone → iphone", which the builder puts into the ready answers.

Working out all words at a distance of one or two letters during typing is possible too, but much more expensive. Do it only when the ready table has no answer.
```

```quiz
Q: Why are the ten best answers stored at every beginning?
- [ ] It saves memory
- [x] So that nothing has to be searched or sorted while somebody types
- [ ] So that the answers are always new
Why: It costs memory and building time, and makes the answer a single lookup.
Q: Which input is the hardest for a plain database query?
- [x] One letter
- [ ] Ten letters
- [ ] A word that does not exist
Why: Millions of texts begin with a single letter, and all of them would have to be sorted.
Q: The answer for "ca" arrives after the one for "cat". What should the app do?
- [ ] Show the newest arrival
- [ ] Show both lists
- [x] Ignore it
Why: It belongs to an older question. Number the questions and only accept the latest.
Q: Why is splitting the data by first letter a bad idea?
- [ ] Letters cannot be split
- [x] Some letters have far more searches than others
- [ ] The trie would be lost
Why: The machine for "s" would be overloaded while the one for "x" sleeps. A hash spreads evenly.
```
