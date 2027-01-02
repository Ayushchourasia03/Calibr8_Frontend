## The idea: look it up, don't search

To check whether a name is on a guest list of 1,000 people, you could read the list from the top. Or you could have a smart doorman who computes a shelf number from the name and looks only at that shelf.

That is hashing. A **hash function** turns a key into a shelf number. Storing and finding a key then takes about the same short time, no matter how many keys there are.

| Structure | Python | C++ | Java | Holds |
|---|---|---|---|---|
| Hash set | `set` | `unordered_set` | `HashSet` | Keys: "have I seen this?" |
| Hash map | `dict` | `unordered_map` | `HashMap` | Key and value: "what do I know about this?" |

Adding, finding and removing cost `O(1)` on average. The price is memory: you store up to `n` keys.

**The sentence to remember:** if your slow solution has an inner loop that only searches for something, a hash map can replace that loop.

## Seen before?

The simplest use is a set of everything you have met. Does an array contain a duplicate? Walk through it once. If an item is already in the set, yes.

Compare the three ways to answer that question:

| Approach | Time | Space |
|---|---|---|
| Compare every pair | `O(n²)` | `O(1)` |
| Sort, then compare neighbours | `O(n log n)` | `O(1)` or `O(n)` |
| Hash set | `O(n)` | `O(n)` |

This trade, memory for time, is what an interviewer wants to hear you say.

## Two Sum: ask for the partner

Find two numbers that add up to a target. The slow way tries all pairs. The fast way turns the question around: when you stand on `x`, the partner you need is `target - x`. **Have I already passed it?**

Store each number with its position as you go. Here with target 9:

```steps
array: *4 7 2 5 / seen: _ | i=0 | x = 4, partner 5. Not seen yet. Remember 4.
array: ~4 *7 2 5 / seen: 4 | i=1 | x = 7, partner 2. Not seen yet. Remember 7.
array: ~4 ~7 *2 5 / seen: 4 +7 | i=2 | x = 2, partner 7. Seen at index 1! The answer is 1 and 2.
```

```python
def two_sum(a, target):
    seen = {}                      # value -> index
    for i, x in enumerate(a):
        if target - x in seen:
            return seen[target - x], i
        seen[x] = i

print(*two_sum([4, 7, 2, 5], 9))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

pair<int, int> twoSum(const vector<int>& a, int target) {
    unordered_map<int, int> seen;  // value -> index
    for (int i = 0; i < (int)a.size(); i++) {
        auto it = seen.find(target - a[i]);
        if (it != seen.end()) return {it->second, i};
        seen[a[i]] = i;
    }
    return {-1, -1};
}

int main() {
    auto [i, j] = twoSum({4, 7, 2, 5}, 9);
    cout << i << " " << j << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int[] twoSum(int[] a, int target) {
        Map<Integer, Integer> seen = new HashMap<>();  // value -> index
        for (int i = 0; i < a.length; i++) {
            Integer j = seen.get(target - a[i]);
            if (j != null) return new int[]{j, i};
            seen.put(a[i], i);
        }
        return new int[]{-1, -1};
    }

    public static void main(String[] args) {
        int[] r = twoSum(new int[]{4, 7, 2, 5}, 9);
        System.out.println(r[0] + " " + r[1]);
    }
}
```
```output
1 2
```

Look first, store second. If you store `x` before looking, an item can be paired with itself.

```practice
two-sum contains-duplicate contains-duplicate-ii check-if-n-and-its-double-exist
```

## Counting

A map from item to count is the most used tool in this topic. It answers "how many of each", "which appears most" and "do these two contain the same things".

```python
from collections import Counter

def top_k(a, k):
    count = Counter(a)
    return sorted(count, key=lambda x: (-count[x], x))[:k]

def is_anagram(s, t):
    return Counter(s) == Counter(t)

print(*top_k([5, 3, 5, 9, 3, 5], 2), is_anagram("listen", "silent"))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> topK(const vector<int>& a, int k) {
    unordered_map<int, int> count;
    for (int x : a) count[x]++;
    vector<int> keys;
    for (auto& [x, c] : count) keys.push_back(x);
    sort(keys.begin(), keys.end(), [&](int x, int y) {
        return count[x] != count[y] ? count[x] > count[y] : x < y;
    });
    keys.resize(k);
    return keys;
}

bool isAnagram(const string& s, const string& t) {
    array<int, 26> count{};
    for (char c : s) count[c - 'a']++;
    for (char c : t) count[c - 'a']--;
    return all_of(count.begin(), count.end(), [](int c) { return c == 0; });
}

int main() {
    for (int x : topK({5, 3, 5, 9, 3, 5}, 2)) cout << x << " ";
    cout << (isAnagram("listen", "silent") ? "True" : "False") << "\n";
}
```
```java
import java.util.*;

public class Main {
    static List<Integer> topK(int[] a, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : a) count.merge(x, 1, Integer::sum);
        List<Integer> keys = new ArrayList<>(count.keySet());
        keys.sort((x, y) -> count.get(x).equals(count.get(y)) ? x - y : count.get(y) - count.get(x));
        return keys.subList(0, k);
    }

    static boolean isAnagram(String s, String t) {
        int[] count = new int[26];
        for (char c : s.toCharArray()) count[c - 'a']++;
        for (char c : t.toCharArray()) count[c - 'a']--;
        return Arrays.stream(count).allMatch(c -> c == 0);
    }

    public static void main(String[] args) {
        StringBuilder out = new StringBuilder();
        for (int x : topK(new int[]{5, 3, 5, 9, 3, 5}, 2)) out.append(x).append(" ");
        System.out.println(out + (isAnagram("listen", "silent") ? "True" : "False"));
    }
}
```
```output
5 3 True
```

When the keys are lowercase letters, an array of 26 counters is a hash map you can build yourself: the letter's position in the alphabet is the shelf number. It is faster and never collides.

**Grouping** uses the same map with a clever key. Words that are anagrams of each other have the same sorted letters, so use the sorted letters as the key and collect the words under it.

```practice
number-of-good-pairs valid-anagram first-unique-character-in-a-string top-k-frequent-elements
```

## Prefix sums with a map

This is the step up that interviewers like. **How many subarrays add up to `k`?**

From the array lesson: the sum of a subarray is one prefix sum minus an earlier one. So when the running total is `total`, every earlier prefix equal to `total - k` marks the start of a subarray with sum `k`. Count how often each prefix has appeared.

```python
from collections import defaultdict

def subarrays_with_sum(a, k):
    seen = defaultdict(int)
    seen[0] = 1                    # the empty prefix
    total = count = 0
    for x in a:
        total += x
        count += seen[total - k]
        seen[total] += 1
    return count

print(subarrays_with_sum([3, 4, -7, 7, 1], 7))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

long long subarraysWithSum(const vector<int>& a, long long k) {
    unordered_map<long long, int> seen{{0, 1}};  // the empty prefix
    long long total = 0, count = 0;
    for (int x : a) {
        total += x;
        auto it = seen.find(total - k);
        if (it != seen.end()) count += it->second;
        seen[total]++;
    }
    return count;
}

int main() {
    cout << subarraysWithSum({3, 4, -7, 7, 1}, 7) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static long subarraysWithSum(int[] a, long k) {
        Map<Long, Integer> seen = new HashMap<>();
        seen.put(0L, 1);  // the empty prefix
        long total = 0, count = 0;
        for (int x : a) {
            total += x;
            count += seen.getOrDefault(total - k, 0);
            seen.merge(total, 1, Integer::sum);
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(subarraysWithSum(new int[]{3, 4, -7, 7, 1}, 7));
    }
}
```
```output
3
```

The three are `3 4`, `3 4 -7 7` and `7`. The entry `seen[0] = 1` stands for "nothing taken yet". Without it, subarrays that start at index 0 are missed.

A sliding window cannot solve this one, because negative numbers let the sum go down when the window grows.

```practice
subarray-sum-equals-k contiguous-array-equal-0s-1s subarray-sums-divisible-by-k
```

## Longest consecutive run

Given mixed-up numbers, how long is the longest run such as 4, 5, 6, 7? Sorting works in `O(n log n)`. With a set it takes `O(n)`.

Put all numbers in a set. Start counting only from a number that **begins** a run, which means `x - 1` is not in the set. Then walk up: `x + 1`, `x + 2`, and so on. Every number is visited at most twice, once as a possible start and once while walking.

That check for the start is the whole trick. Without it, you would count the same run again from each of its members.

## What can go wrong inside

Two keys can land on the same shelf. That is a **collision**, and the table keeps both and compares them. With a good hash function shelves stay short. In the worst case, when everything lands on one shelf, an operation takes `O(n)`. That is why we say `O(1)` **on average**.

Keys must not change while they are in the table. Python lists cannot be keys for that reason; use a tuple. In Java, a class used as a key needs both `equals` and `hashCode`.

## Common mistakes

- **Relying on order.** Hash sets and maps give no useful order. Use a sorted map (`map` in C++, `TreeMap` in Java) if you need one.
- **Creating entries by reading.** In C++, `m[key]` adds the key if it is missing. Use `find` or `count` to check.
- **Comparing `Integer` with `==` in Java.** It compares objects. Use `equals`.
- **Using a hash map where an array is enough.** For small whole-number keys, an array is simpler and faster.

```practice
longest-consecutive-sequence majority-element intersection-of-two-arrays k-diff-pairs-in-an-array
```

```quiz
Q: In Two Sum, what do you look for when you stand on `x`?
- [ ] `x + target`
- [ ] The next larger number
- [x] `target - x` among the numbers already passed
Why: The partner must be exactly target - x, and the map holds everything before x.
Q: Why do we store `seen[0] = 1` before counting subarrays with sum k?
- [x] So that subarrays starting at index 0 are counted
- [ ] To avoid dividing by zero
- [ ] Because k may be 0
Why: When the running total itself equals k, total - k is 0, and that empty prefix must exist once.
Q: What does a hash map cost compared with checking every pair?
- [ ] More time, less memory
- [x] Less time, more memory
- [ ] Less of both
Why: Lookups take O(1) on average, and the map may hold all n keys.
Q: You need the keys in sorted order. What should you use?
- [ ] A hash map, because it sorts by itself
- [ ] Two hash maps
- [x] A sorted map, or sort the keys afterwards
Why: Hashing scatters the keys on purpose, so their order carries no meaning.
```
