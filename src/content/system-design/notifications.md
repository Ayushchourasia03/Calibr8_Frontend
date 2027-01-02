## The task

"Build the service that sends all messages of our shopping app: push, SMS and e-mail. Other teams only say what should be sent to whom."

It looks like a loop that calls a provider. The difficulties are in the small print: it may not be lost, not be doubled, not arrive at 3 in the morning, and an OTP may not stand in line behind an advertisement.

### Questions to ask

| You ask | Answer |
|---|---|
| Which kinds? | Push, SMS, e-mail, later WhatsApp |
| Which are urgent? | OTP in 5 seconds, order news in a minute, offers some time today |
| How many? | 1 crore a day, and before a sale 5 crore in an hour |
| May something arrive twice? | Annoying, but better than never. Not for an OTP |
| Can people switch things off? | Yes, by kind and by channel |

## The numbers

1 crore a day is about 120 a second. That is little. But **5 crore in an hour** are 14,000 a second. The system must be calm nearly always and a hundred times larger for one hour.

The limit will not be our own servers, but the **providers**: an SMS company accepts perhaps 1,000 a second from us. So 5 crore SMS would take 14 hours. Push costs almost nothing, an SMS costs money each time. These two facts decide more than any database.

## The first version

```diagram
col t:service Other services
col api:server Notify API ; db:data Users, settings
col q1:queue Urgent ; q2:queue Normal ; q3:queue Offers
col w:worker Send workers
col o:outside Push, SMS, mail
t > api
api > db
api ~> q1
api ~> q2
api ~> q3
q1 ~> w
q2 ~> w
q3 ~> w
w > o
step t api : The order service says: "order_shipped for user 77, order 812". It does not know anything about phones or texts.
step api db : The API looks up what user 77 wants: push yes, SMS no, no offers, language Hindi. What is not wanted ends here.
step api q2 w o : It puts one message for each channel into the queue that fits its urgency. A worker takes it, fills in the text and hands it to the provider.
step api q1 w o : An OTP takes the urgent queue, with workers of its own. Five crore offers in the third queue do not delay it by a second.
```

The sender speaks about **events** ("order shipped") and not about texts. So the wording, the language and the channel can change without touching ten other teams. The texts live as templates: `Your order {order} is on its way.`

## Hard part 1: once, and not twice

Messages are sent "at least once", as the queue repeats them after a crash. So doubles must be caught:

1. The sender gives each notification a **key**, for example `shipped:812`.
2. Before sending, the worker writes `key + channel` into a table where it must be unique. Already there? Then stop.
3. After sending, it stores the provider's number and the state.

One gap remains. The worker sends the SMS and crashes before noting it. Was it sent? Most providers accept a key of ours and refuse the second one. Where that is impossible, you must choose: for an OTP rather **not** send again by yourself, as the user can press "send again". For "your flight is cancelled" rather twice than never.

## Hard part 2: the state of a message

```steps
state: *queued | | The message is stored and waits.
state: ~queued -> *sent | | The provider has accepted it. That does **not** mean it has arrived.
state: ~queued -> ~sent -> +delivered | | Later the provider calls us back (a **webhook**) and reports: it is on the phone.
state: ~queued -> ~sent -> ~delivered -> +opened | | For push and mail the app can report that it was opened.
state: ~queued -> ~sent -> *failed | | Or it did not work. Then the reason decides: try again, take another channel, or give up.
```

| Reason | What to do |
|---|---|
| Provider does not answer | Try again with growing pauses |
| "Too many requests" | Slow down, try later |
| The app was removed from the phone | Delete this push address for good |
| The number does not exist | Mark it, ask the user at the next log-in |

People who send to dead addresses for months are treated as spammers by mail and push providers. Cleaning up is part of the design.

## Hard part 3: five crore in an hour

Marketing chooses a group and presses "send". If the API now puts five crore messages into the queue in a single request, it will fall over.

Work in two steps. The campaign is **one** message: "offer 51 for group 9". A **fan-out** worker reads the group in pieces of 1,000 and makes one message for 1,000 people out of each. Push providers accept many recipients in one call, which saves most of the work.

Then some care for the others:

- **A limit for each provider**, so they do not lock us out. A token bucket, as in the rate limiter lesson.
- **Spread it out.** If five crore people get "50% off, now!" in the same minute, they all open the app in the same minute. Your own campaign is then an attack on your own shop. Tell the colleagues, or spread it over an hour.
- **A stop button.** If the text has a mistake, the remaining four crore must be stopped. Workers look at the state of the campaign before each piece.

## Being polite is part of the design

- **Quiet hours**: nothing except urgent things between 10 at night and 8 in the morning, in the time zone **of the user**. Store it and send it in the morning.
- **Not too many**: at most three offers a week for each person. A counter with an end time does this.
- **Bundle**: "Ravi and 11 others liked your photo", not twelve messages. Wait for a minute and collect.
- **One tap to switch off**, which takes effect at once, also for messages that are already in the queue. So check the setting **again** just before sending.

Somebody who is annoyed switches off everything, also what matters. That is the real damage.

```story
Integration Test Email #1
On the evening of 17 June 2021 many customers of HBO Max received a mail with this subject. Inside was a single sentence, which said that the template was only used for tests. Some thought it was advertising for a new series.
The company explained that an empty test mail had gone to a part of its customers by mistake. And yes, it had been the intern. Thousands of people answered with their own worst mistakes, to comfort the intern.
But no intern should be **able** to do that. A test system must not know real addresses. It should refuse every receiver who is not on a short list of colleagues. And whoever wants to write to more than, say, 1,000 people needs the click of a second person.
Source: BleepingComputer, HBO Max emailed a mysterious integration test | https://www.bleepingcomputer.com/news/technology/hbo-max-emailed-a-mysterious-integration-test-to-all-subscribers/
```

## When things break

**The SMS provider is down.** Have a second one. A circuit breaker notices that the first fails and sends new messages to the second. For an OTP offer another way: a phone call or an e-mail.

**The queue is full.** Look at the age of the oldest message in each queue. Every message has an **end date**: an OTP is worthless after five minutes, and "your food is at the door" after one hour. Workers throw away what is too old.

**The service itself is down.** The sender must not be stopped by it. Nobody should be unable to order because mails do not work. So senders use an outbox or a queue and carry on.

```case
"Your parcel is here", for eleven hours
A courier company sent "your parcel is arriving in 10 minutes". One day the workers stood still from 9 in the morning until 8 in the evening. Then they started again and did their duty: 70,000 people were told at 8 p.m. that a parcel would arrive in ten minutes. It had been lying in their homes since noon. The telephone lines broke down.
A message is only true for a while. Since then each one carries `valid_until`, and the worker checks it first.
```

```think
Q: How do you find out that OTPs arrive too late, before the customers call?
A: Measure the **whole way**, not single machines: the time from "requested" to "delivered", which the provider reports back. Watch the p95, separately for each provider and each mobile network.

Add a business number: how many people **enter** the OTP within two minutes? Normally, say, 85%. If it drops to 50%, something is wrong, even if all systems report "sent".

And send yourself a test OTP every minute to a few real phones on different networks.
```

```think
Q: A user has the app on a phone, a tablet and an old phone in a drawer. Where do you send the push?
A: Store **each device** with its push address and when it was last used. Send to all that were active in the last 30 days or so. The old phone falls out, and its address is deleted when the provider says it is no longer valid.

If the message is opened on one device, tell the others to take it away, or it will be read three times.

For an OTP the SMS goes to the number, which exists only once. That is one of the reasons why SMS is still in use.
```

```quiz
Q: Why do OTPs have their own queue and their own workers?
- [ ] They are longer than other messages
- [x] So that millions of less urgent messages cannot stand in front of them
- [ ] SMS needs another database
Why: Urgency must be separated. In a shared queue, whoever comes first is served first.
Q: The provider answers "accepted". What do you know?
- [ ] The message has been read
- [ ] The message is on the phone
- [x] The provider has taken it over, and nothing more
Why: Delivery is reported later through a webhook, or never.
Q: Where should the decision "this user does not want offers" be made?
- [x] In the notification service, when it is accepted and again just before sending
- [ ] In each of the services that send something
- [ ] On the user's phone
Why: One place, one rule. The second look catches people who have switched it off in the meantime.
Q: A worker finds an OTP that is 20 minutes old. What should it do?
- [ ] Send it at once, it is late already
- [x] Throw it away
- [ ] Put it at the end of the queue
Why: It is no longer valid and would only confuse. Every message needs an end date.
```
