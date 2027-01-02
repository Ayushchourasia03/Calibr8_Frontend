## What a program does

A program is a list of instructions. The computer runs them from top to bottom, one at a time, and never guesses what you meant. Almost every coding question has the same three parts:

1. **Read the input.** Numbers or text that the question gives you.
2. **Work on it.** Compare, add, repeat, remember.
3. **Print the answer** in exactly the format the question asks for.

Here is a complete program with all three parts. It reads two numbers and prints their sum. Programs on Calibr8 work the same way: the judge types the input, your program prints the answer.

```python
line = "4 9"                  # on Calibr8 this is: line = input()
a, b = map(int, line.split())
print(a + b)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    istringstream in("4 9");  // on Calibr8 you read from cin instead of in
    int a, b;
    in >> a >> b;
    cout << a + b << "\n";
}
```
```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner("4 9");  // on Calibr8: new Scanner(System.in)
        int a = in.nextInt();
        int b = in.nextInt();
        System.out.println(a + b);
    }
}
```
```output
13
```

Print nothing extra. A line such as `Enter a number:` is part of your output, and the judge will mark the answer wrong.

## Variables: giving values a name

A **variable** is a named box that holds one value. `total = 5` puts 5 in the box called `total`. Writing `total = total + 3` reads the old value, adds 3, and puts 8 back in the same box. The right side is always worked out first.

Every value has a **type**, and the type decides what you can do with it:

| Type | Example | Used for |
|---|---|---|
| Whole number (`int`) | `42` | Counting, positions, sums |
| Large whole number (`long`) | `9000000000` | Sums that can pass about 2 billion in C++ and Java |
| Decimal number (`double`, `float`) | `3.5` | Averages and measurements |
| Text (`string`) | `"hello"` | Names, words, lines of input |
| True or false (`bool`) | `true` | Answers to yes or no questions |

Two operations surprise most beginners:

- **Whole-number division drops the remainder.** In C++ and Java, `7 / 2` is `3`. In Python, use `7 // 2` for the same result.
- **`%` gives the remainder.** `7 % 2` is `1`. It answers questions such as "is this number even?" (`n % 2 == 0`) and "what is the last digit?" (`n % 10`).

## Conditions: choosing what to do

An `if` runs its block only when a condition is true. `else if` is tried when the ones before it failed, and `else` catches everything left over. Only the first matching block runs, so **put the most specific condition first**.

FizzBuzz is the classic example. For each number print `Fizz` if it divides by 3, `Buzz` if it divides by 5, and `FizzBuzz` if it divides by both.

```python
def word(n):
    if n % 15 == 0:
        return "FizzBuzz"
    if n % 3 == 0:
        return "Fizz"
    if n % 5 == 0:
        return "Buzz"
    return str(n)

print(" ".join(word(n) for n in range(1, 16)))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

string word(int n) {
    if (n % 15 == 0) return "FizzBuzz";
    if (n % 3 == 0) return "Fizz";
    if (n % 5 == 0) return "Buzz";
    return to_string(n);
}

int main() {
    for (int n = 1; n <= 15; n++) cout << word(n) << (n < 15 ? " " : "\n");
}
```
```java
public class Main {
    static String word(int n) {
        if (n % 15 == 0) return "FizzBuzz";
        if (n % 3 == 0) return "Fizz";
        if (n % 5 == 0) return "Buzz";
        return String.valueOf(n);
    }

    public static void main(String[] args) {
        StringBuilder out = new StringBuilder();
        for (int n = 1; n <= 15; n++) out.append(word(n)).append(n < 15 ? " " : "");
        System.out.println(out);
    }
}
```
```output
1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz
```

If the check for 3 came first, 15 would print `Fizz` and the last rule would never run.

## Loops: doing it again

A **for loop** repeats a known number of times. A **while loop** repeats as long as something stays true. Use `for` to go through a list, and `while` when you cannot say in advance how many rounds you need.

Most first questions use one loop and one variable that remembers something. That variable is called an **accumulator**. To find the largest number, remember the best one seen so far:

```steps
*4 9 2 11 7 | i=0 | Start by believing the first number: best = 4.
~4 *9 2 11 7 | i=1 | 9 is larger than 4, so best = 9.
~4 ~9 *2 11 7 | i=2 | 2 is not larger than 9. Nothing changes.
~4 ~9 ~2 *11 7 | i=3 | 11 is larger than 9, so best = 11.
~4 ~9 ~2 +11 *7 | i=4 | 7 is not larger. The loop ends and the answer is 11.
```

The same shape answers many questions. Only the starting value and the update change:

| You want | Start with | For each `x` |
|---|---|---|
| Sum | `0` | add `x` |
| How many match a rule | `0` | add 1 if it matches |
| Largest | the first number | keep the larger one |
| Product | `1` | multiply by `x` |

Start the largest with the first number, not with `0`. If every number is negative, `0` would win and it is not even in the list.

A `while` loop is the natural choice for taking a number apart digit by digit. `n % 10` reads the last digit and `n / 10` removes it:

```python
def digit_sum(n):
    total = 0
    while n > 0:
        total += n % 10   # the last digit
        n //= 10          # remove it
    return total

def reverse(n):
    result = 0
    while n > 0:
        result = result * 10 + n % 10
        n //= 10
    return result

print(digit_sum(4729), reverse(4729))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int digitSum(int n) {
    int total = 0;
    while (n > 0) {
        total += n % 10;  // the last digit
        n /= 10;          // remove it
    }
    return total;
}

int reverseNumber(int n) {
    int result = 0;
    while (n > 0) {
        result = result * 10 + n % 10;
        n /= 10;
    }
    return result;
}

int main() {
    cout << digitSum(4729) << " " << reverseNumber(4729) << "\n";
}
```
```java
public class Main {
    static int digitSum(int n) {
        int total = 0;
        while (n > 0) {
            total += n % 10;  // the last digit
            n /= 10;          // remove it
        }
        return total;
    }

    static int reverse(int n) {
        int result = 0;
        while (n > 0) {
            result = result * 10 + n % 10;
            n /= 10;
        }
        return result;
    }

    public static void main(String[] args) {
        System.out.println(digitSum(4729) + " " + reverse(4729));
    }
}
```
```output
22 9274
```

Every `while` loop needs something inside it that moves it towards its end. Forget `n //= 10` and it runs forever.

```practice
running-sum-of-1d-array count-elements-greater-than-k max-consecutive-ones find-numbers-with-even-number-of-digits
```

## Loops inside loops

Put one loop inside another and the inner one runs fully for every step of the outer one. You need this for grids (rows and columns) and for comparing every pair.

To count the pairs in a list that add up to a target, the outer loop picks the first number and the inner loop tries every number **after** it. Starting the inner loop at `i + 1` means no number is paired with itself and no pair is counted twice.

```python
def count_pairs(a, target):
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                count += 1
    return count

print(count_pairs([1, 5, 3, 3, 4], 6))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int countPairs(const vector<int>& a, int target) {
    int count = 0;
    for (int i = 0; i < (int)a.size(); i++)
        for (int j = i + 1; j < (int)a.size(); j++)
            if (a[i] + a[j] == target) count++;
    return count;
}

int main() {
    cout << countPairs({1, 5, 3, 3, 4}, 6) << "\n";
}
```
```java
public class Main {
    static int countPairs(int[] a, int target) {
        int count = 0;
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++)
                if (a[i] + a[j] == target) count++;
        return count;
    }

    public static void main(String[] args) {
        System.out.println(countPairs(new int[]{1, 5, 3, 3, 4}, 6));
    }
}
```
```output
2
```

## How fast is fast enough?

Two correct programs can differ a lot in speed. We describe speed by asking: **if the input gets larger, how much more work is there?** This is written with a big O.

| Name | Example | Work for n = 1,000 | Work for n = 100,000 |
|---|---|---|---|
| `O(1)` | Look at one element | 1 | 1 |
| `O(log n)` | Halve the range each time | 10 | 17 |
| `O(n)` | One loop | 1,000 | 100,000 |
| `O(n log n)` | Sorting | 10,000 | 1,700,000 |
| `O(n²)` | A loop inside a loop | 1,000,000 | 10,000,000,000 |

A judge machine does roughly 100 million simple steps in a second. So before you write anything, look at the limits in the question:

- `n` up to about 1,000: a loop inside a loop is fine.
- `n` up to 100,000: you need one loop, or sorting.
- `n` up to a billion: you cannot even loop over it. Look for a formula or a way to halve the range.

On Calibr8 every solution is checked on three tiers of tests. The first tier accepts the slow idea, so **write the simple version first**, pass that tier, then look for the repeated work you can avoid.

## Functions: naming a piece of work

A function takes values in, does one job, and returns a result. You write it once and use it many times. Good functions make bugs easy to find, because you can test each one on its own.

Two rules cover most cases. A function should do **one** thing that you can say in a short sentence. And it should **return** its answer, not print it, so the rest of the program can use the value.

## How to attack a question

Use the same five steps every time, even on easy questions:

1. **Say it in your own words.** What goes in, what comes out? Read the example and explain why its answer is right.
2. **Solve a tiny case by hand.** Use three or four numbers and watch what you do. That is usually the algorithm.
3. **Write the steps in plain language** before any code.
4. **Code it** in small pieces.
5. **Dry run it.** Take a pencil, write the variables in a row, and follow the program line by line with the example.

Then test the corners: one element, all equal, zero, negative numbers, and the largest allowed size.

## Common mistakes

- **Off by one.** A list of `n` items has indexes `0` to `n - 1`. Reading `a[n]` is outside the list.
- **`=` and `==`.** One equals sign stores a value. Two compare.
- **Resetting in the wrong place.** If `total = 0` is inside the loop, it forgets everything each round.
- **Overflow.** In C++ and Java, an `int` holds values up to about 2.1 billion. Use `long` or `long long` for sums of many large numbers.
- **Wrong output format.** Extra spaces, words or missing line breaks turn a right answer into a wrong one.

```practice
palindrome-number add-digits-digital-root power-of-two perfect-number-check
```

```quiz
Q: What does `17 % 5` give?
- [ ] 3
- [x] 2
- [ ] 3.4
- [ ] 12
Why: 5 fits into 17 three times, which is 15. The remainder is 2.
Q: You look for the largest number in a list that may hold only negative numbers. What should `best` start as?
- [x] The first number in the list
- [ ] 0
- [ ] The length of the list
- [ ] 1
Why: Starting at 0 would give 0 as the answer, even though 0 is not in the list.
Q: The limits say n is at most 100,000. Which plan is too slow?
- [ ] One loop over the list
- [ ] Sorting, then one loop
- [x] A loop inside a loop over the whole list
- [ ] Two loops, one after the other
Why: 100,000 × 100,000 is ten billion steps. Two loops after each other are only 200,000.
Q: Why does the inner loop of the pairs program start at `i + 1`?
- [ ] To make it run faster by skipping the answer
- [ ] Because indexes start at 1
- [x] So that no element is paired with itself and no pair is counted twice
Why: The pair (i, j) is the same as (j, i). Starting after i visits each pair once.
```
