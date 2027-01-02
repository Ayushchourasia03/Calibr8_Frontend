## The task

"Design a program that visits web pages, saves them, finds the links in them, and visits those as well. For a billion pages a month."

In four lines: take an address, load the page, put its links into the list, repeat. A student writes that in an evening. The question is what goes wrong when it runs for a month.

### Questions to ask

| You ask | Answer |
|---|---|
| What is it for? | A search engine |
| How many pages? | 1 billion a month |
| Only text? | Only HTML, no pictures or videos |
| Must pages be visited again? | Yes, news often, others rarely |
| May we take everything? | No. We follow the wishes of each site |

## The numbers

- 1 billion a month are **400 pages a second**, all the time.
- 100 KB for a page: 100 TB a month. Packed about 25 TB.
- If a page takes 1 second, 400 have to be loading at the same time. That is little: one machine with good code can wait for thousands.
- Each page has about 50 links: **20,000 found addresses a second**. Nearly all are known already.

The last line surprises most people. The frequent question is not "load this page" but "**have I seen this address before?**"

## The circle

```diagram
col d:id Name lookup ; w:worker Loaders ; f:queue To visit
col o:outside Web sites ; s:files Saved pages ; n:search Seen before?
col _ ; p:worker Link finder ; _
w > d
f > w
w > o
w > s
s ~> p
p > n
n > f
step f w : A loader takes the next address. The list decides the order and how often a site may be visited.
step w o : It loads the page. The name of the site has been looked up and remembered before.
step w s : The page is saved. From now on we never need to load it again if a later step fails.
step s p : Separately from it, the link finder reads the page and takes out all links.
step p n f : It brings each link into the same form and asks: seen before? Only new ones go back to the list. The circle is closed.
```

Saving comes before reading the links. If the link finder has a mistake, you repair it and run it over the saved pages, without bothering anybody's server.

## Hard part 1: being polite

A page often has 50 links to **the same** site. A simple list would send hundreds of loaders to a small shop at the same moment. For its owner this is an attack.

Rules:

1. Read the file `robots.txt` of each site. It says what is not wanted. Remember it for a day.
2. **Never more than one request at a time to one site**, and then a pause, for example ten times as long as the answer took. A slow site is left in peace for longer.
3. Say who you are, with a page where the owner can complain.

So the list of addresses is not one queue but **one small queue for each site**, and a clock that says when each may be used again.

```steps
shop: *a1 a2 a3 / news: b1 b2 / blog: c1 | | Each site has its own queue. A loader takes the first address of the shop.
shop: ~wait a2 a3 / news: *b1 b2 / blog: c1 | | The shop now has a pause. The next loader takes the news site, though a2 was found earlier.
shop: ~wait a2 a3 / news: ~wait b2 / blog: *c1 | | Many sites at once, and each of them slowly. That is how 400 pages a second and good manners fit together.
```

**Splitting over machines:** by the hash of the **site**. Then one machine alone is responsible for each site and can keep the pause without asking the others. It also needs to look up the site's name only once.

## Hard part 2: what comes first?

There will always be more addresses than time. So in front of the queues for the sites there are several for **importance**. What makes a page important? Many others link to it, it is near the start page of its site, or it changes often.

Loaders take mostly from the important ones and sometimes from the others, so that nobody waits for ever.

**Coming back:** each page gets its own rhythm. Has it changed since the last visit? Then come twice as soon. Unchanged? Then wait twice as long. After a few rounds the news page is visited every ten minutes and the page about a castle once in three months. And ask cheaply: "has it changed since Tuesday?" A good server answers with a short 304.

## Hard part 3: seen before?

After a year there are 10 billion addresses. At 100 bytes that is 1 TB, too much for memory, and 20,000 disk lookups a second hurt.

First bring all addresses into **one form**: small letters in the name, without `#part`, without `utm_source`, the parameters sorted. Otherwise the same page is five pages.

Then a **Bloom filter**. It is a long row of bits, all 0. For each address you calculate a few places and set them to 1. To ask, look at the same places:

- One of them is 0: **certainly never seen.**
- All are 1: **probably** seen. They might also have been set by others.

```python
SIZE = 1000
bits = [False] * SIZE

def places(url):
    out = []
    for seed in (31, 131, 1313):        # three different calculations
        h = 7
        for ch in url:
            h = (h * seed + ord(ch)) % 1000003
        out.append(h % SIZE)
    return out

def add(url):
    for p in places(url):
        bits[p] = True

def maybe_seen(url):
    return all(bits[p] for p in places(url))

for n in range(100):
    add(f"shop.in/item/{n}")

missed = sum(not maybe_seen(f"shop.in/item/{n}") for n in range(100))
wrong = sum(maybe_seen(f"news.in/story/{n}") for n in range(10000))
print("known but not recognised:", missed)
print("new but taken for known:", wrong, "of 10000")
```
```cpp
#include <bits/stdc++.h>
using namespace std;

const int SIZE = 1000;
vector<bool> bits_(SIZE, false);

vector<int> places(const string& url) {
    vector<int> out;
    for (long long seed : {31, 131, 1313}) {        // three different calculations
        long long h = 7;
        for (char ch : url) h = (h * seed + ch) % 1000003;
        out.push_back(h % SIZE);
    }
    return out;
}

void add(const string& url) {
    for (int p : places(url)) bits_[p] = true;
}

bool maybeSeen(const string& url) {
    for (int p : places(url)) if (!bits_[p]) return false;
    return true;
}

int main() {
    for (int n = 0; n < 100; n++) add("shop.in/item/" + to_string(n));

    int missed = 0, wrong = 0;
    for (int n = 0; n < 100; n++) missed += !maybeSeen("shop.in/item/" + to_string(n));
    for (int n = 0; n < 10000; n++) wrong += maybeSeen("news.in/story/" + to_string(n));
    cout << "known but not recognised: " << missed << "\n";
    cout << "new but taken for known: " << wrong << " of 10000\n";
}
```
```java
public class Main {
    static final int SIZE = 1000;
    static boolean[] bits = new boolean[SIZE];

    static int[] places(String url) {
        long[] seeds = {31, 131, 1313};             // three different calculations
        int[] out = new int[seeds.length];
        for (int i = 0; i < seeds.length; i++) {
            long h = 7;
            for (char ch : url.toCharArray()) h = (h * seeds[i] + ch) % 1000003;
            out[i] = (int) (h % SIZE);
        }
        return out;
    }

    static void add(String url) {
        for (int p : places(url)) bits[p] = true;
    }

    static boolean maybeSeen(String url) {
        for (int p : places(url)) if (!bits[p]) return false;
        return true;
    }

    public static void main(String[] args) {
        for (int n = 0; n < 100; n++) add("shop.in/item/" + n);

        int missed = 0, wrong = 0;
        for (int n = 0; n < 100; n++) if (!maybeSeen("shop.in/item/" + n)) missed++;
        for (int n = 0; n < 10000; n++) if (maybeSeen("news.in/story/" + n)) wrong++;
        System.out.println("known but not recognised: " + missed);
        System.out.println("new but taken for known: " + wrong + " of 10000");
    }
}
```
```output
known but not recognised: 0
new but taken for known: 266 of 10000
```

The mistake goes in one direction only, and it is the harmless one: now and then a new page is left out. Our small program uses 10 bits for each address and is wrong in fewer than 3 of 100 cases. Real filters look at seven places instead of three and get down to about 1 in 100. With 10 bits each, 10 billion addresses need only about **12 GB**. That fits into memory.

**The same content at different addresses** is another matter. Compare a hash of the text. For pages that are only nearly the same (another date, another advertisement) there are hashes that are similar for similar texts, such as SimHash.

## Hard part 4: traps

The web is not built for programs, and some of it is built against them.

- **Calendars** with a link "next month", for ever. So limit the depth and the number of pages for each site.
- **Endless addresses**: `/a/b/a/b/a/b/...`. Limit the length and look for repetitions.
- **Files without an end**: stop after, say, 5 MB and 30 seconds.
- **Redirects in a circle**: stop after five.
- **Addresses inside your own network**: a page links to `http://10.0.0.5/admin`, and your loader sits **inside**. Refuse all private addresses, and check after the name lookup, not before. This attack has a name: SSRF.

```story
The web has no last page
In July 2008 Google wrote that its systems had counted one trillion different addresses on the web, that is a one with twelve zeros. In the same article the engineers explained why the number means little: many addresses lead to the same content, and some pages are made by programs without an end.
Their example is the calendar with the link "next day". Whoever follows it finds a new page each time, and this never stops. So strictly speaking the web is infinitely large.
A crawler is therefore never finished. The good question is not "have we got everything?" but "are we spending our time on the right pages?"
Source: Google, We knew the web was big | https://googleblog.blogspot.com/2008/07/we-knew-web-was-big.html
```

## When things break

- **A loader dies** with an address in its hand: the address is given out again after some minutes. Loading a page twice does no harm.
- **The list dies**: it is on disk, and a copy is made every few minutes. Losing two minutes of found addresses is acceptable, as they will be found again.
- **A site is down**: try again after an hour, a day, a week. Then forget it.

```think
Q: More and more sites build their content with JavaScript. The HTML you load is nearly empty. What do you do?
A: Run the page in a real browser without a window (headless). That costs 10 to 50 times more time and memory than loading a file.

So not for everybody: load simply first. If there is hardly any text in it but much script, put the address into a **second queue** for the few expensive browser machines. Remember for each site whether it needs this.

Cheap way first, expensive way only where necessary: you can use this pattern in nearly every design.
```

```think
Q: Your manager wants it ten times faster. Where do you look first?
A: Measure where the time goes. Mostly the loaders **wait**: for names, for connections, for slow sites. So:

1. Remember the names of sites in your own memory. A lookup can take 200 ms.
2. Keep connections open for the next page of the same site.
3. More pages at the same time for each machine, as waiting costs almost nothing.
4. Stand near the sites: loaders in Europe for European pages.

And one limit stays: the politeness rule. A site with a million pages and a pause of one second takes 12 days, no matter how many machines you have. More speed is only possible with **more different sites**.
```

```quiz
Q: Why does each site have its own queue?
- [x] So that no site gets many requests at once
- [ ] So that the addresses are sorted by name
- [ ] So that pages can be saved faster
Why: The pause is kept for each site, while the loaders work on many others.
Q: The Bloom filter says "never seen". How sure is that?
- [ ] About 99%
- [x] Completely
- [ ] It depends on the size of the page
Why: If the address had been added, all its places would be 1. Only "seen" can be wrong.
Q: How do you split the work over 50 machines?
- [ ] By the date of the page
- [ ] At random
- [x] By the hash of the site
Why: One machine is then responsible for a whole site and can keep the pause by itself.
Q: A page links to `http://10.0.0.5/admin`. What should the loader do?
- [ ] Load it, as it is a normal link
- [x] Refuse, as it is an address inside a private network
- [ ] Load it more slowly
Why: The loader stands inside your network and could reach things that outsiders must not see.
```
