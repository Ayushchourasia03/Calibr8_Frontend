## The task

"A game has a monthly leaderboard. Show the top 10, show me my own rank, and show the four players around me. Scores change all the time."

You have one in front of you, by the way: the Rankings page of this site.

### Questions to ask

| You ask | Answer |
|---|---|
| How many players? | 50 lakh play every day, 2.5 crore in a month |
| How live must it be? | My own score at once, others within a second or two |
| What about equal scores? | Whoever got there first is ahead |
| Can the phone send the score? | No. Players cheat |
| Is there a prize? | Yes, for the top 100. So the end result must be exact |

## The numbers

```calc
people=5000000
write=10 games finished
read=5 looks at the board
bytes=100
years=1
```

- 50 million finished games a day, about 600 a second, and 1,700 in the busy hour.
- Around 900 looks at the board a second in the busy hour.
- 2.5 crore players with an ID and a score, about 50 to 100 bytes each: **2.5 GB**. It fits into the memory of one machine.

So the amount is harmless. The hard part is one question: **"what is my rank?"**

## Why the database gives up

The obvious table: `player_id`, `score`. The top 10 are easy with an index on `score`: read ten entries from the end.

But my rank is the number of players who are better than me:

`SELECT COUNT(*) + 1 FROM scores WHERE score > 48200`

Even with an index the database must **count** all entries above me. If I am in the middle, that is 12 million entries, for each look, hundreds of times a second. An index finds a place quickly, but does not know how many are in front of it.

## A structure that knows its ranks

What we need keeps everything sorted **and** knows how many stand before each entry. Redis has it ready: the **sorted set**. Inside is a **skip list**: a sorted chain with fast lanes above it, and each lane notes how many entries it jumps over.

```steps
fast: *10 -> 40 -> 90 / all: *10 -> 20 -> 30 -> 40 -> 60 -> 70 -> 90 | | We look for the rank of 70. The upper lane has few stops. We start at 10.
fast: 10 -> *40 -> 90 / all: 10 -> 20 -> 30 -> *40 -> 60 -> 70 -> 90 | | 40 is still smaller than 70, so we jump there. The lane knows: that was a jump over 3 places. 90 would be too far.
fast: 10 -> ~40 -> 90 / all: 10 -> 20 -> 30 -> 40 -> *60 -> +70 -> 90 | | One lane down and two small steps. Place 1 + 3 + 2 = 6 from below. With millions of entries about 25 such steps are enough.
```

| You want | Command | Work |
|---|---|---|
| Add points | `ZINCRBY board 50 asha` | about 25 steps |
| Top 10 | `ZREVRANGE board 0 9 WITHSCORES` | 25 steps and 10 entries |
| My rank | `ZREVRANK board asha` | about 25 steps |
| Around me | `ZREVRANGE` from my rank - 2 to my rank + 2 | the same |

All of it takes well under a millisecond with 2.5 crore players.

## The design

```diagram
col p:client Player
col g:server Game server ; a:server Board API
col q:queue Finished games ; r:cache Sorted set
col w:worker Score worker ; d:data Scores table
p > g
p > a
g ~> q
a > r
q ~> w
w > r
w > d
step p g q : The game ends. The **game server**, not the phone, works out the points and puts "asha, game 812, +50" into the queue.
step q w d : The worker writes the points into the database, with the number of the game as a unique key. This is the truth.
step w r : Then it adds 50 to Asha in the sorted set of this month.
step p a r : The board asks Redis for the top 10 and for Asha's own place. The answer takes a few milliseconds.
```

Why both? **Redis is quick, the database is safe.** If Redis is lost, the board is built again from the table in some minutes. If the database were missing, a crash would take the prizes with it.

The unique key on the game does something important. If a message arrives twice, the second insert fails and the worker adds nothing. Without it, a repeated message would give free points.

## Hard part 1: equal scores

Asha and Ben both have 500 points, and Asha had them first. A sorted set breaks ties by name, which is unfair to everybody called Zoya.

Put the time **into the score**. Let the whole number in front be the points, and the part behind it be larger the earlier it was: `500.999` for Asha and `500.998` for Ben. In practice you work with one big whole number: points × 10 billion, plus the seconds left until the end of the month.

Mind the limit: Redis keeps scores as decimal numbers that are exact up to about 9 million billion. With 10 billion for the time, there is room for 900,000 points. Check this before you promise it.

## Hard part 2: months, countries, friends

- **Months**: one sorted set for each, `board:2027-01`. At midnight a new one begins by itself. The old one gets an end date and is stored in the database first.
- **Countries**: one more set for each country. The worker writes to two sets, which costs little.
- **Friends**: a set for every player would be wasteful. Fetch the scores of my 200 friends at once (`ZMSCORE`) and sort them in the service. 200 numbers are sorted in no time.

The last point is worth remembering: **not everything needs the clever structure.** Small lists are simply sorted.

## Hard part 3: a hundred times more players

2.5 billion entries are about 250 GB and too much for one Redis.

**Split by score.** One shard has the scores from 0 to 999, the next from 1,000 to 4,999, and so on. My rank is my place in my shard plus the sizes of all shards above. The top 10 come from the highest shard. The borders must be chosen so that the shards are about equally full, as most players have few points.

**Be honest about precision.** Is there a difference between rank 1,284,113 and 1,284,090? For the top 10,000 keep exact ranks. For all others "you are better than 73% of all players" is enough, and for that a count of players for each range of scores will do, a few thousand numbers in total.

Ask the interviewer whether this is allowed. It nearly always is, and it makes a hard problem small.

## When things break

- **Redis dies**: a replica takes over and may miss the last second. A job compares Redis and the table every night.
- **A player cheats**: take the player out of the set (`ZREM`), and everybody behind moves up by itself. Keep the finished games, so you can look at what happened.
- **The last minute of the month**: everybody plays and looks. Results that are still in the queue at midnight belong to the old month if the **game** ended in it. So use the time of the game, not that of the worker. Announce the winners only when the queue is empty.

```case
The player with two billion points
A small game let the phone send the score. After three days the first place had 2,147,483,647 points, the largest number that fits. Real players saw it and left, since there was nothing to win any more.
Afterwards, the phone sent only the **moves**, and the server worked out the points. Impossible games are looked at: 200 levels in one minute, or the same seconds in each game.
Whenever a number has value, the one who profits from it must not be the one who reports it.
```

```think
Q: The app shows the top 10 on the start screen, for a crore of visitors at the same time. Should each of them ask Redis?
A: The top 10 are **the same for everybody**. So fetch them once a second and keep them in the memory of each server, or even in the CDN for a second. Redis then gets one question a second from each server and not a hundred thousand.

Only "my own rank" is different for each person, and is asked only when somebody opens the board.

Always separate what is the same for all from what is personal.
```

```think
Q: Could you solve the whole thing with PostgreSQL alone, if the boss does not want another system?
A: Up to a certain size, yes.

- **Top 10**: an index on the score, immediate.
- **My rank**: calculate it every few minutes for all with `RANK() OVER (ORDER BY score DESC)` and store it. Show "updated 3 minutes ago".
- Or keep a small table with the number of players for each range of scores. My rank is the sum of the ranges above, plus a count within my own.

With one lakh players even the simple `COUNT(*)` is quick enough. It is a strong answer to say at which size you would change.
```

```quiz
Q: There is an index on `score`. Why is "what is my rank?" still slow?
- [ ] Indexes cannot be used with numbers
- [x] The database finds my place quickly, but must count everyone in front of me
- [ ] The index is sorted the wrong way
Why: A normal index does not store how many entries lie before a place.
Q: Redis loses all its data. What happens to the board?
- [x] It is built again from the scores in the database
- [ ] The month is lost
- [ ] The phones send their scores again
Why: The table is the truth. The sorted set is a fast picture of it.
Q: Who works out the points of a game?
- [ ] The phone, as it knows the game best
- [ ] The sorted set
- [x] The server
Why: A phone belongs to the player, who can send any number.
Q: How do you show a ranking among 200 friends?
- [ ] One sorted set for each player
- [x] Fetch 200 scores and sort them
- [ ] Count all players
Why: Sorting 200 numbers takes microseconds. 2.5 crore extra sets would cost much memory and many writes.
```
