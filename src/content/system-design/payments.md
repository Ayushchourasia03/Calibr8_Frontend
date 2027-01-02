## The task

"Design the payment part of our shop. Customers pay by UPI or card through a provider. Money must never be taken twice, and never be lost."

The traffic is small. The difficulty is that **other companies** are involved, that the network can fail at any point, and that "probably right" is not good enough.

### Questions to ask

| You ask | Answer |
|---|---|
| Do we speak to banks ourselves? | No, through providers such as Razorpay |
| Do we store card numbers? | Never. The provider does |
| What matters most? | Being correct. Then being available. Then being quick |
| What else is in it? | Refunds, and paying out to sellers |
| How long must data be kept? | Years. Every rupee must be explainable |

## The numbers

20 lakh payments a day are 23 a second, perhaps 500 in a sale. One relational database can do that. **So do not shard, do not weaken anything.** Use transactions and sleep well.

To compare: all of India makes about 25 billion UPI payments a month. That is more than 9,000 a second on average. A single shop is far from that.

## The problem in one picture

```diagram
col s:server Our service
col p:outside Payment provider
col b:outside Bank
s > p > b
step s p b : We ask for 500 rupees. The provider asks the bank, and the bank takes the money.
step b p : The bank says yes.
step p s : The answer is lost on the way to us. We see: **timeout**.
```

Has the customer paid? From our side three things look exactly the same: the request never arrived, the payment is still running, or it worked and the answer was lost.

- If we say "failed", the customer pays again. Twice.
- If we say "paid", perhaps we give goods away.

**The sentence to remember:** a timeout is not a "no". It means "I do not know".

So there must be a third state, **PENDING**, and a way to find out the truth later.

## A payment has a life

```steps
payment: *CREATED | | We store it **before** we call anybody. If we crash now, we know that something was planned.
payment: ~CREATED -> *PENDING | | The provider has been asked. From now on money may move.
payment: ~CREATED -> ~PENDING -> +PAID | | The provider has confirmed it.
payment: ~CREATED -> ~PENDING -> *FAILED | | Or it has clearly refused it. Only then may the customer try again with a **new** payment.
payment: ~CREATED -> ~PENDING -> ~PAID -> +REFUNDED | | Money goes back. The payment is not deleted, it gets a successor.
```

Changes only go forward: `UPDATE payments SET state='PAID' WHERE id=77 AND state='PENDING'`. A late "pending" cannot overwrite a "paid".

## The design

```diagram
col c:client Customer
col o:service Order service
col h:server Webhook door ; p:service Payment service ; k:watch Checker
col x:outside Provider ; d:data Payments, ledger ; _
col _ ; q:queue Events ; _
c > o > p
p > d
p > x
x ~> h
h > p
k > p
d ~> q
step c o p d : Ben presses "Pay". The payment service stores payment 77 as CREATED, with the key that the app has sent.
step p x : It asks the provider, and gives its own number along: "payment 77, 500 rupees".
step x h p d : The provider calls back: "77 is paid". The service checks the signature and the amount and stores it.
step k p x : No call came? The checker asks after one minute: "what about 77?" Then after five, after thirty.
step d q : "77 is paid" leaves through the outbox. The order is packed, the mail is sent.
```

Two ways lead to the truth: the provider **tells us** (webhook), and we **ask** (checker). Either can fail. Both together nearly never do.

## Hard part 1: never twice

Doubles arise in four places, and each needs its own lock:

| Where | Why | Protection |
|---|---|---|
| The customer presses twice | Impatience, a slow network | The app sends the same **idempotency key**, which is unique in the database |
| We ask the provider twice | Our worker restarts | Always the same payment number. The provider refuses or returns the first result |
| The provider calls us twice | It did not hear our "OK" | `WHERE state='PENDING'` finds nothing the second time |
| The event is delivered twice | Queues repeat | The receiver remembers the event number |

It is one idea four times: **every action has a name, and whoever carries it out remembers the names.**

When does the app make the key? When the **payment page opens**, not at the press of the button. Otherwise two presses have two keys, and the protection is gone. This mistake is common.

```story
One header against paying twice
The payment company Stripe lets every caller send a header called `Idempotency-Key` with a request that changes something. If the line breaks and nobody knows whether the card was charged, the caller sends the same request with the same key again. The customer pays once.
The service remembers the first answer for each key and gives exactly this answer to every repetition, even if the first one was an error.
They also recommend what you know from the lesson on reliability: wait longer after each failed try, and add a little randomness, so that not everybody comes back at the same moment.
Source: Stripe, Designing robust and predictable APIs with idempotency | https://stripe.com/blog/idempotency
```

## Hard part 2: the ledger

Many begin with a column `balance` and change it. Then one evening 300 rupees are missing, and nobody can say since when.

Accountants solved this 500 years ago: never change, only **add lines**, and every movement has two sides.

| Line | Account | Amount |
|---|---|---|
| 1 | Customer Ben | -500 |
| 1 | Money at the provider | +500 |
| 2 | Money at the provider | -10 |
| 2 | Fees | +10 |
| 3 | Money at the provider | -450 |
| 3 | Seller Asha | +450 |

- The lines of one movement always add up to **zero**. The database checks this when saving.
- A balance is the sum of the lines. For speed you may store it in addition, but the lines are the truth.
- A mistake is not erased. It gets an opposite line, and both stay visible.
- Amounts are whole numbers in **paise**. With decimal numbers, 0.1 + 0.2 is not exactly 0.3.

## Hard part 3: comparing at night

In spite of all care: the provider may have a payment that we do not know, or the other way round. So every night we load the provider's list and compare it with ours, line by line. This is **reconciliation**.

| Found | Meaning | What to do |
|---|---|---|
| Same on both sides | Good | Nothing |
| PENDING here, paid there | We missed the message | Set to PAID, or refund if the order has gone |
| Paid here, unknown there | Dangerous | An alarm, a person looks at it |
| Different amounts | A fault or an attack | An alarm, stop delivery |

Mention it without being asked. It shows that you do not believe in your own perfect code.

## Refunds and payouts

**Refund**: a movement of its own with its own states and its own key, linked to the payment. The sum of all refunds may never be larger than the payment. Check that **in a transaction**, otherwise two employees pay back at the same time.

**Payout to sellers**: not at once, but collected, some days later. Why? Because goods come back. Money that has been paid out is hard to get again.

## Safety

- The card number never touches our servers. The field on the page belongs to the provider, and we get a **token**. That saves us a large part of the rules (PCI DSS).
- **Check the signature of each webhook.** Otherwise anyone can write "77 is paid" to our address.
- **Never believe the amount from the browser.** Work it out again on the server.
- Every change is written down: who, when, from where. Nobody changes money by hand in the database, not even the boss.

## When things break

- **One provider is down**: new payments go to a second one. Payments that have begun stay with the first, or they might be taken twice.
- **The checker is down**: payments stay PENDING for longer. Watch their number and the age of the oldest.
- **Our database dies**: a copy that the leader waits for takes over. Here we prefer waiting to forgetting.

```case
Paid, but the seat was gone
A bus company reserved seats for ten minutes. A customer's bank needed twelve. At the eleventh minute the seat was sold to somebody else. Then came "paid". The program knew only "paid → make a ticket", and two people sat on seat 14.
Since then, "paid" is not the end but a question: is the seat still held for **this** payment? If not, the money goes back automatically, with an honest message and a voucher.
For every pair of events think of the order you did not plan.
```

```think
Q: The customer sees "payment is being checked". How long do you let them wait, and what do you show?
A: Most answers come within seconds, so let the page wait for about a minute and ask again every 2 to 3 seconds. Then be honest: "Your bank has not confirmed yet. You need not do anything and **please do not pay again**. We will write to you, at the latest in 30 minutes."

Behind it: the order stays reserved, the checker asks on. If nothing is known after the promised time, the order is cancelled, and if the money does arrive later, it goes back automatically.

The text matters as much as the code. Without "please do not pay again" the customer creates the double payment that you have avoided with so much effort.
```

```think
Q: Why not simply write the payment and the order in one transaction, and call the provider inside it?
A: Because a transaction holds locks and a connection as long as it is open. If the provider needs 20 seconds, 20 seconds of waiting for everything that touches these rows. With 200 such payments all connections are used, and the shop stands still because of a slow bank.

And it would not help: if the transaction goes back, the money is **still** taken. The bank knows nothing of your rollback.

So: a short transaction (CREATED), then the call outside, then another short transaction (PAID). The states in between are exactly what makes it safe.
```

```quiz
Q: The call to the provider ends with a timeout. What state does the payment have?
- [ ] FAILED
- [x] PENDING
- [ ] PAID
Why: You do not know whether the money was taken. Ask, and do not guess.
Q: When should the app create the idempotency key?
- [x] When the payment page opens
- [ ] At every press of the button
- [ ] After the answer of the provider
Why: Two presses must carry the same key. Then the second is recognised.
Q: A booking in the ledger was wrong. What do you do?
- [ ] Delete the line
- [ ] Correct the amount
- [x] Add an opposite line
Why: Lines are never changed. So every rupee can be explained, even years later.
Q: What is reconciliation for?
- [ ] It makes payments faster
- [x] It finds differences between our records and those of the provider
- [ ] It replaces the webhook
Why: Messages get lost and programs have mistakes. The comparison finds what has slipped through.
```
