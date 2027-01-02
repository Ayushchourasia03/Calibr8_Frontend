## What a tree is

A tree stores things in levels, like folders on your computer or the branches of a family. One **node** at the top is the **root**. Every other node has exactly one parent. A node without children is a **leaf**.

In a **binary tree** each node has at most two children, called left and right.

```text
            8              root, level 0
          /   \
         3     10          level 1
        / \      \
       1   6      14       level 2
```

| Word | Meaning | In the picture |
|---|---|---|
| Depth of a node | Steps down from the root | Depth of 6 is 2 |
| Height of the tree | Levels from the root to the deepest leaf | 3 levels |
| Subtree | A node with everything below it | 3, 1 and 6 |
| Balanced | Left and right heights differ by at most 1 everywhere | Yes |

The height decides the cost of most operations. A balanced tree with `n` nodes has about `log n` levels. A tree in which every node has only one child is just a linked list with `n` levels.

## Four ways to walk

To visit every node, you decide **when to handle the node itself** compared with its children:

| Order | Visit | Result for the tree above | Good for |
|---|---|---|---|
| Preorder | Node, left, right | 8 3 1 6 10 14 | Copying a tree |
| Inorder | Left, node, right | 1 3 6 8 10 14 | Sorted order in a search tree |
| Postorder | Left, right, node | 1 6 3 14 10 8 | When you need the children's answers first |
| Level order | Row by row | 8 3 10 1 6 14 | Anything about levels |

The same tree, level by level. The queue holds the nodes that were found but not handled yet:

```steps
queue: *8 / visited: _ | | Start with the root in the queue.
queue: *3 10 / visited: +8 | | Take 8 from the front. Put its children 3 and 10 at the back. The first level is done.
queue: *10 1 6 / visited: +8 +3 | | Take 3. Its children 1 and 6 wait behind 10, because 10 was found first.
queue: *1 6 14 / visited: +8 +3 +10 | | Take 10. It has one child, 14. The second level is done, and the queue holds exactly the third.
queue: _ / visited: +8 +3 +10 +1 +6 +14 | | 1, 6 and 14 have no children. The queue is empty, so every node was visited.
```

The first three are the same recursion with one line moved. Level order needs a **queue**: take a node from the front, add its children at the back.

```python
from collections import deque

class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def inorder(node, out):
    if node:
        inorder(node.left, out)
        out.append(node.val)          # move this line up or down for the other orders
        inorder(node.right, out)
    return out

def levels(root):
    out, queue = [], deque([root])
    while queue:
        row = []
        for _ in range(len(queue)):   # exactly the nodes of this level
            node = queue.popleft()
            row.append(node.val)
            if node.left: queue.append(node.left)
            if node.right: queue.append(node.right)
        out.append(row)
    return out

root = Node(8, Node(3, Node(1), Node(6)), Node(10, None, Node(14)))
print(*inorder(root, []))
print(" | ".join(" ".join(map(str, row)) for row in levels(root)))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int val;
    Node *left, *right;
    Node(int v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

void inorder(Node* node, vector<int>& out) {
    if (!node) return;
    inorder(node->left, out);
    out.push_back(node->val);  // move this line up or down for the other orders
    inorder(node->right, out);
}

vector<vector<int>> levels(Node* root) {
    vector<vector<int>> out;
    queue<Node*> q;
    q.push(root);
    while (!q.empty()) {
        vector<int> row;
        for (int left = q.size(); left > 0; left--) {  // exactly the nodes of this level
            Node* node = q.front();
            q.pop();
            row.push_back(node->val);
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        out.push_back(row);
    }
    return out;
}

int main() {
    Node* root = new Node(8, new Node(3, new Node(1), new Node(6)), new Node(10, nullptr, new Node(14)));
    vector<int> order;
    inorder(root, order);
    for (size_t i = 0; i < order.size(); i++) cout << (i ? " " : "") << order[i];
    cout << "\n";
    auto rows = levels(root);
    for (size_t r = 0; r < rows.size(); r++) {
        if (r) cout << " | ";
        for (size_t i = 0; i < rows[r].size(); i++) cout << (i ? " " : "") << rows[r][i];
    }
    cout << "\n";
}
```
```java
import java.util.*;
import java.util.stream.*;

public class Main {
    record Node(int val, Node left, Node right) {
        Node(int val) { this(val, null, null); }
    }

    static List<Integer> inorder(Node node, List<Integer> out) {
        if (node != null) {
            inorder(node.left(), out);
            out.add(node.val());  // move this line up or down for the other orders
            inorder(node.right(), out);
        }
        return out;
    }

    static List<List<Integer>> levels(Node root) {
        List<List<Integer>> out = new ArrayList<>();
        Deque<Node> queue = new ArrayDeque<>(List.of(root));
        while (!queue.isEmpty()) {
            List<Integer> row = new ArrayList<>();
            for (int left = queue.size(); left > 0; left--) {  // exactly the nodes of this level
                Node node = queue.poll();
                row.add(node.val());
                if (node.left() != null) queue.add(node.left());
                if (node.right() != null) queue.add(node.right());
            }
            out.add(row);
        }
        return out;
    }

    static String join(List<Integer> list) {
        return list.stream().map(String::valueOf).collect(Collectors.joining(" "));
    }

    public static void main(String[] args) {
        Node root = new Node(8, new Node(3, new Node(1), new Node(6)), new Node(10, null, new Node(14)));
        System.out.println(join(inorder(root, new ArrayList<>())));
        System.out.println(levels(root).stream().map(Main::join).collect(Collectors.joining(" | ")));
    }
}
```
```output
1 3 6 8 10 14
8 | 3 10 | 1 6 14
```

```practice
binary-tree-inorder-traversal binary-tree-preorder-traversal binary-tree-postorder-traversal binary-tree-level-order-flat binary-tree-right-side-view
```

## Ask both children, then combine

Most tree questions have the same solution shape. Trust the recursion: **assume both children give you their answer, and decide what this node does with them.**

- **Height:** 1 + the larger of the two heights. An empty tree has height 0.
- **Same on both sides?** Compare the two subtrees as mirror images.
- **Path sum:** subtract this node's value and ask whether a child can make the rest.

Sometimes a node must **return** one thing and **record** another. The diameter is the longest path between any two nodes. Through a given node, that path is the left height plus the right height. But to its parent, the node can only offer one side:

```python
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def diameter(root):
    best = 0

    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)        # record: the path that turns here
        return 1 + max(l, r)           # return: the longer single side

    h = height(root)
    return h, best

#         1
#        / \
#       2   3
#      / \
#     4   5
#        /
#       6
root = Node(1, Node(2, Node(4), Node(5, Node(6))), Node(3))
print(*diameter(root))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int val;
    Node *left, *right;
    Node(int v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

int height(Node* node, int& best) {
    if (!node) return 0;
    int l = height(node->left, best), r = height(node->right, best);
    best = max(best, l + r);  // record: the path that turns here
    return 1 + max(l, r);     // return: the longer single side
}

int main() {
    //         1
    //        / |
    //       2   3
    //      / |
    //     4   5
    //        /
    //       6
    Node* root = new Node(1, new Node(2, new Node(4), new Node(5, new Node(6))), new Node(3));
    int best = 0;
    int h = height(root, best);
    cout << h << " " << best << "\n";
}
```
```java
public class Main {
    record Node(int val, Node left, Node right) {
        Node(int val) { this(val, null, null); }
    }

    static int best = 0;

    static int height(Node node) {
        if (node == null) return 0;
        int l = height(node.left()), r = height(node.right());
        best = Math.max(best, l + r);  // record: the path that turns here
        return 1 + Math.max(l, r);     // return: the longer single side
    }

    public static void main(String[] args) {
        //         1
        //        / |
        //       2   3
        //      / |
        //     4   5
        //        /
        //       6
        Node root = new Node(1, new Node(2, new Node(4), new Node(5, new Node(6), null)), new Node(3));
        int h = height(root);
        System.out.println(h + " " + best);
    }
}
```
```output
4 4
```

"Maximum path sum" is the same program with values in place of heights, plus one extra thought: a side with a negative sum is worth 0, because you can leave it out.

```practice
maximum-depth-of-binary-tree symmetric-binary-tree path-sum-binary-tree diameter-of-binary-tree binary-tree-maximum-path-sum
```

## Binary search trees

A **binary search tree** (BST) has one rule: everything in the left subtree is smaller than the node, everything in the right subtree is larger. Searching is then like binary search: compare, and go down one side.

| | Balanced BST | Chain-like BST |
|---|---|---|
| Search, insert, remove | `O(log n)` | `O(n)` |

Inserting sorted numbers one after another produces the chain. Real libraries rebalance the tree by themselves (red-black trees are behind `map` in C++ and `TreeMap` in Java).

Two facts solve most BST questions:

- **Inorder gives sorted order.** The k-th smallest is the k-th node of an inorder walk.
- **Every node has a range.** To check a BST, comparing a node only with its children is not enough. Pass the allowed range down:

```python
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def is_bst(node, low=float("-inf"), high=float("inf")):
    if not node:
        return True
    if not low < node.val < high:
        return False
    return is_bst(node.left, low, node.val) and is_bst(node.right, node.val, high)

good = Node(8, Node(3, Node(1), Node(6)), Node(10))
bad = Node(8, Node(3, Node(1), Node(9)), Node(10))    # 9 is right of 3, but also left of 8
print(is_bst(good), is_bst(bad))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int val;
    Node *left, *right;
    Node(int v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

bool isBst(Node* node, long long low = LLONG_MIN, long long high = LLONG_MAX) {
    if (!node) return true;
    if (node->val <= low || node->val >= high) return false;
    return isBst(node->left, low, node->val) && isBst(node->right, node->val, high);
}

int main() {
    Node* good = new Node(8, new Node(3, new Node(1), new Node(6)), new Node(10));
    Node* bad = new Node(8, new Node(3, new Node(1), new Node(9)), new Node(10));  // 9 is right of 3, but also left of 8
    auto say = [](bool b) { return b ? "True" : "False"; };
    cout << say(isBst(good)) << " " << say(isBst(bad)) << "\n";
}
```
```java
public class Main {
    record Node(int val, Node left, Node right) {
        Node(int val) { this(val, null, null); }
    }

    static boolean isBst(Node node, long low, long high) {
        if (node == null) return true;
        if (node.val() <= low || node.val() >= high) return false;
        return isBst(node.left(), low, node.val()) && isBst(node.right(), node.val(), high);
    }

    static String say(boolean b) { return b ? "True" : "False"; }

    public static void main(String[] args) {
        Node good = new Node(8, new Node(3, new Node(1), new Node(6)), new Node(10));
        Node bad = new Node(8, new Node(3, new Node(1), new Node(9)), new Node(10));  // 9 is right of 3, but also left of 8
        System.out.println(say(isBst(good, Long.MIN_VALUE, Long.MAX_VALUE)) + " " + say(isBst(bad, Long.MIN_VALUE, Long.MAX_VALUE)));
    }
}
```
```output
True False
```

```practice
validate-binary-search-tree kth-smallest-element-in-a-bst maximum-sum-bst-in-binary-tree
```

## How a tree arrives as input

On a judge, a tree comes as text. The usual form is level order with a marker for missing children. The tree at the top of this page is `8 3 10 1 6 null 14`. Read the root, then use a queue: take the next waiting node and give it the next two values.

Always read the format in the question. Some leave out trailing markers, and some use `-1` in place of `null`.

## Common mistakes

- **Forgetting the empty tree.** The base case is "the node does not exist", not "the node is a leaf".
- **Checking a BST only against the children.** Use a range.
- **Confusing depth and height**, or counting edges when the question counts nodes. Work through the sample by hand.
- **Minimum depth.** A node with one child is not a leaf. The path has to go down to a real leaf.
- **Recursion that is too deep.** A chain with 100,000 nodes can overflow the stack.

```practice
minimum-depth-of-binary-tree sum-of-left-leaves
```

```quiz
Q: Which walk of a binary search tree visits the values in sorted order?
- [x] Inorder
- [ ] Preorder
- [ ] Level order
Why: Inorder visits everything smaller first, then the node, then everything larger.
Q: Why does level order need a queue?
- [ ] Because a tree has no cycles
- [x] Nodes must be handled in the order they were found, row by row
- [ ] To sort each row
Why: First in, first out keeps the rows in order.
Q: In the diameter program, why does a node return only one side to its parent?
- [ ] To save time
- [ ] The other side is always shorter by one
- [x] A path to the parent cannot go down both sides
Why: A path may turn once. If it turns here, it cannot continue upwards, so that value is only recorded.
Q: What does searching cost in a BST built by inserting 1, 2, 3, …, n in order?
- [ ] `O(1)`
- [ ] `O(log n)`
- [x] `O(n)`
Why: Each number goes to the right of the last one, so the tree is a chain with n levels.
```
