## The task

"Design a site like BookMyShow: choose a show, choose seats on a plan, pay, get the ticket. A seat may never be sold twice."

On a normal day it is an easy shop. Then the tickets for a final go on sale at 10:00, and 20 lakh people want 50,000 seats. Both situations belong to the question.

### Questions to ask

| You ask | Answer |
|---|---|
| Does the customer choose the seat? | Yes, on a plan |
| How long is a seat held while paying? | 8 minutes |
| How many seats for one person? | 6 at most |
| How exact is the seat plan? | May be 2 seconds old. The booking must be exact |
| What about the rush? | It must stay up and be **fair** |

## The numbers

Normal: 5 lakh tickets a day are 6 a second. Nothing.

The rush: 20 lakh people at 10:00, and each reloads every few seconds. That makes perhaps **5 lakh requests a second**, for 50,000 seats. 39 of 40 people will go home with nothing, however good the system is.

The data is tiny: a hall has 300 seats, a stadium 50,000. All shows in the country for a month are some hundred million rows at most.

So: small data, simple questions, and **one moment in which everybody wants the same rows.**

## The data

- `shows`: film, hall, time.
- `seats`: one row for each seat **of each show**: `show_id`, `seat_no`, `state`, `held_by`, `held_until`, `booking_id`. The key is `show_id + seat_no`.
- `bookings`: who, which seats, price, state: `STARTED`, `PAID`, `TICKETED`, `CANCELLED`.

Relational, because holding three seats together and writing the booking has to happen all or not at all. Shard by `show_id` if it ever becomes necessary: a booking concerns only one show.

## The design

```diagram
col u:client Customer
col w:lock Waiting room
col s:server Show pages ; b:server Booking service ; p:outside Payment
col c:cache Seat plan ; d:data Seats, bookings ; _
col _ ; q:queue Events ; _
u > w
w > s
w > b
s > c
b > d
b > p
d ~> c
d ~> q
step u w s c : Looking around is most of the traffic. Shows and seat plans come from the cache and may be 2 seconds old.
step w b d : Ben presses "Hold seats". This goes to the booking service, which asks the **database itself**. No cache is believed here. The seats are his for 8 minutes.
step b p : He pays at the payment provider, while the seats wait for him.
step b d : The money has arrived: the seats become "sold" and the booking "paid", in one transaction.
step d c : Each change of a seat reaches the cached plan a moment later.
step d q : The ticket, the mail and the statistics follow from a queue. Nobody has to wait for them.
```

## Hard part 1: two people, one seat

Ben and Carla both see seat F12 as free, and press in the same second.

```steps
F12: free / Ben: *free? / Carla: *free? | | The wrong way: first read, then write. Both read "free".
F12: *Carla / Ben: +mine / Carla: +mine | | Both write their name. The last one wins in the database, and both believe they have the seat.
F12: *Ben / Ben: +mine / Carla: ~taken | | The right way: **one** command that checks and writes together. Carla's comes a moment later and finds no free seat.
```

The command:

`UPDATE seats SET state='HELD', held_by=77, held_until=now()+'8 min' WHERE show_id=5 AND seat_no='F12' AND (state='FREE' OR (state='HELD' AND held_until < now()))`

If one row was changed, the seat is Ben's. If none, somebody was quicker. The database puts the two commands in a line by itself.

**Three seats together?** All in one transaction: if only two can be held, the transaction goes back and Ben chooses again. Always take the seats **in the same order**, for example by number. Otherwise one person holds F12 and waits for F13 while another holds F13 and waits for F12. That is a **deadlock**.

Other ways you can name:

| Way | Good | Weak |
|---|---|---|
| Condition in the `UPDATE` (our choice) | Simple, quick, no waiting | You must look at the number of rows |
| `SELECT ... FOR UPDATE` | Clear to read, good for several steps | Others wait, and never pay while holding it |
| Lock in Redis with an end time | Very quick | Two truths. The database must still check |

## Hard part 2: holds that end

People hold seats and go away. The trick is in the command above: a hold whose time has passed **counts as free**. So no clean-up job has to work on time. It only tidies up, so that the plan looks right.

What if Ben's 8 minutes end while his bank is still working? His money arrives after 8 minutes and 20 seconds, and by then Carla may hold the seat. Then:

1. Tell the payment provider that the payment must end after 7 minutes, and show the customer a clock.
2. When the money arrives, check again: `... WHERE held_by = 77 AND state = 'HELD'`. If nobody else has taken the seat, Ben gets it.
3. If somebody has, pay the money back at once and say so honestly. This will happen rarely, but it will happen.

## Hard part 3: the rush at 10:00

More servers alone do not help: 50,000 seats are in one database, and everybody wants the best ones. Without protection, the reloads bring down the site, and the winner is whoever clicks fastest or has a program for it.

**A waiting room.** Before 10:00 everybody who comes gets a place in line. At 10:00 the places are drawn at random among all who are already there. So it does not help to come at 9:59:59 with a thousand programs. Then people are let in at a speed that the booking service can carry, for example 2,000 a minute.

```diagram
col u:client 20 lakh people
col c:cdn Waiting page
col r:cache Line numbers
col b:server Booking service
col d:data Seats
u > c
c > r
r > b > d
step u c : Everyone sees a simple page from the CDN: "You are number 41,200. About 20 minutes." It costs us almost nothing, and it asks again every 10 seconds.
step c r : The numbers are in Redis. One counter says who has been let in so far.
step r b d : When it is your turn, you get a signed pass that is valid for 10 minutes. The booking service accepts only requests with a pass, and works as calmly as on any other day.
```

The pass is signed, so nobody can make one. When the seats are sold, the waiting page says so to all at once. That is kinder than letting people wait for nothing.

Interviewers love this answer, since it turns "how do I carry 5 lakh requests a second?" into "how do I make sure they never arrive?"

```story
3.5 billion requests for one tour
In November 2022 Ticketmaster sold tickets for the tour of Taylor Swift. Only fans with an invitation code were supposed to come, and about 1.5 million codes had been sent out. But people without a code and a great number of bots came as well. The company counted 3.5 billion requests, four times as many as on its busiest day until then.
Two million tickets were sold. But many fans waited for hours or lost tickets that were already in their basket, and the general sale was cancelled.
Look at what was missing. The code was checked, but the **number of requests in front of that check** was not limited enough. The door has to stand far outside, where refusing costs almost nothing.
Source: Ticketmaster, The Eras Tour onsale explained | https://business.ticketmaster.com/press-release/taylor-swift-the-eras-tour-onsale-explained/
```

## Hard part 4: fairness and bots

- At most 6 seats for each account, checked **in the database** within the transaction.
- An account needs a confirmed phone number, older than the sale.
- A limit for each device and address, and a puzzle for those who look suspicious.
- Names on tickets for very popular events, which makes selling them on unattractive.

You will not stop all of them. The aim is to make it expensive.

## When things break

- **The payment provider does not answer**: the booking stays "pending", the hold ends, and a worker asks for the truth. See the lesson on payments.
- **The cache is old**: somebody clicks a seat that is gone. The database says no, and the plan is reloaded. Annoying, not wrong.
- **The main database dies**: the copy takes over. For seats use a copy that the leader **waits for**, as no sale may be lost. A few milliseconds more for each booking are a fair price.

```case
The best seats at 10:03
At the first large sale of a young company, 40% of all seats were "held" at 10:03, and hardly any were paid. Customers had opened five windows and held six seats in each. At 10:09 they all became free at once, and the site stood still a second time, when everybody reloaded.
They changed three things: one hold for each account, no matter how many windows. 8 minutes became 5, since paying took 90 seconds on average. And seats that become free are not shown immediately, but with a random delay of up to 30 seconds.
```

```think
Q: For standing places there are no seat numbers, only "10,000 tickets". Is the problem easier?
A: It looks easier and has a trap: now **everybody** wants the same row, `remaining = 10000`. Each purchase changes it, one after the other. One row can be changed perhaps some hundred to a few thousand times a second.

Cut the counter into pieces: 20 rows with 500 tickets each. Every buyer takes from a random row, and if it is empty, from the next. Twenty times more sales a second.

Or sell with a list: put 10,000 ticket numbers into a list in Redis and let each buyer take one out. The database stores who got which number.
```

```think
Q: A customer wants 4 seats next to each other, "the best ones". How do you avoid that all customers are offered the same four?
A: If a thousand people are offered the same best seats, 999 of them get an error, try again, and are all offered the next four.

Hold the seats **when offering** them, for one or two minutes, so everyone sees different ones. Or choose at random among the best 50 groups instead of always the very best one. Databases also help with "give me free rows and skip those that are being worked on" (`FOR UPDATE SKIP LOCKED`).

A little randomness is often the cheapest cure for a crowd.
```

```quiz
Q: What makes sure that a seat is never sold twice?
- [ ] The seat plan in the cache
- [x] One command in the database that checks and changes together
- [ ] A very fast server
Why: Nothing can slip in between checking and writing when they are a single step.
Q: A hold ended at 8:08, and the clean-up job has been broken since noon. Is the seat lost?
- [x] No, a hold whose time has passed counts as free
- [ ] Yes, until somebody repairs the job
- [ ] Yes, until the next day
Why: The end time is stored in the row, and the command that books looks at it.
Q: Why a waiting room, instead of a hundred times more servers?
- [ ] It is more beautiful
- [ ] Servers cannot be bought
- [x] The seats are in one place, and people beyond its speed only do harm
Why: The narrow point is the same few rows. Letting people in at the right speed keeps it working.
Q: Two customers each want F12 and F13 and block each other. What prevents that?
- [ ] A longer timeout
- [x] Always take seats in the same order
- [ ] Allow only one seat for each customer
Why: If both begin with F12, one of them gets it and the other waits or fails. Nobody holds what the other one needs.
```
