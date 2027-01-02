## Two ways to wait

A **stack** is a pile of plates: you add on top and take from the top. The last one in is the first one out (LIFO). A **queue** is a line at a counter: you join at the back and leave from the front. The first one in is the first one out (FIFO).

| | Add | Remove | Look | Used for |
|---|---|---|---|---|
| Stack | push on top | pop from the top | top | Undo, brackets, function calls, depth-first search |
| Queue | push at the back | pop from the front | front | Waiting lines, breadth-first search |

All of these cost `O(1)`. In code:

| | Python | C++ | Java |
|---|---|---|---|
| Stack | `list` with `append`, `pop` | `stack` or `vector` | `ArrayDeque` with `push`, `pop` |
| Queue | `collections.deque` with `append`, `popleft` | `queue` | `ArrayDeque` with `add`, `poll` |

Never use `list.pop(0)` as a queue in Python. It moves every other item, so it costs `O(n)`.

## Matching: the last one opened closes first

Is `{[()]}` balanced? Each closing bracket must match the **most recent** one still open. "Most recent" is the word that says stack.

```steps
text: *{ [ ( ) ] } / stack: { | i=0 | Opening bracket: push it.
text: ~{ *[ ( ) ] } / stack: { [ | i=1 | Opening: push.
text: ~{ ~[ *( ) ] } / stack: { [ ( | i=2 | Opening: push.
text: ~{ ~[ ~( *) ] } / stack: { [ | i=3 | Closing. The top is ( and it matches, so pop it.
text: ~{ ~[ ~( ~) *] } / stack: { | i=4 | Closing. The top is [ and it matches, so pop it.
text: ~{ ~[ ~( ~) ~] +} / stack: _ | i=5 | The top { matches. The stack is empty at the end, so the text is balanced.
```

```python
def balanced(s):
    pair = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in pair:
            if not stack or stack.pop() != pair[c]:
                return False
        else:
            stack.append(c)
    return not stack              # nothing may be left open

print(balanced("{[()]}"), balanced("(]"), balanced("(("))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

bool balanced(const string& s) {
    unordered_map<char, char> pair = {{')', '('}, {']', '['}, {'}', '{'}};
    vector<char> stack;
    for (char c : s) {
        if (pair.count(c)) {
            if (stack.empty() || stack.back() != pair[c]) return false;
            stack.pop_back();
        } else {
            stack.push_back(c);
        }
    }
    return stack.empty();  // nothing may be left open
}

int main() {
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << say(balanced("{[()]}")) << " " << say(balanced("(]")) << " " << say(balanced("((")) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static boolean balanced(String s) {
        Map<Character, Character> pair = Map.of(')', '(', ']', '[', '}', '{');
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (pair.containsKey(c)) {
                if (stack.isEmpty() || stack.pop() != pair.get(c).charValue()) return false;
            } else {
                stack.push(c);
            }
        }
        return stack.isEmpty();  // nothing may be left open
    }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        System.out.println(say(balanced("{[()]}")) + " " + say(balanced("(]")) + " " + say(balanced("((")));
    }
}
```
```output
True False False
```

Two checks are easy to forget: a closing bracket when the stack is empty, and brackets still open at the end.

The same thinking solves questions where neighbours cancel: removing adjacent duplicates, backspace, and colliding values.

```practice
valid-parentheses remove-all-adjacent-duplicates-in-string backspace-string-compare minimum-add-to-make-parentheses-valid
```

## The monotonic stack: next larger item

For every item, find the **next one to its right that is larger**. Checking each item against the rest costs `O(n²)`.

Think of people waiting for someone taller. They wait on a stack. When a tall person arrives, everyone shorter has found their answer and leaves. Those who stay are always in falling order, which is why this is called a **monotonic** stack.

```steps
days: *5 3 2 4 6 / waiting: 5 | i=0 | 5 waits for something larger.
days: ~5 *3 2 4 6 / waiting: 5 3 | i=1 | 3 is smaller than 5, so it waits too.
days: ~5 ~3 *2 4 6 / waiting: 5 3 2 | i=2 | 2 joins the line.
days: ~5 ~3 ~2 *4 6 / waiting: 5 4 | i=3 | 4 is larger than 2 and 3. Both have their answer and leave. 4 waits.
days: ~5 ~3 ~2 ~4 *6 / waiting: 6 | i=4 | 6 answers 4 and 5. Nothing larger follows 6, so its answer is "none".
```

```python
def next_larger(a):
    answer = [-1] * len(a)
    waiting = []                       # indexes, their values fall
    for i, x in enumerate(a):
        while waiting and a[waiting[-1]] < x:
            answer[waiting.pop()] = x
        waiting.append(i)
    return answer

print(*next_larger([5, 3, 2, 4, 6]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> nextLarger(const vector<int>& a) {
    vector<int> answer(a.size(), -1), waiting;  // waiting: indexes, their values fall
    for (int i = 0; i < (int)a.size(); i++) {
        while (!waiting.empty() && a[waiting.back()] < a[i]) {
            answer[waiting.back()] = a[i];
            waiting.pop_back();
        }
        waiting.push_back(i);
    }
    return answer;
}

int main() {
    auto r = nextLarger({5, 3, 2, 4, 6});
    for (size_t i = 0; i < r.size(); i++) cout << (i ? " " : "") << r[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int[] nextLarger(int[] a) {
        int[] answer = new int[a.length];
        Arrays.fill(answer, -1);
        Deque<Integer> waiting = new ArrayDeque<>();  // indexes, their values fall
        for (int i = 0; i < a.length; i++) {
            while (!waiting.isEmpty() && a[waiting.peek()] < a[i]) answer[waiting.pop()] = a[i];
            waiting.push(i);
        }
        return answer;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (int x : nextLarger(new int[]{5, 3, 2, 4, 6})) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
6 4 4 6 -1
```

Each item is pushed once and popped at most once, so the cost is `O(n)`, even with the inner `while`.

Store **indexes**, not values. Then you can answer "how many days until a warmer day" by subtracting positions. Turn the comparison around and you get the next smaller item, which is the key to the largest rectangle in a histogram.

```practice
daily-temperatures next-greater-element-ii-circular online-stock-span-array largest-rectangle-in-histogram
```

## Queues and the largest value in a window

A queue usually appears as part of breadth-first search, which the graph lesson covers. Its other big use is the **monotonic queue**: the largest value in every window of size `k`.

Keep the candidates in a double-ended queue, in falling order:

- A new item removes every smaller one at the back. They are both older and smaller, so they can never win again.
- The front leaves when it falls out of the window.
- The front is always the largest.

```python
from collections import deque

def window_max(a, k):
    best, out = deque(), []            # indexes, their values fall
    for i, x in enumerate(a):
        while best and a[best[-1]] <= x:
            best.pop()
        best.append(i)
        if best[0] <= i - k:           # fell out of the window
            best.popleft()
        if i >= k - 1:
            out.append(a[best[0]])
    return out

print(*window_max([1, 3, -1, -3, 5, 3, 6, 7], 3))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> windowMax(const vector<int>& a, int k) {
    deque<int> best;  // indexes, their values fall
    vector<int> out;
    for (int i = 0; i < (int)a.size(); i++) {
        while (!best.empty() && a[best.back()] <= a[i]) best.pop_back();
        best.push_back(i);
        if (best.front() <= i - k) best.pop_front();  // fell out of the window
        if (i >= k - 1) out.push_back(a[best.front()]);
    }
    return out;
}

int main() {
    auto r = windowMax({1, 3, -1, -3, 5, 3, 6, 7}, 3);
    for (size_t i = 0; i < r.size(); i++) cout << (i ? " " : "") << r[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int[] windowMax(int[] a, int k) {
        Deque<Integer> best = new ArrayDeque<>();  // indexes, their values fall
        int[] out = new int[a.length - k + 1];
        for (int i = 0; i < a.length; i++) {
            while (!best.isEmpty() && a[best.peekLast()] <= a[i]) best.pollLast();
            best.addLast(i);
            if (best.peekFirst() <= i - k) best.pollFirst();  // fell out of the window
            if (i >= k - 1) out[i - k + 1] = a[best.peekFirst()];
        }
        return out;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (int x : windowMax(new int[]{1, 3, -1, -3, 5, 3, 6, 7}, 3)) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
3 3 5 5 6 7
```

```practice
sliding-window-maximum shortest-subarray-with-sum-at-least-k
```

## Two classics interviewers ask aloud

**Queue from two stacks.** Push onto stack A. To take from the front, pop from stack B. If B is empty, first pour all of A into B, which reverses the order. Each item is moved at most once, so the average cost is `O(1)`.

**A stack that knows its minimum.** Store pairs: the value, and the smallest value from the bottom up to here. When you pop, the older minimum is waiting underneath.

## How to recognise the pattern

| The question says | Try |
|---|---|
| Brackets, nesting, undo, "most recent" | Stack |
| Next or previous larger or smaller | Monotonic stack |
| Largest or smallest in every window | Monotonic queue |
| Process in order of arrival, level by level | Queue |
| Evaluate an expression | Stack of numbers, and one for operators |

## Common mistakes

- **Popping from an empty stack.** Check first. This is the most common crash in this topic.
- **Storing values when you need positions.** Indexes give you both.
- **`<` or `<=`?** With equal items the choice matters. Test your code with `2 2 2`.
- **Forgetting what is still waiting** when the loop ends. Those items have no answer, or need one more round.

```practice
validate-stack-sequences remove-k-digits-string longest-valid-parentheses maximal-rectangle-binary-matrix
```

```quiz
Q: Which word in a question points most clearly to a stack?
- [ ] Shortest
- [ ] Sorted
- [x] Most recent
Why: The top of a stack is always the most recent item that is still open.
Q: Why is the monotonic stack `O(n)` although it has an inner loop?
- [x] Each item is pushed once and popped at most once
- [ ] The inner loop runs once per item
- [ ] The array is sorted first
Why: Across the whole run there are at most n pops in total.
Q: After reading all brackets, the stack still holds one. What does that mean?
- [ ] The text is balanced
- [x] A bracket was opened and never closed
- [ ] The text is too long
Why: Everything that was closed has been popped, so what is left was never closed.
Q: Why is `list.pop(0)` a bad queue in Python?
- [ ] It removes the wrong item
- [ ] It sorts the list
- [x] Every other item has to move, which costs `O(n)`
Why: A list is an array, so removing the first item shifts all the others. Use collections.deque.
```
