## Things and their connections

Cities joined by roads, people who follow each other, courses that need other courses first: these are all graphs. A graph has **nodes** (the things) and **edges** (the connections).

| Word | Meaning |
|---|---|
| Directed | Edges have a direction: A follows B does not mean B follows A |
| Weighted | Edges have a cost, such as a distance |
| Degree | How many edges touch a node |
| Cycle | A path that comes back to its start |
| Connected component | A group of nodes that can all reach each other |

A tree is a special graph: connected, with no cycles.

## Storing a graph

The input is usually a list of edges. Turn it into an **adjacency list**: for every node, the list of its neighbours.

```text
edges: 0-1  0-2  1-3  2-3  4-5

0: 1, 2
1: 0, 3          V = 6 nodes, E = 5 edges
2: 0, 3          two components: {0,1,2,3} and {4,5}
3: 1, 2
4: 5
5: 4
```

| | Adjacency list | Matrix |
|---|---|---|
| Memory | `O(V + E)` | `O(V²)` |
| "Are A and B connected?" | Look through the list of A | `O(1)` |
| Visit all neighbours | Fast | Slow if there are few |

Use the list unless the graph is small and dense. For an undirected graph, add **both** directions.

A **grid** is a graph too: every cell is a node, and its neighbours are the cells above, below, left and right. You do not need to build a list for it.

## Depth-first search

DFS goes as far as it can along one path, then steps back and tries the next. Mark each node as **visited** the moment you reach it. Without that mark, a cycle keeps you walking forever.

Counting islands in a grid is the standard example: every time you find land that was not visited, you have a new island. Then DFS marks all of it.

```python
def count_islands(grid):
    rows, cols = len(grid), len(grid[0])
    seen = [[False] * cols for _ in range(rows)]

    def visit(r, c):
        if not (0 <= r < rows and 0 <= c < cols):
            return
        if seen[r][c] or grid[r][c] == "0":
            return
        seen[r][c] = True
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            visit(r + dr, c + dc)

    islands = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1" and not seen[r][c]:
                islands += 1
                visit(r, c)
    return islands

print(count_islands(["11000", "11000", "00100", "00011"]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void visit(vector<string>& g, int r, int c) {
    if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] != '1') return;
    g[r][c] = 'x';  // visited: marked in the grid itself
    visit(g, r + 1, c);
    visit(g, r - 1, c);
    visit(g, r, c + 1);
    visit(g, r, c - 1);
}

int countIslands(vector<string> g) {
    int islands = 0;
    for (int r = 0; r < (int)g.size(); r++)
        for (int c = 0; c < (int)g[0].size(); c++)
            if (g[r][c] == '1') {
                islands++;
                visit(g, r, c);
            }
    return islands;
}

int main() {
    cout << countIslands({"11000", "11000", "00100", "00011"}) << "\n";
}
```
```java
public class Main {
    static void visit(char[][] g, int r, int c) {
        if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
        g[r][c] = 'x';  // visited: marked in the grid itself
        visit(g, r + 1, c);
        visit(g, r - 1, c);
        visit(g, r, c + 1);
        visit(g, r, c - 1);
    }

    static int countIslands(String... rows) {
        char[][] g = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) g[i] = rows[i].toCharArray();
        int islands = 0;
        for (int r = 0; r < g.length; r++)
            for (int c = 0; c < g[0].length; c++)
                if (g[r][c] == '1') {
                    islands++;
                    visit(g, r, c);
                }
        return islands;
    }

    public static void main(String[] args) {
        System.out.println(countIslands("11000", "11000", "00100", "00011"));
    }
}
```
```output
3
```

Every node is visited once and every edge looked at a fixed number of times, so DFS costs `O(V + E)`. For a grid that is `O(rows × cols)`.

```practice
find-if-path-exists-in-graph number-of-connected-components-in-graph number-of-islands-grid count-reachable-nodes-from-zero
```

## Breadth-first search: shortest path in steps

BFS spreads like a ripple in water: first all neighbours, then their neighbours, and so on. It uses a **queue**. Because it visits nodes in order of distance, the first time it reaches a node is along a **shortest path**, as long as every edge counts the same.

```steps
queue: *0 / distance: 0 . . . . | | Start at node 0 with distance 0. (Edges: 0-1, 0-2, 1-3, 2-3, 3-4.)
queue: *1 2 / distance: +0 1 1 . . | | Take 0. Its neighbours 1 and 2 are one step away.
queue: *2 3 / distance: +0 +1 1 2 . | | Take 1. Node 3 is new: distance 2. Node 0 is already known.
queue: *3 / distance: +0 +1 +1 2 . | | Take 2. Its neighbours 0 and 3 are both known. Nothing to add.
queue: *4 / distance: +0 +1 +1 +2 3 | | Take 3. Node 4 is new: distance 3.
queue: _ / distance: +0 +1 +1 +2 +3 | | Take 4. The queue is empty, so every distance is final.
```

```python
from collections import deque

def distances(n, edges, start):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    dist = [-1] * n
    dist[start] = 0
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for other in graph[node]:
            if dist[other] == -1:             # not reached yet
                dist[other] = dist[node] + 1
                queue.append(other)
    return dist

print(*distances(6, [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)], 0))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> distances(int n, const vector<pair<int, int>>& edges, int start) {
    vector<vector<int>> graph(n);
    for (auto [a, b] : edges) {
        graph[a].push_back(b);
        graph[b].push_back(a);
    }
    vector<int> dist(n, -1);
    dist[start] = 0;
    queue<int> q;
    q.push(start);
    while (!q.empty()) {
        int node = q.front();
        q.pop();
        for (int other : graph[node])
            if (dist[other] == -1) {  // not reached yet
                dist[other] = dist[node] + 1;
                q.push(other);
            }
    }
    return dist;
}

int main() {
    auto d = distances(6, {{0, 1}, {0, 2}, {1, 3}, {2, 3}, {3, 4}}, 0);
    for (size_t i = 0; i < d.size(); i++) cout << (i ? " " : "") << d[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int[] distances(int n, int[][] edges, int start) {
        List<List<Integer>> graph = new ArrayList<>();
        for (int i = 0; i < n; i++) graph.add(new ArrayList<>());
        for (int[] e : edges) {
            graph.get(e[0]).add(e[1]);
            graph.get(e[1]).add(e[0]);
        }
        int[] dist = new int[n];
        Arrays.fill(dist, -1);
        dist[start] = 0;
        Deque<Integer> queue = new ArrayDeque<>(List.of(start));
        while (!queue.isEmpty()) {
            int node = queue.poll();
            for (int other : graph.get(node))
                if (dist[other] == -1) {  // not reached yet
                    dist[other] = dist[node] + 1;
                    queue.add(other);
                }
        }
        return dist;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (int d : distances(6, new int[][]{{0, 1}, {0, 2}, {1, 3}, {2, 3}, {3, 4}}, 0)) out.add(String.valueOf(d));
        System.out.println(out);
    }
}
```
```output
0 1 1 2 3 -1
```

Two useful variations. **Many starts at once:** put all of them into the queue at distance 0. That answers "how long until the fire has reached every cell". **Two colours:** give neighbours opposite colours while you walk. If two neighbours ever get the same one, the graph is not bipartite.

```practice
minimum-time-to-spread-across-a-grid is-graph-bipartite
```

## Topological order: what must come first

Courses have prerequisites. In which order can you take them? Count for each course how many it still **waits for** (its in-degree). Courses that wait for nothing can be taken now. Taking one frees the courses behind it.

If the queue runs empty before all courses are taken, the rest wait for each other in a **cycle**, and no order exists.

```python
from collections import deque

def course_order(n, needs):              # (a, b): b must come before a
    after = [[] for _ in range(n)]
    waits = [0] * n
    for a, b in needs:
        after[b].append(a)
        waits[a] += 1
    ready = deque(i for i in range(n) if waits[i] == 0)
    order = []
    while ready:
        course = ready.popleft()
        order.append(course)
        for a in after[course]:
            waits[a] -= 1
            if waits[a] == 0:
                ready.append(a)
    return order if len(order) == n else []     # empty: there is a cycle

print(course_order(4, [(1, 0), (2, 0), (3, 1), (3, 2)]), course_order(2, [(0, 1), (1, 0)]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<int> courseOrder(int n, const vector<pair<int, int>>& needs) {  // {a, b}: b must come before a
    vector<vector<int>> after(n);
    vector<int> waits(n, 0), order;
    for (auto [a, b] : needs) {
        after[b].push_back(a);
        waits[a]++;
    }
    queue<int> ready;
    for (int i = 0; i < n; i++)
        if (waits[i] == 0) ready.push(i);
    while (!ready.empty()) {
        int course = ready.front();
        ready.pop();
        order.push_back(course);
        for (int a : after[course])
            if (--waits[a] == 0) ready.push(a);
    }
    if ((int)order.size() < n) return {};  // empty: there is a cycle
    return order;
}

void show(const vector<int>& v) {
    cout << "[";
    for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << v[i];
    cout << "]";
}

int main() {
    show(courseOrder(4, {{1, 0}, {2, 0}, {3, 1}, {3, 2}}));
    cout << " ";
    show(courseOrder(2, {{0, 1}, {1, 0}}));
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static List<Integer> courseOrder(int n, int[][] needs) {  // {a, b}: b must come before a
        List<List<Integer>> after = new ArrayList<>();
        for (int i = 0; i < n; i++) after.add(new ArrayList<>());
        int[] waits = new int[n];
        for (int[] x : needs) {
            after.get(x[1]).add(x[0]);
            waits[x[0]]++;
        }
        Deque<Integer> ready = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (waits[i] == 0) ready.add(i);
        List<Integer> order = new ArrayList<>();
        while (!ready.isEmpty()) {
            int course = ready.poll();
            order.add(course);
            for (int a : after.get(course)) if (--waits[a] == 0) ready.add(a);
        }
        return order.size() == n ? order : List.of();  // empty: there is a cycle
    }

    public static void main(String[] args) {
        System.out.println(courseOrder(4, new int[][]{{1, 0}, {2, 0}, {3, 1}, {3, 2}}) + " " + courseOrder(2, new int[][]{{0, 1}, {1, 0}}));
    }
}
```
```output
[0, 1, 2, 3] []
```

```practice
course-schedule-cycle-detection minimum-number-of-vertices-to-reach-all-nodes
```

## Weighted edges: Dijkstra

When roads have lengths, fewer roads is not always shorter. Dijkstra's algorithm always continues from the **closest node that is not finished yet**. A heap finds that node quickly.

Why is this right? The closest unfinished node cannot be reached by a shorter detour, because any detour goes through a node that is already farther away. That argument needs every weight to be zero or more. With negative weights, use Bellman-Ford.

```python
import heapq

def dijkstra(n, edges, start):
    graph = [[] for _ in range(n)]
    for a, b, w in edges:
        graph[a].append((b, w))
    dist = [float("inf")] * n
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        d, node = heapq.heappop(heap)
        if d > dist[node]:
            continue                    # an old entry, a shorter way was found
        for other, w in graph[node]:
            if d + w < dist[other]:
                dist[other] = d + w
                heapq.heappush(heap, (dist[other], other))
    return dist

print(*dijkstra(4, [(0, 1, 7), (0, 2, 2), (2, 1, 3), (1, 3, 1), (2, 3, 8)], 0))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<long long> dijkstra(int n, const vector<array<int, 3>>& edges, int start) {
    vector<vector<pair<int, int>>> graph(n);
    for (auto& e : edges) graph[e[0]].push_back({e[1], e[2]});
    vector<long long> dist(n, LLONG_MAX);
    dist[start] = 0;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
    heap.push({0, start});
    while (!heap.empty()) {
        auto [d, node] = heap.top();
        heap.pop();
        if (d > dist[node]) continue;  // an old entry, a shorter way was found
        for (auto [other, w] : graph[node])
            if (d + w < dist[other]) {
                dist[other] = d + w;
                heap.push({dist[other], other});
            }
    }
    return dist;
}

int main() {
    auto d = dijkstra(4, {{0, 1, 7}, {0, 2, 2}, {2, 1, 3}, {1, 3, 1}, {2, 3, 8}}, 0);
    for (size_t i = 0; i < d.size(); i++) cout << (i ? " " : "") << d[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static long[] dijkstra(int n, int[][] edges, int start) {
        List<List<int[]>> graph = new ArrayList<>();
        for (int i = 0; i < n; i++) graph.add(new ArrayList<>());
        for (int[] e : edges) graph.get(e[0]).add(new int[]{e[1], e[2]});
        long[] dist = new long[n];
        Arrays.fill(dist, Long.MAX_VALUE);
        dist[start] = 0;
        PriorityQueue<long[]> heap = new PriorityQueue<>(Comparator.comparingLong(x -> x[0]));
        heap.add(new long[]{0, start});
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            int node = (int) top[1];
            if (top[0] > dist[node]) continue;  // an old entry, a shorter way was found
            for (int[] e : graph.get(node))
                if (top[0] + e[1] < dist[e[0]]) {
                    dist[e[0]] = top[0] + e[1];
                    heap.add(new long[]{dist[e[0]], e[0]});
                }
        }
        return dist;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (long d : dijkstra(4, new int[][]{{0, 1, 7}, {0, 2, 2}, {2, 1, 3}, {1, 3, 1}, {2, 3, 8}}, 0)) out.add(String.valueOf(d));
        System.out.println(out);
    }
}
```
```output
0 5 2 6
```

The cost is `O((V + E) log V)`.

## Union-find: are these two together?

Union-find keeps groups. `find(x)` returns the leader of x's group, and `union(a, b)` joins two groups. If you let every node point straight to its leader after a search, both take almost constant time.

Use it when edges arrive one by one and you keep asking whether two nodes are connected. It is also the heart of **Kruskal's algorithm** for a minimum spanning tree: sort the edges by weight, and take each one that joins two different groups.

```practice
network-delay-time-dijkstra minimum-spanning-tree-cost critical-connections-count-bridges
```

## Which tool for which question?

| You need | Use | Cost |
|---|---|---|
| Visit everything, count groups | DFS or BFS | `O(V + E)` |
| Fewest steps, all edges equal | BFS | `O(V + E)` |
| Cheapest path, weights of zero or more | Dijkstra | `O((V + E) log V)` |
| Cheapest path with negative weights | Bellman-Ford | `O(V × E)` |
| Cheapest path between all pairs, small graph | Floyd-Warshall | `O(V³)` |
| An order with prerequisites | Topological sort | `O(V + E)` |
| Cheapest way to connect everything | Kruskal or Prim | `O(E log E)` |

## Common mistakes

- **Marking too late.** In BFS, mark a node when you **add** it to the queue. If you wait until you take it out, it can be added many times.
- **Starting only once.** If the graph has several components, loop over all nodes and start from each one not visited yet.
- **Adding one direction** of an undirected edge.
- **Using DFS for the shortest path.** DFS finds some path, not the shortest one.
- **Nodes numbered from 1.** Make the arrays one larger, or subtract 1 while reading.

```practice
find-center-of-star-graph find-the-node-trusted-by-all longest-increasing-path-in-a-matrix
```

```quiz
Q: All roads have the same length. What finds the shortest path?
- [ ] DFS
- [x] BFS
- [ ] Topological sort
Why: BFS reaches nodes in order of distance, so the first visit is along a shortest path.
Q: What happens without a visited mark?
- [ ] Nothing changes
- [ ] The answer is sorted wrongly
- [x] A cycle can keep the search running forever
Why: Around a cycle you always find a neighbour to go to.
Q: Topological sort ends with courses left over. What does it mean?
- [x] Those courses wait for each other in a cycle
- [ ] The input was not sorted
- [ ] There are two components
Why: Each remaining course still waits for another one that can never be taken.
Q: Why does Dijkstra need weights of zero or more?
- [ ] The heap cannot store negative numbers
- [x] With a negative edge, a longer detour could still become shorter later
- [ ] The graph would not be connected
Why: The algorithm finishes the closest node for good, which is only safe if paths never get cheaper.
```
