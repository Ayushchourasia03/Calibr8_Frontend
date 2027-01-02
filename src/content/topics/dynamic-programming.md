## Remember what you solved

What is 1 + 1 + 1 + 1 + 1? You count: 5. And if I add one more "+ 1"? You say 6 at once. You did not count again, because you **remembered** the answer to the smaller question.

That is dynamic programming (DP). You use it when two things are true:

1. **The answer is built from answers to smaller versions of the same problem.**
2. **The same small versions come up again and again.**

The second point makes the difference. Plain recursion for Fibonacci solves `fib(3)` many times. Storing each answer turns `2ⁿ` steps into `n`.

```text
                fib(5)
              /        \
          fib(4)        fib(3)        fib(3) is solved twice,
          /    \         /   \        fib(2) three times...
      fib(3)  fib(2)  fib(2) fib(1)   and it gets worse quickly
```

## The five questions

Most people fail at DP because they start with the code. Start with these five questions instead, and write the answers down in words:

1. **State:** what does `dp[i]` mean? One full sentence.
2. **Transition:** how do I get `dp[i]` from smaller states? Ask: "what was the **last** decision?"
3. **Base cases:** which states do I know without any work?
4. **Order:** which states must be ready first?
5. **Answer:** where in the table is the final answer?

**Climbing stairs:** you can take 1 or 2 steps. In how many ways can you reach step `n`?

1. `dp[i]` is the number of ways to reach step `i`.
2. The last move came from step `i - 1` or from step `i - 2`, so `dp[i] = dp[i - 1] + dp[i - 2]`.
3. `dp[0] = 1` (stand still) and `dp[1] = 1`.
4. From small to large.
5. `dp[n]`.

There are two ways to write it. **Top down** is the recursion plus a memory. **Bottom up** fills a table in order. They cost the same. Bottom up has no risk of a stack overflow and often shows that you need only the last few values:

```python
from functools import lru_cache

@lru_cache(None)
def ways(n):                      # top down
    return 1 if n < 2 else ways(n - 1) + ways(n - 2)

def climb(n):                     # bottom up, only the last two values kept
    before, now = 1, 1
    for _ in range(2, n + 1):
        before, now = now, before + now
    return now

print(ways(5), climb(5), climb(40))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

long long ways(int n, vector<long long>& memo) {  // top down
    if (n < 2) return 1;
    if (memo[n]) return memo[n];
    return memo[n] = ways(n - 1, memo) + ways(n - 2, memo);
}

long long climb(int n) {  // bottom up, only the last two values kept
    long long before = 1, now = 1;
    for (int i = 2; i <= n; i++) {
        long long next = before + now;
        before = now;
        now = next;
    }
    return now;
}

int main() {
    vector<long long> memo(50);
    cout << ways(5, memo) << " " << climb(5) << " " << climb(40) << "\n";
}
```
```java
public class Main {
    static long[] memo = new long[50];

    static long ways(int n) {  // top down
        if (n < 2) return 1;
        if (memo[n] != 0) return memo[n];
        return memo[n] = ways(n - 1) + ways(n - 2);
    }

    static long climb(int n) {  // bottom up, only the last two values kept
        long before = 1, now = 1;
        for (int i = 2; i <= n; i++) {
            long next = before + now;
            before = now;
            now = next;
        }
        return now;
    }

    public static void main(String[] args) {
        System.out.println(ways(5) + " " + climb(5) + " " + climb(40));
    }
}
```
```output
8 8 165580141
```

```practice
climbing-stairs min-cost-climbing-stairs n-th-tribonacci-number fibonacci-number-dp
```

## Take it or leave it

**House robber.** Houses stand in a row with money inside. You may not rob two neighbours. What is the most you can take?

The last decision is about house `i`: **leave it**, and the best stays `dp[i - 1]`, or **take it**, and add its money to `dp[i - 2]`.

```steps
money: *2 7 9 3 1 / best: 2 | i=0 | Only one house: take it. best = 2.
money: 2 *7 9 3 1 / best: 2 7 | i=1 | Leave it (2) or take it (7). Take: 7.
money: 2 7 *9 3 1 / best: 2 7 11 | i=2 | Leave it (7), or take 9 plus the best from two houses back (2). Take: 11.
money: 2 7 9 *3 1 / best: 2 7 11 11 | i=3 | Leave it (11), or take 3 + 7 = 10. Leave: 11.
money: 2 7 9 3 *1 / best: 2 7 11 11 +12 | i=4 | Leave it (11), or take 1 + 11 = 12. Take: 12. That is houses 2, 9 and 1.
```

"Take it or leave it" is the most common transition in DP. Once you see it, a whole group of questions opens up.

```practice
house-robber maximum-sum-with-no-three-consecutive-picks maximum-sum-of-3-non-overlapping-subarrays
```

## Coins: unlimited choices

With coins 1, 3 and 4, what is the fewest number of coins for 6? Greedy says 4 + 1 + 1. DP looks at **every possible last coin**:

`dp[x]` = 1 + the smallest of `dp[x - coin]` for every coin that fits.

```text
amount   0   1   2   3   4   5   6
coins    0   1   2   1   1   2   2        6 = 3 + 3
```

```python
def fewest_coins(coins, amount):
    INF = amount + 1
    dp = [0] + [INF] * amount
    for x in range(1, amount + 1):
        for c in coins:
            if c <= x:
                dp[x] = min(dp[x], dp[x - c] + 1)
    return dp[amount] if dp[amount] < INF else -1

def count_ways(coins, amount):            # order does not matter
    dp = [1] + [0] * amount
    for c in coins:                       # coins outside, so 1+3 and 3+1 count once
        for x in range(c, amount + 1):
            dp[x] += dp[x - c]
    return dp[amount]

print(fewest_coins([1, 3, 4], 6), fewest_coins([5, 7], 3), count_ways([1, 3, 4], 6))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
    const int INF = amount + 1;
    vector<int> dp(amount + 1, INF);
    dp[0] = 0;
    for (int x = 1; x <= amount; x++)
        for (int c : coins)
            if (c <= x) dp[x] = min(dp[x], dp[x - c] + 1);
    return dp[amount] < INF ? dp[amount] : -1;
}

long long countWays(const vector<int>& coins, int amount) {  // order does not matter
    vector<long long> dp(amount + 1);
    dp[0] = 1;
    for (int c : coins)  // coins outside, so 1+3 and 3+1 count once
        for (int x = c; x <= amount; x++) dp[x] += dp[x - c];
    return dp[amount];
}

int main() {
    cout << fewestCoins({1, 3, 4}, 6) << " " << fewestCoins({5, 7}, 3) << " " << countWays({1, 3, 4}, 6) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int fewestCoins(int[] coins, int amount) {
        final int INF = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int x = 1; x <= amount; x++)
            for (int c : coins)
                if (c <= x) dp[x] = Math.min(dp[x], dp[x - c] + 1);
        return dp[amount] < INF ? dp[amount] : -1;
    }

    static long countWays(int[] coins, int amount) {  // order does not matter
        long[] dp = new long[amount + 1];
        dp[0] = 1;
        for (int c : coins)  // coins outside, so 1+3 and 3+1 count once
            for (int x = c; x <= amount; x++) dp[x] += dp[x - c];
        return dp[amount];
    }

    public static void main(String[] args) {
        int[] coins = {1, 3, 4};
        System.out.println(fewestCoins(coins, 6) + " " + fewestCoins(new int[]{5, 7}, 3) + " " + countWays(coins, 6));
    }
}
```
```output
2 -1 4
```

## Knapsack: each item once

Items have a weight and a value, the bag holds a limited weight, and each item can be used **once**. Take it or leave it again, but now the state needs two things: which items were considered, and how much room is left.

One row is enough if you fill it **from large to small**. Then `dp[room - weight]` still holds the value from before this item. Going from small to large would use the item several times, which is right for coins and wrong here.

```python
def knapsack(weights, values, room):
    dp = [0] * (room + 1)
    for w, v in zip(weights, values):
        for r in range(room, w - 1, -1):       # large to small: each item once
            dp[r] = max(dp[r], dp[r - w] + v)
    return dp[room]

def can_split(a):                              # two groups with equal sums?
    if sum(a) % 2:
        return False
    half = sum(a) // 2
    return knapsack(a, a, half) == half

print(knapsack([1, 3, 4, 5], [1, 4, 5, 7], 7), can_split([1, 5, 11, 5]), can_split([1, 2, 3, 5]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int knapsack(const vector<int>& w, const vector<int>& v, int room) {
    vector<int> dp(room + 1, 0);
    for (size_t i = 0; i < w.size(); i++)
        for (int r = room; r >= w[i]; r--)  // large to small: each item once
            dp[r] = max(dp[r], dp[r - w[i]] + v[i]);
    return dp[room];
}

bool canSplit(const vector<int>& a) {  // two groups with equal sums?
    int sum = accumulate(a.begin(), a.end(), 0);
    return sum % 2 == 0 && knapsack(a, a, sum / 2) == sum / 2;
}

int main() {
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << knapsack({1, 3, 4, 5}, {1, 4, 5, 7}, 7) << " " << say(canSplit({1, 5, 11, 5})) << " " << say(canSplit({1, 2, 3, 5})) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int knapsack(int[] w, int[] v, int room) {
        int[] dp = new int[room + 1];
        for (int i = 0; i < w.length; i++)
            for (int r = room; r >= w[i]; r--)  // large to small: each item once
                dp[r] = Math.max(dp[r], dp[r - w[i]] + v[i]);
        return dp[room];
    }

    static boolean canSplit(int[] a) {  // two groups with equal sums?
        int sum = Arrays.stream(a).sum();
        return sum % 2 == 0 && knapsack(a, a, sum / 2) == sum / 2;
    }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        System.out.println(knapsack(new int[]{1, 3, 4, 5}, new int[]{1, 4, 5, 7}, 7) + " " + say(canSplit(new int[]{1, 5, 11, 5})) + " " + say(canSplit(new int[]{1, 2, 3, 5})));
    }
}
```
```output
9 True False
```

```practice
coin-change-min-coins partition-equal-subset-sum
```

## Two strings: a table of prefixes

When a question compares two strings, let `dp[i][j]` be the answer for the first `i` letters of one and the first `j` letters of the other. Look at the **last letters**.

Longest common subsequence:

- They match: both can be used, so `dp[i][j] = dp[i - 1][j - 1] + 1`.
- They differ: drop one of them, so take the larger of `dp[i - 1][j]` and `dp[i][j - 1]`.

| | (empty) | a | c | e |
|---|---|---|---|---|
| **(empty)** | 0 | 0 | 0 | 0 |
| **a** | 0 | 1 | 1 | 1 |
| **b** | 0 | 1 | 1 | 1 |
| **c** | 0 | 1 | 2 | 2 |
| **d** | 0 | 1 | 2 | 2 |
| **e** | 0 | 1 | 2 | 3 |

Edit distance is the same table with three choices when the letters differ: insert, delete or replace, each costing 1.

```python
def lcs(s, t):
    dp = [[0] * (len(t) + 1) for _ in range(len(s) + 1)]
    for i in range(1, len(s) + 1):
        for j in range(1, len(t) + 1):
            if s[i - 1] == t[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[-1][-1]

def edit_distance(s, t):
    dp = [[i + j for j in range(len(t) + 1)] for i in range(len(s) + 1)]
    for i in range(1, len(s) + 1):
        for j in range(1, len(t) + 1):
            if s[i - 1] == t[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[-1][-1]

print(lcs("abcde", "ace"), edit_distance("horse", "ros"))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int lcs(const string& s, const string& t) {
    vector<vector<int>> dp(s.size() + 1, vector<int>(t.size() + 1, 0));
    for (size_t i = 1; i <= s.size(); i++)
        for (size_t j = 1; j <= t.size(); j++)
            dp[i][j] = s[i - 1] == t[j - 1] ? dp[i - 1][j - 1] + 1 : max(dp[i - 1][j], dp[i][j - 1]);
    return dp[s.size()][t.size()];
}

int editDistance(const string& s, const string& t) {
    vector<vector<int>> dp(s.size() + 1, vector<int>(t.size() + 1));
    for (size_t i = 0; i <= s.size(); i++)
        for (size_t j = 0; j <= t.size(); j++) {
            if (i == 0 || j == 0) dp[i][j] = i + j;
            else if (s[i - 1] == t[j - 1]) dp[i][j] = dp[i - 1][j - 1];
            else dp[i][j] = 1 + min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});
        }
    return dp[s.size()][t.size()];
}

int main() {
    cout << lcs("abcde", "ace") << " " << editDistance("horse", "ros") << "\n";
}
```
```java
public class Main {
    static int lcs(String s, String t) {
        int[][] dp = new int[s.length() + 1][t.length() + 1];
        for (int i = 1; i <= s.length(); i++)
            for (int j = 1; j <= t.length(); j++)
                dp[i][j] = s.charAt(i - 1) == t.charAt(j - 1) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        return dp[s.length()][t.length()];
    }

    static int editDistance(String s, String t) {
        int[][] dp = new int[s.length() + 1][t.length() + 1];
        for (int i = 0; i <= s.length(); i++)
            for (int j = 0; j <= t.length(); j++) {
                if (i == 0 || j == 0) dp[i][j] = i + j;
                else if (s.charAt(i - 1) == t.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1];
                else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
            }
        return dp[s.length()][t.length()];
    }

    public static void main(String[] args) {
        System.out.println(lcs("abcde", "ace") + " " + editDistance("horse", "ros"));
    }
}
```
```output
3 3
```

```practice
longest-common-subsequence edit-distance distinct-subsequences-count
```

## Grids and sequences

**Grid paths.** If you may only move right or down, you arrive at a cell from above or from the left. So `dp[r][c]` combines those two. That covers counting paths, the cheapest path and the largest sum.

**Longest increasing subsequence.** Let `dp[i]` be the length of the longest one that **ends at `i`**. It extends the best earlier item that is smaller. That is `O(n²)`. The faster version keeps the smallest possible last value for every length and finds the place with binary search, which gives `O(n log n)`.

Notice the trick in the state: "ends at `i`" gives the transition something to hold on to. Then the final answer is the largest `dp[i]`, not the last one.

```practice
unique-paths-grid pascal-triangle-row-elements longest-increasing-subsequence minimum-falling-path-sum-ii
```

## How to recognise DP

- "In how many ways…", "the fewest…", "the largest…", "is it possible…"
- Each step has a few choices, and a choice changes what is possible later.
- Greedy fails on a small example.
- The limits are in the hundreds or low thousands, which fits an `O(n²)` table.

If you are stuck, write the plain recursion first and make it correct. Look at its arguments: **they are your state.** Add a memory, and you have DP.

## Common mistakes

- **No clear sentence for the state.** If you cannot say what `dp[i]` means, the transition will be wrong.
- **Wrong base cases.** One way to make amount 0 is to take nothing, so `dp[0] = 1` when counting and `0` when minimising.
- **Wrong loop direction** in the one-row knapsack.
- **Infinity that overflows.** `INT_MAX + 1` is negative. Use a value such as `amount + 1`.
- **Returning the wrong cell.** Is the answer the last entry, or the best of all entries?

```practice
counting-bits-up-to-n max-alternating-subsequence-sum longest-chain-of-nested-pairs
```

```quiz
Q: What should you write down first?
- [ ] The loops
- [ ] The final answer
- [x] What `dp[i]` means, as a full sentence
Why: The transition, the base cases and the order all follow from the meaning of the state.
Q: In the house robber question, what are the two options at house i?
- [x] Keep the best up to i - 1, or take house i plus the best up to i - 2
- [ ] Take house i - 1 or house i + 1
- [ ] Take the richest house left
Why: Taking house i rules out its neighbour, so you add the best from two houses back.
Q: Why does the one-row knapsack loop from large to small?
- [ ] It is faster
- [x] So that each item is used at most once
- [ ] So that the table is sorted
Why: dp[r - w] must still be the value from before this item. Small to large would already include it.
Q: The recursion has the arguments `(i, room)`. What does the table look like?
- [ ] One number
- [ ] A list with one entry per item
- [x] A table with one entry for each pair of i and room
Why: The arguments of the recursion are exactly the state of the DP.
```
