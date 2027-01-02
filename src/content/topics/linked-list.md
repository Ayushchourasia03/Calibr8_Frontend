## A chain of boxes

An array is a row of numbered lockers. A linked list is a treasure hunt: each box holds a value **and the address of the next box**. The last one points to nothing (`null`, or `None` in Python). You hold only the address of the first box, the **head**.

```steps
*4 -> 7 -> 2 -> 9 -> ~null | head=0 | To reach 2 you must start at the head...
~4 -> *7 -> 2 -> 9 -> ~null | head=0 cur=1 | ...follow the arrow...
~4 -> ~7 -> *2 -> 9 -> ~null | head=0 cur=2 | ...and follow it again. There is no way to jump straight to a position.
```

That changes what is cheap and what is expensive:

| Operation | Array | Linked list |
|---|---|---|
| Read item `i` | `O(1)` | `O(i)`: walk there |
| Insert or remove at the front | `O(n)` | `O(1)` |
| Insert or remove after a box you hold | `O(n)` | `O(1)` |
| Extra memory | None | One address per item |

In a **doubly linked list** each box also knows the one before it, so you can walk both ways. Real programs use that for things such as browser history and caches.

## The one rule: save before you cut

Every linked list question is about changing arrows in the right order. Change `next` too early and the rest of the list is lost, because nothing points to it any more.

To **remove** the box after `cur`: `cur.next = cur.next.next`. To **insert** a box after `cur`: first let the new one point to `cur.next`, and only then let `cur` point to the new one.

The head is a special case, because nothing comes before it. A **dummy node** removes that special case: put an extra box in front, work as usual, and return `dummy.next`.

```python
class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next

def build(values):
    dummy = tail = Node(0)
    for v in values:
        tail.next = Node(v)
        tail = tail.next
    return dummy.next

def show(head):
    out = []
    while head:
        out.append(str(head.val))
        head = head.next
    return " -> ".join(out)

def remove_all(head, value):
    dummy = cur = Node(0, head)
    while cur.next:
        if cur.next.val == value:
            cur.next = cur.next.next      # skip it, stay where you are
        else:
            cur = cur.next
    return dummy.next

print(show(remove_all(build([6, 1, 6, 6, 3]), 6)))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int val;
    Node* next;
    Node(int v, Node* n = nullptr) : val(v), next(n) {}
};

Node* build(const vector<int>& values) {
    Node dummy(0);
    Node* tail = &dummy;
    for (int v : values) tail = tail->next = new Node(v);
    return dummy.next;
}

void show(Node* head) {
    for (; head; head = head->next) cout << head->val << (head->next ? " -> " : "\n");
}

Node* removeAll(Node* head, int value) {
    Node dummy(0, head);
    Node* cur = &dummy;
    while (cur->next) {
        if (cur->next->val == value) cur->next = cur->next->next;  // skip it, stay where you are
        else cur = cur->next;
    }
    return dummy.next;
}

int main() {
    show(removeAll(build({6, 1, 6, 6, 3}), 6));
}
```
```java
public class Main {
    static class Node {
        int val;
        Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    static Node build(int... values) {
        Node dummy = new Node(0, null), tail = dummy;
        for (int v : values) tail = tail.next = new Node(v, null);
        return dummy.next;
    }

    static String show(Node head) {
        StringBuilder out = new StringBuilder();
        for (; head != null; head = head.next) out.append(head.val).append(head.next != null ? " -> " : "");
        return out.toString();
    }

    static Node removeAll(Node head, int value) {
        Node dummy = new Node(0, head), cur = dummy;
        while (cur.next != null) {
            if (cur.next.val == value) cur.next = cur.next.next;  // skip it, stay where you are
            else cur = cur.next;
        }
        return dummy.next;
    }

    public static void main(String[] args) {
        System.out.println(show(removeAll(build(6, 1, 6, 6, 3), 6)));
    }
}
```
```output
1 -> 3
```

```practice
remove-linked-list-elements remove-duplicates-from-sorted-list merge-two-sorted-lists
```

## Reversing a list

This is the most asked linked list question of all, and it is part of many harder ones. Turn each arrow around, one at a time. You need three names: `prev` (already reversed), `cur` (being turned) and `next` (saved, so the rest is not lost).

```steps
*1 -> 2 -> 3 -> ~null | cur=0 | prev is nothing yet. Save 2 as next, then let 1 point to nothing.
+1 *2 -> 3 -> ~null | prev=0 cur=1 | Move on. Save 3, then let 2 point back to 1.
+1 <- +2 *3 -> ~null | prev=1 cur=2 | Save nothing (the end), then let 3 point back to 2.
+1 <- +2 <- +3 | prev=2 | cur is nothing, so we are done. prev is the new head: 3, 2, 1.
```

```python
class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next

def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next       # save
        cur.next = prev      # turn the arrow
        prev = cur           # step
        cur = nxt
    return prev

head = reverse(Node(1, Node(2, Node(3))))
while head:
    print(head.val, end=" " if head.next else "\n")
    head = head.next
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node { int val; Node* next; };

Node* reverseList(Node* head) {
    Node *prev = nullptr, *cur = head;
    while (cur) {
        Node* nxt = cur->next;  // save
        cur->next = prev;       // turn the arrow
        prev = cur;             // step
        cur = nxt;
    }
    return prev;
}

int main() {
    Node c{3, nullptr}, b{2, &c}, a{1, &b};
    for (Node* n = reverseList(&a); n; n = n->next) cout << n->val << (n->next ? " " : "\n");
}
```
```java
public class Main {
    static class Node {
        int val;
        Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    static Node reverse(Node head) {
        Node prev = null, cur = head;
        while (cur != null) {
            Node nxt = cur.next;  // save
            cur.next = prev;      // turn the arrow
            prev = cur;           // step
            cur = nxt;
        }
        return prev;
    }

    public static void main(String[] args) {
        Node n = reverse(new Node(1, new Node(2, new Node(3, null))));
        for (; n != null; n = n.next) System.out.print(n.val + (n.next != null ? " " : "\n"));
    }
}
```
```output
3 2 1
```

Practise this until you can write it without thinking. Then "reverse in groups of k", "swap pairs" and "is the list a palindrome" become small additions.

```practice
reverse-linked-list swap-nodes-in-pairs reverse-nodes-in-k-group rotate-linked-list-right
```

## Fast and slow pointers

You do not know the length of a list. Two walkers at different speeds answer questions about it in one pass.

- **The middle:** `fast` takes two steps while `slow` takes one. When `fast` reaches the end, `slow` is in the middle.
- **The k-th from the end:** send one walker `k` steps ahead, then move both. When the first one falls off the end, the second is in place.
- **A cycle:** if the list runs in a circle, the fast walker laps the slow one and they meet. If not, the fast one reaches the end.

```python
class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next

def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False

nodes = [Node(v) for v in (5, 8, 2, 9, 4)]
for a, b in zip(nodes, nodes[1:]):
    a.next = b
print(middle(nodes[0]).val, has_cycle(nodes[0]))
nodes[-1].next = nodes[1]                     # 4 now points back to 8
print(has_cycle(nodes[0]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node { int val; Node* next = nullptr; };

Node* middle(Node* head) {
    Node *slow = head, *fast = head;
    while (fast && fast->next) { slow = slow->next; fast = fast->next->next; }
    return slow;
}

bool hasCycle(Node* head) {
    Node *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}

int main() {
    vector<Node> n(5);
    int values[] = {5, 8, 2, 9, 4};
    for (int i = 0; i < 5; i++) { n[i].val = values[i]; if (i < 4) n[i].next = &n[i + 1]; }
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << middle(&n[0])->val << " " << say(hasCycle(&n[0])) << "\n";
    n[4].next = &n[1];  // 4 now points back to 8
    cout << say(hasCycle(&n[0])) << "\n";
}
```
```java
public class Main {
    static class Node {
        int val;
        Node next;
        Node(int val) { this.val = val; }
    }

    static Node middle(Node head) {
        Node slow = head, fast = head;
        while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
        return slow;
    }

    static boolean hasCycle(Node head) {
        Node slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        int[] values = {5, 8, 2, 9, 4};
        Node[] n = new Node[5];
        for (int i = 4; i >= 0; i--) { n[i] = new Node(values[i]); if (i < 4) n[i].next = n[i + 1]; }
        System.out.println(middle(n[0]).val + " " + say(hasCycle(n[0])));
        n[4].next = n[1];  // 4 now points back to 8
        System.out.println(say(hasCycle(n[0])));
    }
}
```
```output
2 False
True
```

```practice
middle-of-the-linked-list kth-node-from-end-of-linked-list remove-nth-node-from-end-of-list palindrome-linked-list
```

## Putting the pieces together

Harder questions are almost always two or three of these tools in a row:

| Question | Pieces |
|---|---|
| Is it a palindrome? | Find the middle, reverse the second half, compare |
| Reorder first, last, second, second-last… | Find the middle, reverse, merge |
| Sort a linked list | Find the middle, sort both halves, merge |
| Add two numbers | Walk both with a carry, build with a dummy node |

Draw the boxes on paper before you write code. Three boxes and an empty list are enough to find nearly every bug.

## Common mistakes

- **Losing the rest of the list.** Save `next` before you change it.
- **Reading through nothing.** `fast.next.next` needs both `fast` and `fast.next` to exist. Check in that order.
- **Forgetting the head can change.** Use a dummy node and return `dummy.next`.
- **Leaving an old arrow.** After splitting or reordering, the last box must point to nothing, or you create a cycle.
- **Skipping the small cases.** Empty list, one box, two boxes.

```practice
add-two-numbers odd-even-linked-list convert-binary-number-in-linked-list-to-integer
```

```quiz
Q: Why do you save `cur.next` before turning the arrow?
- [x] Because after the change nothing else points to the rest of the list
- [ ] To count the boxes
- [ ] To make it faster
Why: The only way to the next box is the arrow you are about to overwrite.
Q: What does a dummy node give you?
- [ ] A faster search
- [x] The head is no longer a special case
- [ ] Less memory
Why: With a box in front of the head, every real box has one before it.
Q: `fast` moves two steps and `slow` one. Where is `slow` when `fast` reaches the end?
- [ ] At the end
- [x] In the middle
- [ ] One box before the end
Why: Slow has covered half the distance that fast covered.
Q: What does it cost to read the item at position 500 of a linked list?
- [ ] One step
- [ ] `log n` steps
- [x] About 500 steps
Why: There are no positions to calculate; you follow the arrows from the head.
```
