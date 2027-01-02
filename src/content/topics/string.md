## A string is an array of characters

Everything you know about arrays works on strings: indexes start at 0, `s[i]` is one character, and one loop visits them all. Two things are different.

**Characters are numbers underneath.** The letter `a` is 97, `b` is 98, and so on. So `c - 'a'` gives a letter's place in the alphabet, from 0 to 25. In Python, use `ord(c) - ord('a')`.

**Strings are often immutable.** In Python and Java you cannot change a character. Writing `s = s + c` builds a whole new string each time. In a loop over `n` characters that copies 1 + 2 + 3 + … + n characters, which is `O(n²)`. Collect the pieces and join them once:

| Language | Build text with |
|---|---|
| Python | a list, then `"".join(parts)` |
| Java | `StringBuilder` |
| C++ | `string` itself; `+=` adds to the end cheaply |

## Two pointers: palindromes

A palindrome reads the same in both directions. You do not need to reverse anything. Put one finger on each end, compare, and move both towards the middle.

```steps
*r a c e c a *r | l=0 r=6 | r and r match. Move both fingers in.
~r *a c e c *a ~r | l=1 r=5 | a and a match.
~r ~a *c e *c ~a ~r | l=2 r=4 | c and c match.
~r ~a ~c +e ~c ~a ~r | l=3 r=3 | The fingers met. It is a palindrome.
```

Interview versions add a twist, such as ignoring spaces, punctuation and upper case. Let each finger skip what does not count:

```python
def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        if not s[l].isalnum():
            l += 1
        elif not s[r].isalnum():
            r -= 1
        elif s[l].lower() != s[r].lower():
            return False
        else:
            l += 1
            r -= 1
    return True

print(is_palindrome("Was it a car, or a cat I saw?"), is_palindrome("calibrate"))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(const string& s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) {
        if (!isalnum((unsigned char)s[l])) l++;
        else if (!isalnum((unsigned char)s[r])) r--;
        else if (tolower(s[l]) != tolower(s[r])) return false;
        else { l++; r--; }
    }
    return true;
}

int main() {
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << say(isPalindrome("Was it a car, or a cat I saw?")) << " " << say(isPalindrome("calibrate")) << "\n";
}
```
```java
public class Main {
    static boolean isPalindrome(String s) {
        int l = 0, r = s.length() - 1;
        while (l < r) {
            char a = s.charAt(l), b = s.charAt(r);
            if (!Character.isLetterOrDigit(a)) l++;
            else if (!Character.isLetterOrDigit(b)) r--;
            else if (Character.toLowerCase(a) != Character.toLowerCase(b)) return false;
            else { l++; r--; }
        }
        return true;
    }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        System.out.println(say(isPalindrome("Was it a car, or a cat I saw?")) + " " + say(isPalindrome("calibrate")));
    }
}
```
```output
True False
```

```practice
valid-palindrome-alphanumeric reverse-string-in-place reverse-vowels-of-a-string valid-palindrome-ii-one-deletion
```

## Counting letters

Two words are anagrams if they use the same letters the same number of times. Count the letters of one, subtract the letters of the other, and check that everything is zero. That takes `O(n)`, while sorting both words takes `O(n log n)`.

The same array of 26 counters finds the first letter that appears once, checks whether one word can be built from another, and is the heart of most sliding-window questions on strings.

```practice
valid-anagram first-unique-character-in-a-string can-one-string-be-built-from-another
```

## Palindromes inside a string: grow from the middle

How do you find the longest palindrome **inside** a string? Checking every substring costs `O(n³)`. Turn it around: every palindrome has a middle. Stand on each possible middle and grow outwards while both sides match.

There are two kinds of middle. An odd palindrome such as `aba` has a letter in the middle. An even one such as `abba` has a gap. So try both `(i, i)` and `(i, i + 1)`.

```python
def longest_palindrome(s):
    best = ""
    for i in range(len(s)):
        for l, r in ((i, i), (i, i + 1)):
            while l >= 0 and r < len(s) and s[l] == s[r]:
                l -= 1
                r += 1
            if r - l - 1 > len(best):   # the loop went one step too far
                best = s[l + 1:r]
    return best

print(longest_palindrome("xabbacd"), longest_palindrome("bananas"))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

string longestPalindrome(const string& s) {
    int start = 0, length = 0, n = s.size();
    for (int i = 0; i < n; i++) {
        for (int gap = 0; gap <= 1; gap++) {
            int l = i, r = i + gap;
            while (l >= 0 && r < n && s[l] == s[r]) { l--; r++; }
            if (r - l - 1 > length) {  // the loop went one step too far
                length = r - l - 1;
                start = l + 1;
            }
        }
    }
    return s.substr(start, length);
}

int main() {
    cout << longestPalindrome("xabbacd") << " " << longestPalindrome("bananas") << "\n";
}
```
```java
public class Main {
    static String longestPalindrome(String s) {
        int start = 0, length = 0, n = s.length();
        for (int i = 0; i < n; i++) {
            for (int gap = 0; gap <= 1; gap++) {
                int l = i, r = i + gap;
                while (l >= 0 && r < n && s.charAt(l) == s.charAt(r)) { l--; r++; }
                if (r - l - 1 > length) {  // the loop went one step too far
                    length = r - l - 1;
                    start = l + 1;
                }
            }
        }
        return s.substring(start, start + length);
    }

    public static void main(String[] args) {
        System.out.println(longestPalindrome("xabbacd") + " " + longestPalindrome("bananas"));
    }
}
```
```output
abba anana
```

There are about `2n` middles and each grows at most `n` steps, so this is `O(n²)` time with no extra memory.

```practice
longest-palindromic-substring-length palindromic-substrings-count longest-palindrome-length
```

## Reading text piece by piece

Many placement questions ask you to **parse**: turn text into something else by walking through it with a little state. Common tools are `split` for words, a running number for digits, and a look at the next character.

To read a number inside text, keep `value = value * 10 + digit`. Here a compressed string such as `a3b2` is written out in full, and numbers may have several digits:

```python
def expand(s):
    out, i = [], 0
    while i < len(s):
        letter = s[i]
        i += 1
        count = 0
        while i < len(s) and s[i].isdigit():
            count = count * 10 + int(s[i])
            i += 1
        out.append(letter * max(count, 1))
    return "".join(out)

print(expand("a3bc12"))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

string expand(const string& s) {
    string out;
    size_t i = 0;
    while (i < s.size()) {
        char letter = s[i++];
        int count = 0;
        while (i < s.size() && isdigit((unsigned char)s[i])) count = count * 10 + (s[i++] - '0');
        out.append(max(count, 1), letter);
    }
    return out;
}

int main() {
    cout << expand("a3bc12") << "\n";
}
```
```java
public class Main {
    static String expand(String s) {
        StringBuilder out = new StringBuilder();
        int i = 0;
        while (i < s.length()) {
            char letter = s.charAt(i++);
            int count = 0;
            while (i < s.length() && Character.isDigit(s.charAt(i))) count = count * 10 + (s.charAt(i++) - '0');
            out.append(String.valueOf(letter).repeat(Math.max(count, 1)));
        }
        return out.toString();
    }

    public static void main(String[] args) {
        System.out.println(expand("a3bc12"));
    }
}
```
```output
aaabcccccccccccc
```

Roman numerals are the same walk with one look ahead: if the next symbol is larger, subtract this one, otherwise add it. So `IX` is 10 - 1.

```practice
roman-to-integer add-binary is-subsequence rotate-string-check
```

## Finding a word in a text

The direct search tries every start and compares letter by letter. That is `O(n × m)` in the worst case and perfectly fine for short texts. Your language's `find` or `indexOf` does it for you.

For long texts, know two names and the idea behind each:

- **KMP** remembers how much of the pattern still matches after a miss, so it never moves backwards in the text: `O(n + m)`.
- **Rolling hash (Rabin-Karp)** turns each window of text into a number and updates that number in `O(1)` as the window moves. Letters are compared only when the numbers match.

A useful trick without either: `t` is a rotation of `s` exactly when both have the same length and `t` appears inside `s + s`.

## Substring, subsequence, subset

| Word | Keeps the order | Gaps allowed | How many for length n |
|---|---|---|---|
| Substring | Yes | No | about `n² / 2` |
| Subsequence | Yes | Yes | `2ⁿ` |
| Subset of letters | No | Yes | `2ⁿ` |

Read this word carefully in the question. "Longest common substring" and "longest common subsequence" are different problems.

## Common mistakes

- **Adding to a string in a loop** in Python or Java. It looks like `O(n)` and is `O(n²)`.
- **Comparing strings with `==` in Java.** It compares objects. Use `equals`.
- **Forgetting spaces and upper case.** Check whether `A` and `a` count as the same.
- **Mixing digits and numbers.** The character `'7'` is 55, not 7. Subtract `'0'`.
- **Reading a line after a number.** In C++ and Java the line break is still waiting; skip it before you read a whole line.

```quiz
Q: Why is `s = s + c` inside a loop slow in Python and Java?
- [ ] Adding characters needs sorting
- [x] Each step copies the whole string built so far
- [ ] Strings are stored on disk
Why: Strings cannot change, so every step makes a new one. The copies add up to O(n²).
Q: Why does "grow from the middle" try two starts for every position?
- [x] Palindromes can have an odd or an even length
- [ ] One start is for upper case
- [ ] To check the answer twice
Why: An odd palindrome has a letter in its middle, an even one has a gap between two letters.
Q: What is `'d' - 'a'` in C++ or Java?
- [x] 3
- [ ] An error
- [ ] 4
Why: Letters are numbers in order, so the difference is the position in the alphabet counted from 0.
Q: Which of these is a subsequence of `planet` but not a substring?
- [ ] `plan`
- [ ] `net`
- [x] `pet`
Why: p, e, t appear in that order with gaps. A substring may not have gaps.
```
