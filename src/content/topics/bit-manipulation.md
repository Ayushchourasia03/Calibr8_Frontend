## Numbers are switches

Inside the computer, a number is a row of switches that are on (1) or off (0). Each switch is a **bit**, and each place is worth twice as much as the one to its right:

```text
place value   16   8   4   2   1
13        =    0   1   1   0   1       8 + 4 + 1 = 13
```

Working on the bits directly is very fast, because the processor handles all of them in one step. It also lets you store many yes or no answers in a single number.

## The six operators

| Operator | Name | Rule for each bit | `12` (1100) and `10` (1010) |
|---|---|---|---|
| `a & b` | AND | 1 if both are 1 | 1000 = 8 |
| `a \| b` | OR | 1 if at least one is 1 | 1110 = 14 |
| `a ^ b` | XOR | 1 if they differ | 0110 = 6 |
| `~a` | NOT | Flip every bit | -13 for 12 |
| `a << k` | Shift left | Multiply by `2^k` | `12 << 1` = 24 |
| `a >> k` | Shift right | Divide by `2^k`, drop the rest | `12 >> 1` = 6 |

A **mask** is a number with only the bits you care about switched on. `1 << i` is the mask with only bit `i` on, and it gives you the four basic moves:

| You want to | Write |
|---|---|
| Check bit `i` | `(x >> i) & 1` |
| Switch it on | `x \| (1 << i)` |
| Switch it off | `x & ~(1 << i)` |
| Flip it | `x ^ (1 << i)` |

Put brackets around every bit expression. In C++ and Java, `x & 1 == 0` is read as `x & (1 == 0)`, which is not what you meant.

## XOR: pairs cancel out

XOR has three properties that look like a magic trick:

- `a ^ a = 0`: a number cancels itself.
- `a ^ 0 = a`: zero changes nothing.
- The order does not matter.

So if every number appears twice except one, XOR all of them. The pairs disappear and the single one is left:

```steps
array: *4 7 4 9 7 / result: 0100 | i=0 | Start with 0. 0 ^ 4 = 4, which is 0100.
array: ~4 *7 4 9 7 / result: 0011 | i=1 | 0100 ^ 0111 = 0011.
array: ~4 ~7 *4 9 7 / result: 0111 | i=2 | 0011 ^ 0100 = 0111. The two 4s are gone; only 7 is left.
array: ~4 ~7 ~4 *9 7 / result: 1110 | i=3 | 0111 ^ 1001 = 1110.
array: ~4 ~7 ~4 +9 *7 / result: +1001 | i=4 | 1110 ^ 0111 = 1001, which is 9. The single number.
```

```python
def single(a):
    result = 0
    for x in a:
        result ^= x
    return result

def missing(a):                       # holds 0..n with one number missing
    result = len(a)
    for i, x in enumerate(a):
        result ^= i ^ x
    return result

print(single([4, 7, 4, 9, 7]), missing([3, 0, 1, 4]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int single(const vector<int>& a) {
    int result = 0;
    for (int x : a) result ^= x;
    return result;
}

int missing(const vector<int>& a) {  // holds 0..n with one number missing
    int result = a.size();
    for (int i = 0; i < (int)a.size(); i++) result ^= i ^ a[i];
    return result;
}

int main() {
    cout << single({4, 7, 4, 9, 7}) << " " << missing({3, 0, 1, 4}) << "\n";
}
```
```java
public class Main {
    static int single(int[] a) {
        int result = 0;
        for (int x : a) result ^= x;
        return result;
    }

    static int missing(int[] a) {  // holds 0..n with one number missing
        int result = a.length;
        for (int i = 0; i < a.length; i++) result ^= i ^ a[i];
        return result;
    }

    public static void main(String[] args) {
        System.out.println(single(new int[]{4, 7, 4, 9, 7}) + " " + missing(new int[]{3, 0, 1, 4}));
    }
}
```
```output
9 2
```

A hash map also finds the single number, but it needs `O(n)` memory. XOR needs one variable.

```practice
single-number missing-number missing-and-repeated-values-in-array
```

## The lowest set bit

Look at what subtracting 1 does to the bits:

```text
x         = 1 0 1 1 0 0
x - 1     = 1 0 1 0 1 1      the lowest 1 becomes 0, the zeros after it become 1
x & (x-1) = 1 0 1 0 0 0      only the lowest 1 was removed
```

`x & (x - 1)` **removes the lowest 1**. Two classic questions follow directly:

- **Count the 1s:** remove the lowest 1 until nothing is left. The loop runs once per 1, not once per bit.
- **Is it a power of two?** Powers of two have exactly one 1, so `x > 0 and x & (x - 1) == 0`.

Its partner `x & -x` **keeps only** the lowest 1.

```python
def count_ones(x):
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count

def is_power_of_two(x):
    return x > 0 and x & (x - 1) == 0

def count_all(n):                     # ones in every number from 0 to n
    ones = [0] * (n + 1)
    for i in range(1, n + 1):
        ones[i] = ones[i >> 1] + (i & 1)
    return ones

print(count_ones(44), is_power_of_two(64), is_power_of_two(44))
print(*count_all(8))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int countOnes(unsigned x) {
    int count = 0;
    while (x) { x &= x - 1; count++; }
    return count;
}

bool isPowerOfTwo(long long x) { return x > 0 && (x & (x - 1)) == 0; }

vector<int> countAll(int n) {  // ones in every number from 0 to n
    vector<int> ones(n + 1);
    for (int i = 1; i <= n; i++) ones[i] = ones[i >> 1] + (i & 1);
    return ones;
}

int main() {
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << countOnes(44) << " " << say(isPowerOfTwo(64)) << " " << say(isPowerOfTwo(44)) << "\n";
    auto ones = countAll(8);
    for (size_t i = 0; i < ones.size(); i++) cout << (i ? " " : "") << ones[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int countOnes(int x) {
        int count = 0;
        while (x != 0) { x &= x - 1; count++; }
        return count;
    }

    static boolean isPowerOfTwo(long x) { return x > 0 && (x & (x - 1)) == 0; }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        System.out.println(countOnes(44) + " " + say(isPowerOfTwo(64)) + " " + say(isPowerOfTwo(44)));
        int n = 8;
        int[] ones = new int[n + 1];  // ones in every number from 0 to n
        StringJoiner out = new StringJoiner(" ").add("0");
        for (int i = 1; i <= n; i++) {
            ones[i] = ones[i >> 1] + (i & 1);
            out.add(String.valueOf(ones[i]));
        }
        System.out.println(out);
    }
}
```
```output
3 True False
0 1 1 2 1 2 2 3 1
```

The last function uses a small piece of dynamic programming: shifting right removes the last bit, and the count for that smaller number is already known.

```practice
power-of-two counting-bits-up-to-n sum-of-values-at-indices-with-k-set-bits
```

## One number as a set

With `n` items, a number with `n` bits can describe any group of them: bit `i` on means "item `i` is in". Counting from 0 to `2ⁿ - 1` then visits **every subset exactly once**, without recursion.

```text
items:   A B C        mask 5 = 101  ->  { A, C }     (bit 0 is A, bit 2 is C)
```

```python
def best_under(weights, limit):       # largest total that fits
    best, n = 0, len(weights)
    for mask in range(1 << n):
        total = sum(weights[i] for i in range(n) if mask >> i & 1)
        if total <= limit:
            best = max(best, total)
    return best

print(best_under([7, 5, 9, 4], 18))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int bestUnder(const vector<int>& w, int limit) {  // largest total that fits
    int best = 0, n = w.size();
    for (int mask = 0; mask < (1 << n); mask++) {
        int total = 0;
        for (int i = 0; i < n; i++)
            if (mask >> i & 1) total += w[i];
        if (total <= limit) best = max(best, total);
    }
    return best;
}

int main() {
    cout << bestUnder({7, 5, 9, 4}, 18) << "\n";
}
```
```java
public class Main {
    static int bestUnder(int[] w, int limit) {  // largest total that fits
        int best = 0, n = w.length;
        for (int mask = 0; mask < (1 << n); mask++) {
            int total = 0;
            for (int i = 0; i < n; i++)
                if ((mask >> i & 1) == 1) total += w[i];
            if (total <= limit) best = Math.max(best, total);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(bestUnder(new int[]{7, 5, 9, 4}, 18));
    }
}
```
```output
18
```

This is `O(2ⁿ × n)`, so it is only for `n` up to about 20.

## Negative numbers

C++ and Java store negative numbers in **two's complement**: flip all bits and add 1. That is why `~x` equals `-x - 1`, and why the leftmost bit of a negative number is 1.

Two consequences matter in practice. In Java, `>>` keeps the sign while `>>>` fills with zeros. And an `int` has 32 bits, so `1 << 31` is negative and `1 << 35` is not what you expect. Use `1L << 35` in Java or `1LL << 35` in C++.

Python integers have no fixed size, so they never overflow. If a question asks for 32-bit behaviour, cut the result with `& 0xFFFFFFFF`.

## Common mistakes

- **Missing brackets.** `(x & 1) == 0` is right; `x & 1 == 0` is not.
- **Using `^` for powers.** In all three languages `2 ^ 3` is XOR and gives 1.
- **Shifting too far.** Use a 64-bit one when the position can reach 31 or more.
- **Forgetting zero.** `0 & -1` is 0, so a check for powers of two needs `x > 0`.

```practice
minimum-number-of-k-consecutive-bit-flips flipping-and-inverting-a-binary-matrix
```

```quiz
Q: What is `6 ^ 6 ^ 11`?
- [ ] 6
- [x] 11
- [ ] 0
Why: 6 ^ 6 is 0, and 0 ^ 11 is 11. Pairs cancel out.
Q: What does `x & (x - 1)` do?
- [ ] Doubles x
- [x] Removes the lowest 1 bit
- [ ] Checks whether x is odd
Why: Subtracting 1 flips the lowest 1 and everything after it, and AND keeps only what both have.
Q: How do you check whether bit 3 of `x` is on?
- [x] `(x >> 3) & 1`
- [ ] `x & 3`
- [ ] `x ^ 3`
Why: Shifting by 3 moves that bit to the last place, and `& 1` reads it.
Q: How many masks describe all subsets of 10 items?
- [ ] 100
- [x] 1,024
- [ ] 3,628,800
Why: Each item is in or out, which gives 2 to the power 10.
```
