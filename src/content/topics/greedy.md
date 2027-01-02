## Take the best step now

A greedy algorithm makes the choice that looks best at this moment and never goes back. To pay 68 rupees with few notes, you take the largest note that fits, again and again: 50, 10, 5, 2, 1.

Greedy programs are short and fast. Most are a sort followed by one pass. The hard part is not the code. It is **knowing that the local choice is safe.**

It is not always safe. With coins 1, 3 and 4, pay 6. Greedy takes 4, then 1, then 1: three coins. The best answer is 3 + 3: two coins. When a good step now can block a better plan later, you need dynamic programming instead.

## When greedy is right

You do not need a formal proof in an interview, but you do need a reason. The **exchange argument** gives you one in two sentences:

1. Take any best solution that does not start with the greedy choice.
2. Show that you can swap the greedy choice in without making it worse.

If the swap never hurts, the greedy choice is always safe. If you cannot explain the swap, look for a small counterexample: try three or four items by hand before you write code.

## Choosing intervals

**Question:** you have one room and many meetings. How many can you hold without overlap?

There are several tempting rules. Only one of them is right:

| Rule | Right? | Why |
|---|---|---|
| Starts earliest | No | One long early meeting blocks everything |
| Shortest first | No | A short one in the middle can block two others |
| **Ends earliest** | Yes | It leaves the most time for the rest |

The exchange argument: take a best plan and look at its first meeting. Replace it with the meeting that ends earliest. That one ends no later, so everything after it still fits. Nothing was lost.

```python
def max_meetings(meetings):
    meetings = sorted(meetings, key=lambda m: m[1])   # by end time
    count, free_from = 0, float("-inf")
    for start, end in meetings:
        if start >= free_from:
            count += 1
            free_from = end
    return count

print(max_meetings([(1, 4), (3, 5), (0, 6), (5, 7), (3, 9), (6, 10), (8, 11)]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int maxMeetings(vector<pair<int, int>> m) {
    sort(m.begin(), m.end(), [](auto& a, auto& b) { return a.second < b.second; });  // by end time
    int count = 0, freeFrom = INT_MIN;
    for (auto [start, end] : m) {
        if (start >= freeFrom) {
            count++;
            freeFrom = end;
        }
    }
    return count;
}

int main() {
    cout << maxMeetings({{1, 4}, {3, 5}, {0, 6}, {5, 7}, {3, 9}, {6, 10}, {8, 11}}) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int maxMeetings(int[][] m) {
        Arrays.sort(m, Comparator.comparingInt(x -> x[1]));  // by end time
        int count = 0, freeFrom = Integer.MIN_VALUE;
        for (int[] x : m) {
            if (x[0] >= freeFrom) {
                count++;
                freeFrom = x[1];
            }
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(maxMeetings(new int[][]{{1, 4}, {3, 5}, {0, 6}, {5, 7}, {3, 9}, {6, 10}, {8, 11}}));
    }
}
```
```output
3
```

"Fewest intervals to remove" is the same question turned around: total minus the most you can keep. "Fewest arrows to burst all balloons" is also the same pass with a different thing to count.

```practice
non-overlapping-intervals minimum-points-to-stab-all-intervals merge-intervals minimum-meeting-rooms-required
```

## Reach: how far can I get?

**Jump game.** Each number says how far you may jump from there. Can you reach the end, and in how many jumps?

Do not try the jumps one by one. Keep a single number: **the farthest position reachable so far.** If you ever stand beyond it, you are stuck.

For the fewest jumps, think in waves. Everything you can reach with one jump is the first wave. When you come to the end of a wave, you must jump again, and the next wave reaches as far as the best position inside this one.

```steps
*2 3 1 1 4 | i=0 | From index 0 you reach index 2. That is the first wave: one jump.
~2 *3 1 1 4 | i=1 | From index 1 you could reach index 4. Remember that.
~2 3 *1 1 4 | i=2 | The first wave ends here, so a second jump is needed. It reaches index 4.
~2 +3 ~1 ~1 +4 | | Index 4 is the end. Two jumps: 0 to 1, then 1 to 4.
```

```python
def min_jumps(a):
    jumps = wave_end = farthest = 0
    for i in range(len(a) - 1):
        farthest = max(farthest, i + a[i])
        if i == wave_end:              # this wave is used up
            if farthest == i:
                return -1              # stuck
            jumps += 1
            wave_end = farthest
    return jumps

print(min_jumps([2, 3, 1, 1, 4]), min_jumps([1, 0, 2, 1]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int minJumps(const vector<int>& a) {
    int jumps = 0, waveEnd = 0, farthest = 0;
    for (int i = 0; i + 1 < (int)a.size(); i++) {
        farthest = max(farthest, i + a[i]);
        if (i == waveEnd) {             // this wave is used up
            if (farthest == i) return -1;  // stuck
            jumps++;
            waveEnd = farthest;
        }
    }
    return jumps;
}

int main() {
    cout << minJumps({2, 3, 1, 1, 4}) << " " << minJumps({1, 0, 2, 1}) << "\n";
}
```
```java
public class Main {
    static int minJumps(int[] a) {
        int jumps = 0, waveEnd = 0, farthest = 0;
        for (int i = 0; i < a.length - 1; i++) {
            farthest = Math.max(farthest, i + a[i]);
            if (i == waveEnd) {             // this wave is used up
                if (farthest == i) return -1;  // stuck
                jumps++;
                waveEnd = farthest;
            }
        }
        return jumps;
    }

    public static void main(String[] args) {
        System.out.println(minJumps(new int[]{2, 3, 1, 1, 4}) + " " + minJumps(new int[]{1, 0, 2, 1}));
    }
}
```
```output
2 -1
```

```practice
jump-game jump-game-ii gas-station
```

## Two passes: fair to both neighbours

**Candy.** Children stand in a row with ratings. Each gets at least one candy, and a child with a higher rating than a neighbour gets more than that neighbour. Use as few as possible.

Trying to satisfy both neighbours at once gets messy. Split the rule: first walk left to right and satisfy only the **left** neighbour, then walk right to left and satisfy the **right** one. Keep the larger number.

```python
def candies(ratings):
    n = len(ratings)
    give = [1] * n
    for i in range(1, n):
        if ratings[i] > ratings[i - 1]:
            give[i] = give[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if ratings[i] > ratings[i + 1]:
            give[i] = max(give[i], give[i + 1] + 1)
    return sum(give)

print(candies([1, 0, 2]), candies([1, 3, 4, 2, 1]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int candies(const vector<int>& r) {
    int n = r.size();
    vector<int> give(n, 1);
    for (int i = 1; i < n; i++)
        if (r[i] > r[i - 1]) give[i] = give[i - 1] + 1;
    for (int i = n - 2; i >= 0; i--)
        if (r[i] > r[i + 1]) give[i] = max(give[i], give[i + 1] + 1);
    return accumulate(give.begin(), give.end(), 0);
}

int main() {
    cout << candies({1, 0, 2}) << " " << candies({1, 3, 4, 2, 1}) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int candies(int[] r) {
        int n = r.length;
        int[] give = new int[n];
        Arrays.fill(give, 1);
        for (int i = 1; i < n; i++)
            if (r[i] > r[i - 1]) give[i] = give[i - 1] + 1;
        for (int i = n - 2; i >= 0; i--)
            if (r[i] > r[i + 1]) give[i] = Math.max(give[i], give[i + 1] + 1);
        return Arrays.stream(give).sum();
    }

    public static void main(String[] args) {
        System.out.println(candies(new int[]{1, 0, 2}) + " " + candies(new int[]{1, 3, 4, 2, 1}));
    }
}
```
```output
5 9
```

```practice
candy-distribution rearrange-array-elements-by-sign minimum-replacements-to-sort-array
```

## Greedy or dynamic programming?

| Sign | Points to |
|---|---|
| Sorting makes the order of choices obvious | Greedy |
| One number, such as "farthest" or "free from", is enough to remember | Greedy |
| You can take **parts** of items (fractional knapsack) | Greedy: best value per kilo first |
| Items are all or nothing (0/1 knapsack) | Dynamic programming |
| A small counterexample breaks every simple rule | Dynamic programming |

Say your rule out loud, then attack it with a small example. If it survives three different attacks, write it.

## Common mistakes

- **Sorting by the wrong thing.** For intervals, decide between start and end on purpose. Keep the most: sort by end. Merge: sort by start.
- **Not checking the edges.** Does a meeting that ends at 5 clash with one that starts at 5? Read the question.
- **Trusting one example.** The sample often works with a wrong rule too.
- **Updating before checking.** In jump games, check that you can stand at `i` before you use `a[i]`.

```practice
maximum-items-within-a-budget minimum-pairs-under-a-weight-limit partition-array-such-that-maximum-difference-is-k
```

```quiz
Q: To fit as many meetings as possible into one room, which one do you pick first?
- [x] The one that ends first
- [ ] The one that starts first
- [ ] The shortest
Why: Ending early leaves the most time for all the others, so swapping it in never hurts.
Q: Coins are 1, 3 and 4. Why does greedy fail for the amount 6?
- [ ] It cannot make 6 at all
- [x] It takes 4 first and then needs two more coins, while 3 + 3 uses two
- [ ] It takes too long
Why: The best first step blocked the better plan. This needs dynamic programming.
Q: In the jump game, what is the one thing you have to remember?
- [ ] Every position visited
- [ ] The largest number in the array
- [x] The farthest position reachable so far
Why: If you can reach position x, you can reach everything before it, so one number is enough.
Q: What does the exchange argument show?
- [x] That putting the greedy choice into any best solution does not make it worse
- [ ] That sorting is fast
- [ ] That there is only one best solution
Why: If the swap never hurts, starting with the greedy choice is always safe.
```
