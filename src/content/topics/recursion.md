## A function that calls itself

You stand in a long queue and want to know your position. You could count everyone. Or you could ask the person in front of you, who asks the person in front of them, and so on. The first person says "1", and every answer on the way back adds one.

That is recursion: **solve a problem by asking the same question about a smaller version of it.** Every recursive function has two parts:

- **Base case:** the version so small that you know the answer at once. Here, the first person in the queue.
- **Recursive step:** make the problem smaller, call yourself, and use the answer.

Without a base case the calls never stop, and the program ends with a stack overflow.

## Trust the smaller call

Beginners try to follow every call in their head and get lost. Do this instead: **assume the smaller call already works**, and only ask what you have to do with its answer.

For the factorial, `n! = n × (n - 1)!`. If someone hands you `(n - 1)!`, you multiply by `n` and you are done.

Behind the scenes, each call waits on the **call stack** until the smaller one returns:

```steps
stack: *f(4) | | f(4) needs f(3), so it waits.
stack: f(4) *f(3) | | f(3) needs f(2) and waits too.
stack: f(4) f(3) *f(2) | | f(2) needs f(1).
stack: f(4) f(3) f(2) +f(1) | | f(1) is the base case. It returns 1 straight away.
stack: f(4) f(3) +f(2) | | f(2) wakes up: 2 × 1 = 2.
stack: f(4) +f(3) | | f(3) wakes up: 3 × 2 = 6.
stack: +f(4) | | f(4) wakes up: 4 × 6 = 24. Done.
```

Each waiting call takes memory. A recursion that goes `n` levels deep uses `O(n)` space even if it creates no lists. Python stops at about 1,000 levels by default, so for deep recursion use a loop or raise the limit.

## Fewer calls: fast power

How you make the problem smaller decides how fast it is. To compute `x` to the power `n`, you could multiply `n` times. Or you could use this fact: `x¹⁰ = x⁵ × x⁵`. **One** smaller call gives you both halves, so `n` is halved each time and only `log n` calls are needed.

```python
def power(x, n, mod):
    if n == 0:
        return 1
    half = power(x, n // 2, mod)      # call once, use twice
    result = half * half % mod
    return result * x % mod if n % 2 else result

print(power(3, 13, 1000), power(2, 1000000000, 1000000007))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

long long power(long long x, long long n, long long mod) {
    if (n == 0) return 1;
    long long half = power(x, n / 2, mod);  // call once, use twice
    long long result = half * half % mod;
    return n % 2 ? result * x % mod : result;
}

int main() {
    cout << power(3, 13, 1000) << " " << power(2, 1000000000, 1000000007) << "\n";
}
```
```java
public class Main {
    static long power(long x, long n, long mod) {
        if (n == 0) return 1;
        long half = power(x, n / 2, mod);  // call once, use twice
        long result = half * half % mod;
        return n % 2 == 1 ? result * x % mod : result;
    }

    public static void main(String[] args) {
        System.out.println(power(3, 13, 1000) + " " + power(2, 1000000000, 1000000007));
    }
}
```
```output
323 140625001
```

Writing `power(x, n/2) * power(x, n/2)` looks the same but makes two calls each time, and all the speed is gone.

```practice
power-of-two pow-x-n-mod fibonacci-number-dp climbing-stairs
```

## How much does a recursion cost?

Draw the calls as a tree. The time is the **number of calls** multiplied by the work in each.

| Shape | Calls | Example |
|---|---|---|
| One call on `n - 1` | `n` | Factorial |
| One call on `n / 2` | `log n` | Fast power, binary search |
| Two calls on `n / 2`, plus one pass | `n log n` | Merge sort |
| Two calls on `n - 1` | `2ⁿ` | Plain Fibonacci, all subsets |

Plain Fibonacci is slow because it solves the same small problems again and again. Store each answer the first time and it drops to `O(n)`. That is called **memoisation**, and it is the door to dynamic programming.

## Backtracking: explore, undo, explore

Some questions ask for **all** possibilities: all subsets, all orders, every way to place queens. Backtracking builds one candidate step by step. When it is complete or cannot work, you undo the last step and try the next option.

It always has the same three lines: **choose, explore, un-choose**.

To list all subsets, decide at each position which item to take next:

```text
                     []
          /           |        \
        [1]          [2]       [3]
       /    \         |
   [1,2]   [1,3]    [2,3]
     |
  [1,2,3]
```

```python
def subsets(a):
    out, path = [], []

    def explore(start):
        out.append(path[:])           # a copy of the current choice
        for i in range(start, len(a)):
            path.append(a[i])         # choose
            explore(i + 1)            # explore
            path.pop()                # un-choose

    explore(0)
    return out

print(" ".join("{" + ",".join(map(str, s)) + "}" for s in subsets([1, 2, 3])))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void explore(const vector<int>& a, int start, vector<int>& path, vector<vector<int>>& out) {
    out.push_back(path);                 // a copy of the current choice
    for (int i = start; i < (int)a.size(); i++) {
        path.push_back(a[i]);            // choose
        explore(a, i + 1, path, out);    // explore
        path.pop_back();                 // un-choose
    }
}

int main() {
    vector<int> a = {1, 2, 3}, path;
    vector<vector<int>> out;
    explore(a, 0, path, out);
    for (size_t k = 0; k < out.size(); k++) {
        cout << (k ? " {" : "{");
        for (size_t i = 0; i < out[k].size(); i++) cout << (i ? "," : "") << out[k][i];
        cout << "}";
    }
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static void explore(int[] a, int start, List<Integer> path, List<List<Integer>> out) {
        out.add(new ArrayList<>(path));      // a copy of the current choice
        for (int i = start; i < a.length; i++) {
            path.add(a[i]);                  // choose
            explore(a, i + 1, path, out);    // explore
            path.remove(path.size() - 1);    // un-choose
        }
    }

    public static void main(String[] args) {
        List<List<Integer>> out = new ArrayList<>();
        explore(new int[]{1, 2, 3}, 0, new ArrayList<>(), out);
        StringJoiner line = new StringJoiner(" ");
        for (List<Integer> s : out) line.add("{" + s.toString().replaceAll("[\\[\\] ]", "") + "}");
        System.out.println(line);
    }
}
```
```output
{} {1} {1,2} {1,2,3} {1,3} {2} {2,3} {3}
```

Change one line and you get a different question:

- **Combinations of size k:** store the path only when its length is `k`.
- **Reuse allowed** (coin combinations): call `explore(i)` and not `explore(i + 1)`.
- **Permutations:** start every loop at 0 and skip the items already used.
- **Duplicates in the input:** sort first, then skip an item equal to the one before it at the same level.

## Cut branches early

Backtracking can take `2ⁿ` or `n!` steps, so the skill is in **pruning**: stop as soon as a partial choice cannot lead to an answer.

In the N-Queens puzzle you place one queen per row. Before placing one, check whether its column and both diagonals are free. Cells on the same diagonal share `row + col` or `row - col`, so three sets are enough to check in `O(1)`:

```python
def count_queens(n):
    cols, down, up = set(), set(), set()

    def place(row):
        if row == n:
            return 1
        ways = 0
        for c in range(n):
            if c in cols or row - c in down or row + c in up:
                continue                       # attacked: prune
            cols.add(c); down.add(row - c); up.add(row + c)
            ways += place(row + 1)
            cols.remove(c); down.remove(row - c); up.remove(row + c)
        return ways

    return place(0)

print(count_queens(4), count_queens(6), count_queens(8))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int place(int row, int n, vector<bool>& cols, vector<bool>& down, vector<bool>& up) {
    if (row == n) return 1;
    int ways = 0;
    for (int c = 0; c < n; c++) {
        if (cols[c] || down[row - c + n] || up[row + c]) continue;  // attacked: prune
        cols[c] = down[row - c + n] = up[row + c] = true;
        ways += place(row + 1, n, cols, down, up);
        cols[c] = down[row - c + n] = up[row + c] = false;
    }
    return ways;
}

int countQueens(int n) {
    vector<bool> cols(n), down(2 * n + 1), up(2 * n);
    return place(0, n, cols, down, up);
}

int main() {
    cout << countQueens(4) << " " << countQueens(6) << " " << countQueens(8) << "\n";
}
```
```java
public class Main {
    static int place(int row, int n, boolean[] cols, boolean[] down, boolean[] up) {
        if (row == n) return 1;
        int ways = 0;
        for (int c = 0; c < n; c++) {
            if (cols[c] || down[row - c + n] || up[row + c]) continue;  // attacked: prune
            cols[c] = down[row - c + n] = up[row + c] = true;
            ways += place(row + 1, n, cols, down, up);
            cols[c] = down[row - c + n] = up[row + c] = false;
        }
        return ways;
    }

    static int countQueens(int n) {
        return place(0, n, new boolean[n], new boolean[2 * n + 1], new boolean[2 * n]);
    }

    public static void main(String[] args) {
        System.out.println(countQueens(4) + " " + countQueens(6) + " " + countQueens(8));
    }
}
```
```output
2 4 92
```

**Look at the limits.** If `n` is at most about 20, the question is probably asking for exactly this kind of search.

## Common mistakes

- **No base case, or one that is skipped.** If the base case is `n == 0` and you go down in steps of 2, odd numbers jump past it.
- **Saving the path without copying it.** All saved answers then point to the same list, which is empty at the end.
- **Forgetting to undo.** Every change made before the call must be reversed after it.
- **Doing the same work again.** If the same arguments come back often, store the answers.
- **Very deep recursion.** A list with 100,000 nodes will overflow the stack in most languages. Use a loop.

```practice
next-permutation min-cost-climbing-stairs build-array-from-permutation factorial-trailing-zeroes
```

```quiz
Q: What happens if a recursive function has no base case?
- [ ] It returns 0
- [ ] The computer adds one
- [x] It keeps calling itself until the stack is full
Why: Every call waits for another one, and each waiting call uses stack memory.
Q: Fast power needs about how many calls for n = 1,000,000,000?
- [x] 30
- [ ] 31,623
- [ ] 1,000,000,000
Why: n is halved in each call, and a billion can be halved about 30 times.
Q: In backtracking, why do you remove the item after the recursive call?
- [ ] To save memory
- [x] So the next option starts from the same state
- [ ] To sort the path
Why: The path is shared by all branches, so each branch must leave it as it found it.
Q: The question says n is at most 15 and asks for all valid arrangements. What fits best?
- [ ] Binary search
- [ ] One loop
- [x] Backtracking with pruning
Why: Such a small limit is a hint that trying the possibilities is expected.
```
