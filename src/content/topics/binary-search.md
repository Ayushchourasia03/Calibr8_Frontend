## The idea: throw away half

You look for a word in a dictionary. You open it in the middle, see that your word comes later, and forget the whole first half. One look removed half of the pages.

That is binary search. It works when one look at the middle tells you **which half cannot contain the answer**. For a sorted list this is always true.

The effect is enormous. A million items need about 20 looks. A billion need about 30.

```steps
*2 5 8 12 16 *23 | lo=0 hi=5 | Look for 16. The answer, if it exists, is between lo and hi.
~2 ~5 *8 12 16 23 | lo=0 mid=2 hi=5 | The middle is 8. It is smaller than 16, so everything up to it is out.
~2 ~5 ~8 12 *16 23 | lo=3 mid=4 hi=5 | New middle: 16. Found at index 4, after two looks.
```

```python
def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1      # the left half is out
        else:
            hi = mid - 1      # the right half is out
    return -1

a = [2, 5, 8, 12, 16, 23]
print(search(a, 16), search(a, 7))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int search(const vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;  // the left half is out
        else hi = mid - 1;                  // the right half is out
    }
    return -1;
}

int main() {
    vector<int> a = {2, 5, 8, 12, 16, 23};
    cout << search(a, 16) << " " << search(a, 7) << "\n";
}
```
```java
public class Main {
    static int search(int[] a, int target) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) return mid;
            if (a[mid] < target) lo = mid + 1;  // the left half is out
            else hi = mid - 1;                  // the right half is out
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] a = {2, 5, 8, 12, 16, 23};
        System.out.println(search(a, 16) + " " + search(a, 7));
    }
}
```
```output
4 -1
```

Three details decide whether this works, and they belong together:

- `hi` starts at the last index, so the range **includes** both ends.
- Because of that, the loop runs while `lo <= hi`. A range with one item left still needs a look.
- After a look, `mid` itself is finished. Move to `mid + 1` or `mid - 1`, never to `mid`.

In C++ and Java, `(lo + hi) / 2` can overflow when both are large. `lo + (hi - lo) / 2` gives the same middle safely.

## The first position where something is true

Exact search is the rare case. Far more useful is this question: **where is the first item that is at least `x`?** C++ calls it `lower_bound`, Python `bisect_left`.

Think of every position as answering yes or no to "is `a[i] >= x`?". In a sorted list the answers always look like this:

```text
a        =  2    5    8    8   12   16
a >= 8 ? =  no   no   yes  yes  yes  yes
                      ^ the first yes
```

Once the answers turn to yes, they stay yes. Binary search finds the turning point:

```python
def first_at_least(a, x):
    lo, hi = 0, len(a)            # len(a) means: no such item
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid              # mid may be the answer, keep it
        else:
            lo = mid + 1          # mid is not the answer
    return lo

a = [2, 5, 8, 8, 12, 16]
first = first_at_least(a, 8)
after = first_at_least(a, 9)
print(first, after - 1, after - first)   # first 8, last 8, how many
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int firstAtLeast(const vector<int>& a, int x) {
    int lo = 0, hi = a.size();  // a.size() means: no such item
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid;  // mid may be the answer, keep it
        else lo = mid + 1;          // mid is not the answer
    }
    return lo;
}

int main() {
    vector<int> a = {2, 5, 8, 8, 12, 16};
    int first = firstAtLeast(a, 8), after = firstAtLeast(a, 9);
    cout << first << " " << after - 1 << " " << after - first << "\n";  // first 8, last 8, how many
}
```
```java
public class Main {
    static int firstAtLeast(int[] a, int x) {
        int lo = 0, hi = a.length;  // a.length means: no such item
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] >= x) hi = mid;  // mid may be the answer, keep it
            else lo = mid + 1;          // mid is not the answer
        }
        return lo;
    }

    public static void main(String[] args) {
        int[] a = {2, 5, 8, 8, 12, 16};
        int first = firstAtLeast(a, 8), after = firstAtLeast(a, 9);
        System.out.println(first + " " + (after - 1) + " " + (after - first));  // first 8, last 8, how many
    }
}
```
```output
2 3 2
```

This one function answers a whole family: insert position, first and last occurrence, how many times a value appears, the ceiling and the floor. If you learn a single template by heart, learn this one.

```practice
binary-search search-insert-position first-element-greater-than-or-equal-to-target count-occurrences-in-sorted-array find-first-and-last-position-in-sorted-array
```

## Rotated arrays and peaks

Take a sorted array and move its front part to the end: `12 16 2 5 8`. It is no longer sorted, but whatever middle you pick, **at least one half is sorted**. Find out which one, check whether the target lies inside it, and throw away the other.

The same thinking finds a peak, an item larger than its neighbours. If the right neighbour of the middle is larger, you are walking uphill, so a peak must lie to the right.

You do not need a sorted list. You only need a look that rules out one half.

```practice
search-in-rotated-sorted-array find-minimum-in-rotated-sorted-array find-peak-element peak-index-in-a-mountain-array single-element-in-a-sorted-array
```

## Binary search on the answer

This pattern appears in interviews all the time, and most people miss it, because there is no sorted array in the question.

**Example.** Packages with weights `3 2 2 4 1 4` must be shipped within 3 days, in this order. What is the smallest ship capacity that is enough?

Do not search the packages. Search the **capacity**. Ask for a given capacity: "can it be done in 3 days?" If 6 is enough, then 7 is enough too. The answers go no, no, no, yes, yes, yes, and you want the first yes.

- The smallest possible answer is the heaviest package (4).
- The largest useful answer is the sum of all (16).
- The check walks through the packages once and counts the days.

```python
def days_needed(weights, capacity):
    days, load = 1, 0
    for w in weights:
        if load + w > capacity:
            days += 1
            load = 0
        load += w
    return days

def min_capacity(weights, days):
    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if days_needed(weights, mid) <= days:
            hi = mid
        else:
            lo = mid + 1
    return lo

print(min_capacity([3, 2, 2, 4, 1, 4], 3))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int daysNeeded(const vector<int>& w, int capacity) {
    int days = 1, load = 0;
    for (int x : w) {
        if (load + x > capacity) { days++; load = 0; }
        load += x;
    }
    return days;
}

int minCapacity(const vector<int>& w, int days) {
    int lo = *max_element(w.begin(), w.end());
    int hi = accumulate(w.begin(), w.end(), 0);
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (daysNeeded(w, mid) <= days) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int main() {
    cout << minCapacity({3, 2, 2, 4, 1, 4}, 3) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int daysNeeded(int[] w, int capacity) {
        int days = 1, load = 0;
        for (int x : w) {
            if (load + x > capacity) { days++; load = 0; }
            load += x;
        }
        return days;
    }

    static int minCapacity(int[] w, int days) {
        int lo = Arrays.stream(w).max().getAsInt(), hi = Arrays.stream(w).sum();
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (daysNeeded(w, mid) <= days) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }

    public static void main(String[] args) {
        System.out.println(minCapacity(new int[]{3, 2, 2, 4, 1, 4}, 3));
    }
}
```
```output
6
```

The cost is `O(n log S)`, where `S` is the size of the range you search.

**How to spot it:** the question asks for the **smallest** value that is enough, or the **largest** value that still works. Words such as "minimise the maximum" and "maximise the minimum" are almost always this pattern.

```practice
minimum-rate-to-finish-within-h-hours minimum-capacity-to-finish-loads-in-d-days find-the-smallest-divisor-given-a-threshold split-array-largest-sum sqrt-integer-floor
```

## Which form do I need?

| The question asks for | You search | Form |
|---|---|---|
| One exact value in a sorted list | The positions | `lo <= hi`, stop when found |
| The first or last place, how many, where to insert | The positions | First yes |
| A value in a rotated list, or a peak | The positions | Keep the half that can hold the answer |
| The smallest value that is enough | The possible answers | First yes, with a check |
| The largest value that still works | The possible answers | First no, then one step back |

Each look halves what is left, so searching `n` positions costs `O(log n)` time and `O(1)` memory. If the list is not sorted and you need only one search, a single pass in `O(n)` is cheaper than sorting first. If you need many searches, sort once and then search.

## Common mistakes

- **An endless loop.** With `lo < hi` and `lo = mid`, a range of two items never gets smaller. Either move to `mid + 1`, or round the middle up.
- **Mixing two templates.** `lo <= hi` goes with `hi = mid - 1`. `lo < hi` goes with `hi = mid`. Pick one and keep it.
- **Searching an unsorted array.** Sort it first, or check that one look really rules out half.
- **Forgetting "not found".** In the second template, the result can equal the length of the array. Check before you read `a[lo]`.
- **Checking too slowly.** In search on the answer, the check runs about 30 times. It should be one pass, not a nested loop.

```quiz
Q: About how many looks does binary search need for one million sorted items?
- [x] 20
- [ ] 1,000
- [ ] 500,000
Why: Halving a million 20 times leaves about one item, because 2 to the power 20 is a little over a million.
Q: In the "first yes" template, why do we write `hi = mid` and not `hi = mid - 1`?
- [ ] It is faster
- [ ] To avoid overflow
- [x] `mid` itself may be the first yes, so it must stay in the range
Why: A yes at mid means the answer is mid or something before it.
Q: Which question calls for binary search on the answer?
- [x] Find the smallest speed that finishes the work in 8 hours
- [ ] Find the sum of all items
- [ ] Reverse an array
Why: If one speed is enough, every higher speed is too. That gives a no, no, yes, yes pattern to search.
Q: The array `12 16 2 5 8` is rotated. What is always true for any middle you choose?
- [ ] Both halves are sorted
- [x] At least one half is sorted
- [ ] The middle is the smallest item
Why: The break point can lie in only one half, so the other half is in order.
```
