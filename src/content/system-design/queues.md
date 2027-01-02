## Say yes now, do it later

In a busy restaurant the waiter does not stand in the kitchen until your food is ready. He pins a slip to the board and goes to the next table. If twenty orders come at once, the board gets fuller, and nobody has to shout.

A **message queue** is that board. One program puts a message on it (the **producer**), another takes it and does the work (the **consumer** or worker).

```diagram
col app:server Order service
col q:queue Queue
col a:worker Worker 1 ; b:worker Worker 2
col m:outside E-mail provider
app ~> q
q ~> a
q ~> b
a > m
b > m
step app q : An order is saved. The service puts "send the receipt for order 812" on the queue and answers the customer at once.
step q a m : The first free worker takes the message and sends the e-mail.
step q b : Messages are shared: each goes to one worker. Ten times more orders? Start more workers.
step b m : The e-mail provider is down for ten minutes. The messages simply wait. Without the queue, customers would have seen errors.
```

What you gain:

- **Speed** for the person who is waiting.
- **Calm**: a rush makes the line longer and breaks nothing.
- **Independence**: one side can be slow, stopped or updated without the other noticing.

What you pay: the result comes later, there is one more system to run, and "did it work?" is harder to answer.

**The sentence to remember:** ask for each step, "must the user wait for this?" If not, it belongs in a queue.

## Queue or topic?

| | Queue | Topic (publish and subscribe) |
|---|---|---|
| A message goes to | One worker | Every group that is interested |
| Meaning | "Do this" | "This happened" |
| Example | Resize photo 812 | Order 812 was paid |
| Typical tools | RabbitMQ, Amazon SQS | Kafka, Google Pub/Sub |

With a topic, the order service only announces "order paid". Billing, delivery and statistics each listen. Next month the loyalty team also listens, and nobody has to change the order service.

## How Kafka thinks

RabbitMQ is a letter box: a message is taken out and gone. **Kafka** is a diary: messages are written one after the other and stay for days. Each reader has a bookmark (**offset**) that says how far it has read.

```steps
P0: 1 2 3 4 *5 / P1: 1 2 *3 | | A **topic** is split into **partitions**. Each is a list that only grows. New messages are added at the end.
P0: ~1 ~2 *3 4 5 / P1: ~1 *2 3 | | The billing group has read up to 2 in the first partition and up to 1 in the second. These numbers are its bookmarks.
P0: 1 2 3 4 *5 / P1: 1 2 3 | | The statistics group has its own bookmarks. It can also go back to the start and read everything again.
```

Three facts worth knowing:

1. **Order is kept inside a partition, not between them.** Messages with the same **key**, for example the same order number, go to the same partition and stay in order.
2. In one group each partition is read by **one** consumer. With 6 partitions, a seventh consumer has nothing to do. So the number of partitions is the limit of your speed.
3. As messages stay, a new service can read last week's events, and after a bug is repaired you can go back and do the work again.

## Once, at least once, exactly once

A worker takes a message, does the work, and then says "done" (**acknowledge**). What if it crashes between the work and the "done"?

| Promise | How | What can happen |
|---|---|---|
| At most once | Say "done" first, then work | A message can be lost |
| At least once | Work first, then say "done" | A message can be done twice |
| Exactly once | Only within one system, or with help | Expensive, and rarely what people think it is |

Nearly everyone chooses **at least once** and makes the work safe to repeat. That brings back the word from the second lesson: **idempotent**.

How to make work repeatable:

- **Say the result, not the step.** "Set the status to PAID" can be done twice. "Add 100 to the balance" cannot.
- **Remember what you have done.** Every message has an ID. In the same transaction as the work, write the ID into a table `done(message_id)`, where it must be unique. The second time the insert fails, and you skip the work.

## When a message cannot be done

One message contains a broken address, and the worker crashes each time. The queue gives it out again, the worker crashes again. This is a **poison message**, and it can block everything behind it.

- **Try again with growing pauses**: 1 second, 5 seconds, 30 seconds, 5 minutes. Most problems are short.
- After, say, five tries, move it to a **dead letter queue**. That is a place for problems that a person must look at.
- **Watch it.** A dead letter queue that nobody reads is a polite way to lose orders.

## When the line only gets longer

If 1,000 messages a second arrive and the workers manage 800, the queue grows by 200 every second. After an hour 720,000 messages wait, and the newest waits 15 minutes. A queue smooths a **rush**. It does not cure a lack of power.

What to do: watch the **age of the oldest message** rather than the length, add workers when it rises, drop what has lost its meaning (an OTP that is ten minutes old), and give urgent things a queue of their own.

```case
The OTP behind five crore offers
A shop sent all its SMS through one queue. On the morning of a sale, marketing put five crore offers into it. At that moment a customer wanted to log in. Her OTP was message number 31,000,000 and arrived after two hours.
They split the queue by urgency: **now** (OTP, payment), **soon** (order news), **some time today** (offers). Each has its own workers, so offers can never stand in front of an OTP.
One queue for everything is the most common mistake with queues.
```

```case
Two hundred birthday mails
A worker sent birthday mails and said "done" only after a list of 200. At the 180th the mail server failed, the worker crashed, and the whole list came back. 179 people received a second birthday wish, and after the next crash a third.
Two repairs: one message per person, so that only the failed one is repeated, and a note "sent, 2027" per person, checked before sending.
```

## The trap of writing twice

The order service saves the order in the database **and** sends "order paid" to Kafka. What if it crashes in between? Then the order exists and no one hears about it. The other way round, an event goes out for an order that was never saved.

The cure is the **outbox**: write the event into a table in the same database, in the **same transaction** as the order. A small program reads the table and passes the events on. Both are saved or neither is. The lesson on many services shows it in full.

```think
Q: Which of these would you put into a queue: (a) checking a password, (b) making a PDF of a certificate, (c) taking the last seat, (d) counting a page view?
A: **(a) No.** The user cannot go on without the answer.

**(b) Yes.** Slow, and "we will send it to you" is perfectly fine.

**(c) Usually no.** The user must know whether the seat is theirs. In an extreme rush a **waiting room** makes sense: you queue the people, not the decision.

**(d) Yes.** Nobody waits for it, and a thousand views can be written together as one.
```

```think
Q: Events "created", "paid" and "cancelled" of an order arrive in the wrong order, so a cancelled order becomes paid again. What went wrong?
A: The messages of one order went to **different partitions**, each read by a different consumer at its own speed.

Use the order number as the key, so all events of an order are in one partition and keep their order.

And be careful on the other side as well: give each event a growing version number, and ignore an event that is older than what you already have. Then a repeated old message does no harm either.
```

```quiz
Q: What does "at least once" mean for the worker?
- [ ] It must be very fast
- [x] It may get the same message again, so its work must be safe to repeat
- [ ] It loses a message now and then
Why: A crash between work and "done" brings the message back. Idempotent work makes that harmless.
Q: A Kafka topic has 4 partitions. You start 10 consumers in one group. How many have work?
- [x] 4
- [ ] 10
- [ ] 1
Why: In a group each partition is read by one consumer. The other six wait.
Q: 1,000 messages a second come in and 800 are done. What does the queue do for you?
- [ ] It solves the problem
- [ ] It drops 200 a second
- [x] It hides the problem for a while, and the wait grows
Why: A queue carries you over a rush. If work always comes in faster than it goes out, you need more workers.
Q: Where should a message go after it has failed five times?
- [ ] Back to the front of the queue
- [x] Into a dead letter queue that somebody watches
- [ ] Nowhere, delete it
Why: It must not block the others and must not be forgotten.
```
