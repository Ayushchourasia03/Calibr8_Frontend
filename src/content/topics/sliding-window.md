## Two ends instead of two loops

Many questions ask about a pair of positions: two numbers that add up to something, or the start and end of a run. Two nested loops try all pairs and cost `O(n²)`.

Two pointers ask a better question: after looking at one pair, **which end can I move for good?** If one look lets you rule out a whole group of pairs, each pointer only walks in one direction and the total work is `O(n)`.

There are two main forms, and this lesson covers both:

- **Opposite ends:** one pointer at each end of a **sorted** array, moving towards each other.
- **Sliding window:** both pointers move to the right, and the part between them is the window.

## Opposite ends

Find two numbers in a sorted array that add up to 14. Start with the smallest and the largest:

```steps
*2 3 6 8 11 *15 | l=0 r=5 | 2 + 15 = 17, too large. 15 is too big even with the smallest number, so drop it.
*2 3 6 8 *11 ~15 | l=0 r=4 | 2 + 11 = 13, too small. 2 cannot reach 14 with anything left, so drop it.
~2 +3 6 8 +11 ~15 | l=1 r=4 | 3 + 11 = 14. Found after three looks.
```

Each step removes one number for good, and the reason in the caption is the proof. The same idea gives **3Sum**: fix one number, then run two pointers on the rest. That takes `O(n²)`, one level better than three loops.

```python
def three_sum(a):
    a.sort()
    out = []
    for i in range(len(a) - 2):
        if i and a[i] == a[i - 1]:
            continue                       # same first number: same triples
        l, r = i + 1, len(a) - 1
        while l < r:
            total = a[i] + a[l] + a[r]
            if total < 0:
                l += 1
            elif total > 0:
                r -= 1
            else:
                out.append((a[i], a[l], a[r]))
                l += 1
                while l < r and a[l] == a[l - 1]:
                    l += 1                 # skip equal second numbers
    return out

for t in three_sum([-1, 0, 1, 2, -1, -4]):
    print(*t)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<array<int, 3>> threeSum(vector<int> a) {
    sort(a.begin(), a.end());
    vector<array<int, 3>> out;
    for (int i = 0; i + 2 < (int)a.size(); i++) {
        if (i && a[i] == a[i - 1]) continue;  // same first number: same triples
        int l = i + 1, r = (int)a.size() - 1;
        while (l < r) {
            int total = a[i] + a[l] + a[r];
            if (total < 0) l++;
            else if (total > 0) r--;
            else {
                out.push_back({a[i], a[l], a[r]});
                l++;
                while (l < r && a[l] == a[l - 1]) l++;  // skip equal second numbers
            }
        }
    }
    return out;
}

int main() {
    for (auto& t : threeSum({-1, 0, 1, 2, -1, -4})) cout << t[0] << " " << t[1] << " " << t[2] << "\n";
}
```
```java
import java.util.*;

public class Main {
    static List<int[]> threeSum(int[] a) {
        Arrays.sort(a);
        List<int[]> out = new ArrayList<>();
        for (int i = 0; i + 2 < a.length; i++) {
            if (i > 0 && a[i] == a[i - 1]) continue;  // same first number: same triples
            int l = i + 1, r = a.length - 1;
            while (l < r) {
                int total = a[i] + a[l] + a[r];
                if (total < 0) l++;
                else if (total > 0) r--;
                else {
                    out.add(new int[]{a[i], a[l], a[r]});
                    l++;
                    while (l < r && a[l] == a[l - 1]) l++;  // skip equal second numbers
                }
            }
        }
        return out;
    }

    public static void main(String[] args) {
        for (int[] t : threeSum(new int[]{-1, 0, 1, 2, -1, -4})) System.out.println(t[0] + " " + t[1] + " " + t[2]);
    }
}
```
```output
-1 -1 2
-1 0 1
```

```practice
two-sum-ii-sorted-input max-number-of-k-sum-pairs 3sum container-with-most-water sum-of-square-numbers
```

## A window of fixed size

Find the largest sum of `k` neighbours. Adding up each window from scratch costs `O(n × k)`. But two neighbouring windows share almost everything: when the window moves one step, **one item enters and one leaves.**

```steps
*4 *2 *9 1 7 | | k = 3. The first window adds up to 15. best = 15.
~4 *2 *9 *1 7 | | 1 enters, 4 leaves: 15 + 1 - 4 = 12. best stays 15.
~4 ~2 *9 *1 *7 | | 7 enters, 2 leaves: 12 + 7 - 2 = 17. best = 17.
```

Whenever a question names the length (`k` days, `k` letters in a row), this is the pattern.

```practice
max-sum-subarray-of-size-k maximum-average-subarray-i maximum-number-of-vowels-in-substring minimum-recolors-consecutive-black-blocks
```

## A window that grows and shrinks

Here the length is what you are looking for: the **longest** or **shortest** run that follows a rule. Use this loop every time:

1. Move the right end one step and add the new item.
2. While the rule is broken, remove items from the left.
3. The window is valid now. Compare it with the best.

Longest substring without a repeated letter:

```python
def longest_unique(s):
    inside = set()
    left = best = 0
    for right, c in enumerate(s):
        while c in inside:            # the rule is broken
            inside.remove(s[left])
            left += 1
        inside.add(c)
        best = max(best, right - left + 1)
    return best

def shortest_with_sum(a, target):     # all numbers are positive
    left = total = 0
    best = len(a) + 1
    for right, x in enumerate(a):
        total += x
        while total >= target:        # valid: try to make it shorter
            best = min(best, right - left + 1)
            total -= a[left]
            left += 1
    return best if best <= len(a) else 0

print(longest_unique("abcabcbb"), shortest_with_sum([2, 3, 1, 2, 4, 3], 7))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int longestUnique(const string& s) {
    unordered_set<char> inside;
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        while (inside.count(s[right])) inside.erase(s[left++]);  // the rule is broken
        inside.insert(s[right]);
        best = max(best, right - left + 1);
    }
    return best;
}

int shortestWithSum(const vector<int>& a, int target) {  // all numbers are positive
    int left = 0, total = 0, n = a.size(), best = n + 1;
    for (int right = 0; right < n; right++) {
        total += a[right];
        while (total >= target) {  // valid: try to make it shorter
            best = min(best, right - left + 1);
            total -= a[left++];
        }
    }
    return best <= n ? best : 0;
}

int main() {
    cout << longestUnique("abcabcbb") << " " << shortestWithSum({2, 3, 1, 2, 4, 3}, 7) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int longestUnique(String s) {
        Set<Character> inside = new HashSet<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            while (inside.contains(s.charAt(right))) inside.remove(s.charAt(left++));  // the rule is broken
            inside.add(s.charAt(right));
            best = Math.max(best, right - left + 1);
        }
        return best;
    }

    static int shortestWithSum(int[] a, int target) {  // all numbers are positive
        int left = 0, total = 0, best = a.length + 1;
        for (int right = 0; right < a.length; right++) {
            total += a[right];
            while (total >= target) {  // valid: try to make it shorter
                best = Math.min(best, right - left + 1);
                total -= a[left++];
            }
        }
        return best <= a.length ? best : 0;
    }

    public static void main(String[] args) {
        System.out.println(longestUnique("abcabcbb") + " " + shortestWithSum(new int[]{2, 3, 1, 2, 4, 3}, 7));
    }
}
```
```output
3 2
```

**Is a loop inside a loop not `O(n²)`?** Not here. The left end only moves forward, so across the whole run it takes at most `n` steps. Right moves `n` steps, left moves at most `n`: `O(n)` together.

Notice the difference between the two functions. For the **longest**, shrink while the window breaks the rule and measure after. For the **shortest**, shrink while it still follows the rule and measure inside the loop.

```practice
longest-substring-without-repeating-characters minimum-size-subarray-sum max-consecutive-ones-iii longest-repeating-character-replacement
```

## Counting windows: exactly k

"How many subarrays have **at most** `k` odd numbers?" is easy. When the window is valid, every start from `left` to `right` works, so add `right - left + 1`.

"**Exactly** `k`" does not fit, because the window cannot decide when to shrink. Use this trick:

**exactly k = at most k - at most (k - 1)**

```python
def at_most(a, k):
    left = odd = count = 0
    for right, x in enumerate(a):
        odd += x % 2
        while odd > k:
            odd -= a[left] % 2
            left += 1
        count += right - left + 1     # every start from left to right works
    return count

a = [1, 1, 2, 1, 1]
print(at_most(a, 3) - at_most(a, 2))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

long long atMost(const vector<int>& a, int k) {
    long long count = 0;
    int left = 0, odd = 0;
    for (int right = 0; right < (int)a.size(); right++) {
        odd += a[right] % 2;
        while (odd > k) odd -= a[left++] % 2;
        count += right - left + 1;  // every start from left to right works
    }
    return count;
}

int main() {
    vector<int> a = {1, 1, 2, 1, 1};
    cout << atMost(a, 3) - atMost(a, 2) << "\n";
}
```
```java
public class Main {
    static long atMost(int[] a, int k) {
        long count = 0;
        int left = 0, odd = 0;
        for (int right = 0; right < a.length; right++) {
            odd += a[right] % 2;
            while (odd > k) odd -= a[left++] % 2;
            count += right - left + 1;  // every start from left to right works
        }
        return count;
    }

    public static void main(String[] args) {
        int[] a = {1, 1, 2, 1, 1};
        System.out.println(atMost(a, 3) - atMost(a, 2));
    }
}
```
```output
2
```

```practice
subarray-product-less-than-k count-subarrays-with-exactly-k-odd-numbers subarrays-with-k-different-integers number-of-substrings-containing-all-three-characters
```

## When a window does not work

A sliding window needs one property: **making the window longer can only move you one way.** With positive numbers, a longer window always has a larger sum. With negative numbers it may go down, so you no longer know which end to move.

| Question | Tool |
|---|---|
| Sum with positive numbers only | Sliding window |
| Sum with negative numbers | Prefix sums and a hash map |
| Pair in a sorted array | Two pointers from both ends |
| Pair in an unsorted array, positions needed | Hash map |
| Largest value in every window | Monotonic queue |

## Common mistakes

- **Using two pointers on an unsorted array.** The argument for dropping an end needs the order.
- **Using `if` where you need `while`.** One step from the left may not be enough to repair the window.
- **Measuring at the wrong moment.** The window must be valid when you compare it with the best.
- **Wrong length.** From `left` to `right`, both included, there are `right - left + 1` items.
- **Forgetting to undo.** Everything you add on the right must be removed when it leaves on the left.

```quiz
Q: In a sorted array, the two ends add up to more than the target. What do you do?
- [ ] Move the left pointer to the right
- [x] Move the right pointer to the left
- [ ] Move both
Why: The largest number is too big even with the smallest partner, so no pair can use it.
Q: Why is the growing and shrinking window `O(n)` although it has a loop inside a loop?
- [ ] The array is sorted
- [ ] The inner loop never runs
- [x] The left end moves at most n steps in total
Why: Each item enters once and leaves at most once.
Q: The array has negative numbers and you need a subarray with sum k. What fits?
- [x] Prefix sums with a hash map
- [ ] A sliding window
- [ ] Two pointers from both ends
Why: With negative numbers a longer window can have a smaller sum, so the window does not know when to shrink.
Q: How do you count subarrays with exactly k odd numbers?
- [ ] One window that holds exactly k
- [x] At most k, minus at most k - 1
- [ ] Sort, then count
Why: Both parts are easy to count with a window, and the difference leaves exactly k.
```
