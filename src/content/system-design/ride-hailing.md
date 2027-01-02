## The task

"Design Ola or Uber: I ask for a ride, the nearest free driver gets it, and I watch the car coming."

Two things are new here: a question that no normal index can answer, **"who is near me?"**, and a decision that must not go wrong, **"this driver belongs to this rider"**.

### Questions to ask

| You ask | Answer |
|---|---|
| What is in scope? | Find a driver, accept, follow, finish. Payment only briefly |
| How many drivers? | 10 lakh online at the busiest time |
| How often do they report their position? | Every 4 seconds |
| How long may the search take? | A driver within 30 seconds, the first offer in 2 |
| Must it be the very nearest? | No. Close and likely to accept is enough |

## The numbers

- **Positions:** 10 lakh drivers, every 4 seconds: **250,000 writes a second**. Each replaces the one before.
- **Rides:** 50 lakh a day are 60 a second, 200 in the busy hour. Next to nothing.
- One position is about 50 bytes. All drivers together: **50 MB**.

Look at how different the two are. The positions are enormous in number, tiny in size, and worthless after ten seconds. The rides are few, and each is worth money. So they get **different stores**.

## "Who is near me?"

`WHERE lat BETWEEN ... AND lng BETWEEN ...` does not get far: an index on `lat` finds everybody in a strip around the whole earth, and then has to look at each of them.

The trick: lay a **grid** over the map. Each square has a name, and each driver is in exactly one.

```steps
row1: A1 A2 A3 A4 / row2: B1 B2 B3 B4 / row3: C1 C2 C3 C4 | | The city in squares, each about one kilometre wide. For each there is a list of the drivers in it.
row1: A1 A2 A3 A4 / row2: B1 *B2 B3 B4 / row3: C1 C2 C3 C4 | | Asha stands in B2. Her square follows directly from her position, it only has to be calculated.
row1: +A1 +A2 +A3 A4 / row2: +B1 *B2 +B3 B4 / row3: +C1 +C2 +C3 C4 | | We look into B2 **and the eight around it**. She may stand at the edge, and the nearest car a few metres away in the next square.
row1: A1 A2 A3 A4 / row2: B1 B2 B3 B4 / row3: C1 C2 C3 C4 | | Nine short lists instead of ten lakh drivers. If there are too few, take one more ring.
```

Names you can mention: **geohash** (a text, in which longer means more exact, and neighbours mostly begin the same), **quadtree** (squares that divide where it is crowded) and Uber's **H3** (hexagons, where all neighbours are equally far away). Redis has commands for it: `GEOADD` and `GEOSEARCH`.

```story
Why Uber counts in hexagons
Uber divides the whole world into hexagons and has published the program for it under the name H3.
The reason is the neighbours. In a grid of squares there are two kinds: those with a common side, and those that only touch at a corner and are further away. In a grid of hexagons all six neighbours are **equally far** from the middle. So "one ring further out" means the same in every direction, and a few rings nearly make a circle.
There are sixteen sizes, from parts of a continent down to less than a parking space. Each step is about a seventh of the area of the one before. So a city can be calculated roughly, and a railway station finely.
Source: Uber Engineering, H3, Uber's hexagonal hierarchical spatial index | https://www.uber.com/us/en/blog/h3/
```

## The design

```diagram
col r:client Rider ; d:client Driver
col s:socket Socket servers
col l:service Location ; m:service Matching ; t:service Trips
col g:cache Grid in memory ; db:data Rides
col q:queue Events
r <> s
d <> s
s > m
s > l
s > t
l > g
m > g
m > t
t > db
db ~> q
step d s l g : Every 4 seconds the driver's phone sends its position. The location service puts it into the right square, **only in memory**.
step r s m : Asha asks for a ride.
step m g : The matching service fetches free drivers from nine squares and puts them in order by the time they need, not by distance.
step m t db : It reserves the best one, in the database, with a condition.
step t s d : The driver's phone rings. He has 15 seconds.
step t db q : He accepts. The ride has a driver. Bill, mail and statistics get to know it from events.
```

Drivers and riders keep a **WebSocket** open, as in the chat app, since both have to be told things they have not asked for.

## Hard part 1: one driver, one rider

Two riders ask in the same second, and both matching processes find the same driver to be the best.

It is the seat in the cinema again. So the same medicine: one command that checks and writes.

`UPDATE drivers SET state='OFFERED', ride_id=812, until=now()+'15 sec' WHERE id=77 AND state='FREE'`

If a row was changed, he gets the offer. If not, someone was quicker, and we take the next one on the list. If he does not answer, the time ends and he counts as free again.

**One at a time or several at once?** Asking one driver after another can take a minute. Asking ten at once is quick, but nine people press "accept" and are disappointed. Usual is in between: ask one, or two or three at busy times, and the first to accept wins with the same kind of command.

## Hard part 2: the life of a ride

```steps
ride: *asked | | The ride exists from the first second, even without a driver. So it cannot get lost.
ride: ~asked -> *offered | | A driver has been reserved. If he refuses, it goes back to "asked".
ride: ~asked -> ~offered -> *accepted -> started | | From here on both see each other.
ride: ~asked -> ~offered -> ~accepted -> ~started -> +finished | | The price is worked out from the recorded way.
```

Each step is allowed only from certain states: nobody can finish a ride that has not started. Write this into the `WHERE`. Then a doubled or late message from a phone in a tunnel does no harm: the command finds no matching row and changes nothing.

## Hard part 3: the city, not the world

A rider in Pune never needs a driver in Delhi. So everything can be split **by city**: the grid, the matching, the rides. Each city works even if another one has a problem.

Inside a large city the grid is split by square. The airport is a hot square: 2,000 drivers waiting and 500 riders. It gets a rule of its own: a real queue, first come, first served. That is also fairer.

**Changing prices.** For each area, count requests and free drivers over the last minutes. If there are far more requests, the price rises. It does two things: some riders wait, and some drivers come. Show the price **before** the ride and store it with the ride, so that it does not change in between.

## What gets stored, and what does not

- **The position now**: only in memory. If the machine dies, all drivers send a new one within 4 seconds. The data heals itself.
- **The way of a ride**: needed for the bill and for complaints. Collected and written in groups, not one by one.
- **All positions of all drivers, always**: 21 billion a day. Ask why you would need it. And it is personal data, so delete it early.

"This data may be lost" is a design decision, and here it makes the hardest number in the whole task harmless.

## When things break

- **The phone has no network**: it collects its positions and sends them later. The ride goes on, as its state is on the server.
- **Matching breaks off in the middle**: the ride is still in "asked". A job looks for rides that have been there for 10 seconds without anybody working on them.
- **Maps do not answer**: use the straight distance times 1.4 as a rough time. Less exact, but people get home.

```case
Three in the morning, all drivers in the sea
A taxi company noticed that at night some riders got drivers who were "two minutes away" and never came. On the map these cars stood in the sea. Cheap phones had sent position 0,0 when they had no signal, and programs for false positions did the rest.
Afterwards each position was checked: can a car have got here from its last place in 4 seconds? Is it on a road? What looks impossible is ignored, and who sends it often is not offered any rides for a while.
Data from a phone is a claim, not a fact.
```

```think
Q: 250,000 positions a second. Must each one really reach the server?
A: No. The phone can think for itself:

- If the car is standing, one report every 30 seconds is enough.
- On a straight road at constant speed the server can guess the position. Send only when the guess is wrong by more than 50 metres.
- Without a passenger and far from any demand, every 10 seconds.

That removes more than half. It also saves the driver's battery, which is a better argument than our servers.

Before you make something faster, ask whether it has to be done at all.
```

```think
Q: Instead of giving each rider the nearest driver at once, some companies wait two seconds and decide for all riders together. Why?
A: Because the best for each one is not the best for all.

Asha is 2 minutes from driver A and 3 from driver B. Ben is 3 minutes from A and 15 from B. If Asha asks first, she gets A, and Ben waits 15 minutes. Together they have waited 17. If you look at both together, Asha gets B and Ben gets A: 3 + 3 = 6.

So requests are collected for a short moment and then matched as a group. The price is two seconds of waiting, which nobody notices.
```

```quiz
Q: Why are driver positions kept only in memory?
- [x] There are very many, and each is replaced after a few seconds
- [ ] Databases cannot store positions
- [ ] It is forbidden to store them
Why: If they are lost, the phones send new ones within seconds.
Q: Asha's square has two drivers. Why look at the neighbouring squares too?
- [ ] To show more cars
- [ ] The grid may be wrong
- [x] She may stand at the edge, and the nearest car may be just across it
Why: Distance does not end at the border of a square.
Q: Two matching processes want the same driver. Who gets him?
- [ ] Both, and he chooses
- [x] The one whose conditional update changes the row
- [ ] The one with the nearer rider
Why: Only one of them can find the state "FREE". The other sees zero changed rows and goes on.
Q: How do you split this system over many machines?
- [ ] By the name of the rider
- [x] By city, and inside a city by area
- [ ] By the time of day
Why: All questions are local. What belongs together in space should be together on a machine.
```
