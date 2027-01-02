## Why sorting matters

Sorting puts items in order. It is rarely the final answer, but it makes many questions easy. In a sorted list:

- equal values sit next to each other, so duplicates are easy to see;
- the smallest and largest are at the ends;
- you can use binary search and two pointers, which do not work on a mixed-up list.

Sorting costs `O(n log n)`. For 100,000 numbers that is under two million steps, so "sort it first" is almost always affordable. Ask yourself early in any array question: **would this be easier if the numbers were in order?**

## Selection, bubble and insertion sort

The simple sorts are slow, but they teach the thinking, and companies such as TCS and Infosys still ask for them by name.

- **Selection sort:** find the smallest of the unsorted part and swap it to the front. Repeat.
- **Bubble sort:** walk through the list and swap neighbours that are in the wrong order. After each walk the largest remaining value has moved to the end.
- **Insertion sort:** keep the left part sorted. Take the next value and slide it left until it fits, as you would sort cards in your hand.

Here is insertion sort on `5 2 4 1`:

```steps
+5 *2 4 1 | i=1 | The left part (just 5) is sorted. Take 2.
+2 +5 *4 1 | i=2 | 5 is larger than 2, so 5 moves right and 2 drops in front. Now take 4.
+2 +4 +5 *1 | i=3 | 5 moves right, 2 stays. 4 fits between them. Now take 1.
+1 +2 +4 +5 | | Everything is larger than 1, so all of it moves right. Sorted.
```

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        value = a[i]
        j = i - 1
        while j >= 0 and a[j] > value:
            a[j + 1] = a[j]   # move the larger one to the right
            j -= 1
        a[j + 1] = value

nums = [5, 2, 4, 1]
insertion_sort(nums)
print(*nums)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void insertionSort(vector<int>& a) {
    for (int i = 1; i < (int)a.size(); i++) {
        int value = a[i], j = i - 1;
        while (j >= 0 && a[j] > value) {
            a[j + 1] = a[j];  // move the larger one to the right
            j--;
        }
        a[j + 1] = value;
    }
}

int main() {
    vector<int> nums = {5, 2, 4, 1};
    insertionSort(nums);
    for (size_t i = 0; i < nums.size(); i++) cout << (i ? " " : "") << nums[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static void insertionSort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int value = a[i], j = i - 1;
            while (j >= 0 && a[j] > value) {
                a[j + 1] = a[j];  // move the larger one to the right
                j--;
            }
            a[j + 1] = value;
        }
    }

    public static void main(String[] args) {
        int[] nums = {5, 2, 4, 1};
        insertionSort(nums);
        StringJoiner out = new StringJoiner(" ");
        for (int x : nums) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
1 2 4 5
```

All three do about `n²` steps. Insertion sort has one real strength: on a list that is **almost sorted** it does very little work, close to `O(n)`.

## Merge sort: split, sort, merge

Merge sort uses one observation: **joining two sorted lists into one is easy.** Look at the front of both, take the smaller, repeat. That takes one step per item.

So split the list in half, sort each half the same way, and merge them. A list of one item is already sorted, which is where the splitting stops.

```steps
left: *2 7 9 / right: *3 4 8 / result: _ | | Compare the two fronts: 2 and 3.
left: ~2 *7 9 / right: *3 4 8 / result: 2 | | 2 was smaller, so it goes first. Now compare 7 and 3.
left: ~2 *7 9 / right: ~3 *4 8 / result: 2 3 | | 3 goes next. Compare 7 and 4.
left: ~2 *7 9 / right: ~3 ~4 *8 / result: 2 3 4 | | 4 goes next. Compare 7 and 8.
left: ~2 ~7 *9 / right: ~3 ~4 *8 / result: 2 3 4 7 | | 7 goes next. Compare 9 and 8.
left: ~2 ~7 ~9 / right: ~3 ~4 ~8 / result: +2 +3 +4 +7 +8 +9 | | 8, then the 9 that is left over. Done in six steps for six items.
```

```python
def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:      # <= keeps equal items in their old order
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

print(*merge_sort([7, 2, 9, 4, 3, 8]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void mergeSort(vector<int>& a, int lo, int hi) {  // sorts a[lo..hi-1]
    if (hi - lo <= 1) return;
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, lo, mid);
    mergeSort(a, mid, hi);
    vector<int> out;
    int i = lo, j = mid;
    while (i < mid && j < hi) out.push_back(a[i] <= a[j] ? a[i++] : a[j++]);
    while (i < mid) out.push_back(a[i++]);
    while (j < hi) out.push_back(a[j++]);
    copy(out.begin(), out.end(), a.begin() + lo);
}

int main() {
    vector<int> a = {7, 2, 9, 4, 3, 8};
    mergeSort(a, 0, a.size());
    for (size_t i = 0; i < a.size(); i++) cout << (i ? " " : "") << a[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int[] mergeSort(int[] a) {
        if (a.length <= 1) return a;
        int mid = a.length / 2;
        int[] left = mergeSort(Arrays.copyOfRange(a, 0, mid));
        int[] right = mergeSort(Arrays.copyOfRange(a, mid, a.length));
        int[] out = new int[a.length];
        int i = 0, j = 0, k = 0;
        while (i < left.length && j < right.length) out[k++] = left[i] <= right[j] ? left[i++] : right[j++];
        while (i < left.length) out[k++] = left[i++];
        while (j < right.length) out[k++] = right[j++];
        return out;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (int x : mergeSort(new int[]{7, 2, 9, 4, 3, 8})) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
2 3 4 7 8 9
```

**Why `O(n log n)`?** Halving `n` items down to one takes `log n` levels, and the merges on each level touch all `n` items once.

The merge step is a favourite interview idea of its own. Counting inversions, for example, is merge sort with one extra line: whenever you take from the right half, every item still waiting in the left half is larger than it.

## Quick sort: pick a pivot

Quick sort chooses one value, the **pivot**, and moves everything smaller to its left and everything larger to its right. The pivot is then in its final place. Do the same on both sides.

It needs no second list, so it is fast in practice. The danger is a bad pivot. If you always take the first item and the list is already sorted, one side is empty every time and the cost grows to `O(n²)`. Picking a **random** pivot makes that practically impossible.

```python
import random

def quick_sort(a, lo, hi):
    if lo >= hi:
        return
    pivot = a[random.randint(lo, hi)]
    i, j = lo, hi
    while i <= j:
        while a[i] < pivot: i += 1
        while a[j] > pivot: j -= 1
        if i <= j:
            a[i], a[j] = a[j], a[i]
            i += 1; j -= 1
    quick_sort(a, lo, j)
    quick_sort(a, i, hi)

nums = [6, 3, 8, 3, 1, 9]
quick_sort(nums, 0, len(nums) - 1)
print(*nums)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[lo + rand() % (hi - lo + 1)];
    int i = lo, j = hi;
    while (i <= j) {
        while (a[i] < pivot) i++;
        while (a[j] > pivot) j--;
        if (i <= j) swap(a[i++], a[j--]);
    }
    quickSort(a, lo, j);
    quickSort(a, i, hi);
}

int main() {
    vector<int> a = {6, 3, 8, 3, 1, 9};
    quickSort(a, 0, a.size() - 1);
    for (size_t i = 0; i < a.size(); i++) cout << (i ? " " : "") << a[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static final Random RANDOM = new Random();

    static void quickSort(int[] a, int lo, int hi) {
        if (lo >= hi) return;
        int pivot = a[lo + RANDOM.nextInt(hi - lo + 1)];
        int i = lo, j = hi;
        while (i <= j) {
            while (a[i] < pivot) i++;
            while (a[j] > pivot) j--;
            if (i <= j) {
                int t = a[i]; a[i] = a[j]; a[j] = t;
                i++; j--;
            }
        }
        quickSort(a, lo, j);
        quickSort(a, i, hi);
    }

    public static void main(String[] args) {
        int[] a = {6, 3, 8, 3, 1, 9};
        quickSort(a, 0, a.length - 1);
        StringJoiner out = new StringJoiner(" ");
        for (int x : a) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
1 3 3 6 8 9
```

## Counting sort: when values are small

If the values are small whole numbers, do not compare them at all. Count how many times each value appears, then write them out in order. For marks from 0 to 100 that is one pass over the list and one over the counts: `O(n + k)`, where `k` is the range of values.

The same trick, **bucketing**, solves "top k most frequent" without sorting: put each value in the bucket numbered with its frequency and read the buckets from the top.

## Sorting by your own rule

In real questions you rarely write a sort yourself. You call the built-in one and tell it **what to compare**. Here students are sorted by marks, highest first, and by name when the marks are equal:

```python
students = [("Ravi", 82), ("Anu", 91), ("Dev", 82)]
students.sort(key=lambda s: (-s[1], s[0]))
print(" ".join(f"{name}:{marks}" for name, marks in students))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<pair<string, int>> students = {{"Ravi", 82}, {"Anu", 91}, {"Dev", 82}};
    sort(students.begin(), students.end(), [](const auto& a, const auto& b) {
        if (a.second != b.second) return a.second > b.second;  // higher marks first
        return a.first < b.first;                              // then by name
    });
    for (size_t i = 0; i < students.size(); i++)
        cout << (i ? " " : "") << students[i].first << ":" << students[i].second;
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    record Student(String name, int marks) {}

    public static void main(String[] args) {
        List<Student> students = new ArrayList<>(List.of(new Student("Ravi", 82), new Student("Anu", 91), new Student("Dev", 82)));
        students.sort(Comparator.comparingInt(Student::marks).reversed().thenComparing(Student::name));
        StringJoiner out = new StringJoiner(" ");
        for (Student s : students) out.add(s.name() + ":" + s.marks());
        System.out.println(out);
    }
}
```
```output
Anu:91 Dev:82 Ravi:82
```

In C++ a comparison must return `false` for equal items. Writing `>=` where you mean `>` breaks the rule and can crash the program.

A classic use is **merging intervals**. Sort the meetings by start time. Then one pass is enough, because a meeting can only overlap the one just before it.

```practice
sort-array-by-parity squares-of-a-sorted-array merge-intervals sort-colors
```

## Which sort, and what it costs

| Sort | Usual time | Worst time | Extra space | Stable |
|---|---|---|---|---|
| Selection | `O(n²)` | `O(n²)` | `O(1)` | No |
| Bubble | `O(n²)` | `O(n²)` | `O(1)` | Yes |
| Insertion | `O(n²)`, `O(n)` if almost sorted | `O(n²)` | `O(1)` | Yes |
| Merge | `O(n log n)` | `O(n log n)` | `O(n)` | Yes |
| Quick | `O(n log n)` | `O(n²)`, rare with a random pivot | `O(log n)` | No |
| Heap | `O(n log n)` | `O(n log n)` | `O(1)` | No |
| Counting | `O(n + k)` | `O(n + k)` | `O(n + k)` | Yes |

**Stable** means that equal items keep the order they had before. It matters when you sort by one thing after another: first by name, then by marks.

## Common mistakes

- **Sorting away information.** If the answer needs the original positions, sort pairs of (value, index).
- **Subtracting to compare in Java.** `a - b` overflows for large values. Use `Integer.compare(a, b)`.
- **Sorting inside a loop.** That turns `O(n log n)` into `O(n² log n)`. Sort once, before the loop.
- **Sorting when you need one value.** The largest needs one pass. The k-th largest needs a heap of size k.

```practice
kth-largest-element-in-an-array h-index sort-array-by-increasing-frequency minimum-meeting-rooms-required
```

```quiz
Q: A list is already almost sorted. Which simple sort does the least work?
- [ ] Selection sort
- [x] Insertion sort
- [ ] Both do the same
Why: Insertion sort only moves items that are out of place. Selection sort searches the whole rest of the list every time.
Q: Why does merge sort take `O(n log n)` time?
- [ ] It compares every pair once
- [x] There are about log n levels of halving, and each level merges n items
- [ ] It picks a random pivot
Why: Halving reaches single items after log n levels, and each level costs n steps.
Q: When can quick sort become `O(n²)`?
- [ ] When the list has an odd length
- [ ] When all items are different
- [x] When the pivot is always the smallest or largest item
Why: Then one side is empty and only one item is placed per round. A random pivot avoids it.
Q: What does a stable sort guarantee?
- [x] Equal items keep their original order
- [ ] It always takes the same time
- [ ] It never uses extra memory
Why: Stability lets you sort by a second rule first and by the main rule afterwards.
```
