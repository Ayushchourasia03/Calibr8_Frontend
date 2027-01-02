## Paid, but no ticket

You book a bus. The money is taken, then the app shows an error, and there is no ticket. Inside one database this cannot happen: a **transaction** makes all changes together or none.

But in this system the payment lives in one service, the seats in another and the tickets in a third, each with its own database. No transaction reaches across all three. This lesson is about getting the same safety in another way.

First a question that saves many teams a lot of work: **must these really be separate?** If seats and tickets are always changed together, put them into one service with one database, and the problem is gone.

## Two-phase commit: everybody waits for everybody

The classic idea is a registrar at a wedding: first both are asked, then it counts.

```diagram
col c:balance Coordinator
col p:data Payments ; s:data Seats ; t:data Tickets
c > p
c > s
c > t
step c p : **Phase 1, prepare.** "Can you take 800 rupees?" The service checks, locks the money and answers yes. From now on it may not change its mind.
step c s : "Can you hold seat 12?" Yes, locked.
step c t : "Can you print a ticket?" Yes. If a single one says no, all are told to forget it.
step p c s : **Phase 2, commit.** All said yes, so the coordinator writes down "go" and tells everybody to do it.
```

It is correct, and it has a serious weakness: after saying yes, everybody **waits, with locks held**. If the coordinator dies between the two phases, seat 12 stays locked until it returns. One slow member slows all the others.

So it is used inside databases and between a few machines that are close together. Between independent services, and above all with an outside bank, hardly anyone does.

## Saga: one step at a time, with a way back

A **saga** splits the work into small transactions, one for each service. Every step has a twin that undoes it, called a **compensation**.

| Step | Undo |
|---|---|
| Hold seat 12 | Release seat 12 |
| Take 800 rupees | Give back 800 rupees |
| Issue the ticket | Cancel the ticket |

```diagram
col u:client Customer
col o:service Booking service
col s:service Seats ; p:service Payments ; t:service Tickets
u > o
o > s
o > p
o > t
step u o s : The booking is written down as "started". Step 1: hold seat 12. Done.
step o p : Step 2: take 800 rupees. Done.
step o t : Step 3: issue the ticket. This fails, as the bus was cancelled a second ago.
step o p : Now backwards. Undo step 2: give back the 800 rupees.
step s o u : Undo step 1: release the seat. The booking is "failed", and the customer gets an honest message. Money and seats are right again.
```

Undoing is not the same as never having happened. The customer may see "800 taken" and "800 returned" in the bank statement. And some things cannot be undone: an e-mail is sent, a parcel is on the road. So the **order of the steps** is a design decision:

1. First what can fail and is easy to undo: hold the seat.
2. Then the step that decides: the payment.
3. Last what cannot fail for good and can be repeated until it works: issue the ticket, send the mail.

## Who leads the dance?

| | Orchestration | Choreography |
|---|---|---|
| How | One service tells the others what to do next | Each listens to events and reacts |
| Easy to see what is going on | Yes, in one place | No, it is spread over all services |
| Adding a listener | Change the leader | Nothing to change |
| Danger | The leader knows too much | A ring of events that no one understands |

For an order with five steps and ways back, choose **orchestration**: there is one table that says "booking 812 is at step 3". For "somebody signed up, tell whoever cares", choose events.

Each step can arrive twice, since the leader repeats it when no answer comes. So each step and each undo must be safe to repeat. Give every call the booking number, and let the service remember what it has already done for it.

## The outbox: saving and telling, both or neither

Our service must save "paid" in its own database and tell the others. These are two different systems, and a crash can happen between them.

```diagram
col a:service Payment service
col d:data Payments table ; x:data Outbox table
col r:worker Relay
col q:queue Event topic
a > d
a > x
x > r
r ~> q
step a d : In **one** transaction the service writes the payment...
step a x : ...and a second row: "tell everybody that booking 812 was paid". Both rows are saved, or neither is.
step x r q : A small program reads new rows, sends them to the topic and ticks them off. If it crashes after sending, it sends the event again.
```

So events are never lost and are sometimes doubled, which is why the listeners must cope with repeats. The relay can ask the table every second, or read the change log of the database, which is called **change data capture**.

## The state "pending" is your friend

Between "started" and "finished" time passes. Beginners hide this. Good systems **show** it:

`STARTED → SEAT_HELD → PAID → TICKETED`, with the ways out `FAILED` and `REFUNDED`.

- Each state has a time limit. A seat is held for eight minutes, then a clean-up job releases it.
- Each change names the state it comes from: `UPDATE bookings SET state = 'PAID' WHERE id = 812 AND state = 'SEAT_HELD'`. If no row changed, somebody else was quicker.
- The customer sees "Your payment is being checked" and not an error. UPI does the same: "pending" is an honest answer.

## Checking in the evening

Even with all this, two systems drift apart now and then. So banks, shops and payment companies compare their lists every day: our payments against those of the bank. This is **reconciliation**. It finds what no code has foreseen: paid without an order, an order without a payment, different amounts.

Mention it in every design with money. It shows that you know how the real world works.

```case
Two refunds for one cancellation
A customer cancelled a hotel. The refund service paid back 6,000 rupees and crashed before it could say "done". The queue gave out the message again, and the next worker also paid back 6,000 rupees. On one weekend this happened 340 times.
Nothing was wrong with the queue. "At least once" had kept its promise. The refund was not safe to repeat.
Now each refund has the number of the cancellation as a unique key. The second try finds the row and returns "already done".
```

```case
The seat that nobody could buy
For a popular concert, 4,000 of 20,000 seats were shown as "being booked" all evening. People had put them into the basket and closed the browser. The release after a failed payment worked, but nobody had thought of people who simply leave.
Every "hold" needs an **end time**, stored with it: `held_until = 20:14`. A seat is free if it is not sold and the time has passed. Then even a broken clean-up job does no harm.
```

```think
Q: In which order would you put these for an online order: charge the card, reduce the stock, send the mail, ask the courier to come?
A: 1. **Reserve the stock.** Fails often (sold out) and is easy to undo.
2. **Charge the card.** The step that decides. If it fails, release the stock.
3. **Ask the courier.** Can be repeated until it works.
4. **Send the mail.** Cannot be undone, so last of all.

If you charged first, you would have to pay back whenever something is sold out. This costs fees and trust.
```

```think
Q: The booking service asks the bank to take 800 rupees and gets no answer for 30 seconds. Did it work? What does your saga do?
A: Nobody knows. It may have worked, failed, or still be running. **Treating "no answer" as "failed" is the worst mistake**, as the customer then pays for nothing.

- Keep the state `PAYMENT_UNKNOWN` and show "we are checking".
- **Ask the bank** for the status, using the booking number you sent along.
- If it has no status, repeat the payment with the **same** key, so it cannot be taken twice.
- After a time limit, cancel, and if money was taken after all, pay it back. Reconciliation in the evening catches the rest.
```

```quiz
Q: What is the main weakness of two-phase commit between services?
- [ ] It gives wrong results
- [x] Everybody holds locks and waits, and a lost coordinator blocks them all
- [ ] It only works with two services
Why: It is correct but fragile and slow when members are far apart or fail.
Q: In a saga the third step fails. What happens to the first two?
- [ ] Nothing, they stay as they are
- [ ] The database rolls them back by itself
- [x] They are undone by their compensations, in reverse order
Why: Their transactions are long finished. Undoing is a new action, such as paying money back.
Q: Why write events into an outbox table first?
- [x] The change and the news about it are saved in one transaction
- [ ] It is faster than a queue
- [ ] So that the customer can read them
Why: Otherwise a crash between "saved" and "sent" loses the event.
Q: Which step belongs at the end of a saga?
- [ ] One that often fails
- [x] One that cannot be undone but can be repeated until it works
- [ ] The one that decides about the money
Why: Once everything that can fail is behind you, there is no reason to go back any more.
```
