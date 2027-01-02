## The task

"Design a chat app like WhatsApp: one-to-one chats, groups, ticks for sent, delivered and read, and messages that wait for people who are offline."

### Questions to ask

| You ask | Answer |
|---|---|
| How large can groups be? | 500 people |
| Text only? | Text and pictures |
| Must history be kept on the server? | Yes, people change phones |
| How quick? | Under half a second when both are online |
| What is the worst thing that can happen? | A message disappears. Or a reply stands before its question |
| Encryption from end to end? | Nice to have, we speak about it at the end |

## The numbers

```calc
people=40000000
write=40 messages sent
read=60 messages received
bytes=200
years=5
```

- 1.6 billion messages a day, 18,500 a second, over **50,000 in the busy hour**.
- 320 GB a day, 600 TB in five years, before copies.
- If a quarter are online at the same time: **10 million open connections**.

The writes are too many for one relational machine, and the connections are a problem of their own.

## Why the phone keeps a line open

Normally a phone asks and the server answers. But Ben's phone does not know that Asha has just written to him. Asking "anything new?" every second would be 10 million questions a second with the answer "no".

So each phone opens one **WebSocket** and leaves it open. Through this line the server can send at any time. Such a line costs hardly any work but some memory. If a server holds 100,000, we need 100 servers for the lines alone.

Now these servers are **not stateless** any more: Ben's line ends at exactly one of them. This is what makes chat interesting.

```story
Two million lines on one machine
At the beginning of 2012 the engineers of WhatsApp wrote a short article with the proud title "1 million is so 2011". A single one of their servers was now holding more than two million open connections. They used FreeBSD and the language Erlang, which was made for telephone exchanges.
The important part is how they got there. It was not one trick. They measured, found the place where the processors waited for each other, removed it, and looked for the next one.
Later they used far fewer connections for each server again, about one million, since people had started to write more. An open line that is silent is cheap. What costs is the talking.
Source: WhatsApp, 1 million is so 2011 | https://blog.whatsapp.com/1-million-is-so-2011
```

## The way of one message

```diagram
col a:client Asha ; b:client Ben
col s1:socket Socket server 3 ; s2:socket Socket server 9
col c:service Chat service
col m:data Messages ; r:cache Who is where ; p:service Push service
a <> s1
b <> s2
s1 > c
c > s2
c > m
c > r
c > p
step a s1 c : Asha sends "Lunch?" through her open line. Socket server 3 passes it to the chat service.
step c m : The service gives the message its number in this chat and **stores it first**. Only now does Asha get her first tick.
step c r : Where is Ben? A table in Redis says: "Ben's line ends at server 9". Each server writes down who is connected to it.
step c s2 b : The message goes to server 9 and through Ben's line to his phone. The phone confirms it, and Asha gets her second tick.
step c p : If Ben has no line, a push notification wakes his phone. The message waits in the database.
```

**The order of the steps matters.** First store, then confirm. If the server dies after storing, the message is safe. If it dies before, Asha has no tick and her phone sends it again.

## Hard part 1: nothing lost, nothing double

Asha's phone sends, the train enters a tunnel, no confirmation comes. Was it stored? The phone cannot know, so it sends again. That is correct, and the server must recognise it.

So the **phone** gives every message a random ID before sending it. The server stores it with a unique key on `chat + client_id`. The second try finds the first and only answers "I have it".

And on the other side: how does Ben get everything he missed during a flight? Each chat counts its messages: 1, 2, 3, and so on. Ben's phone remembers the last number it has.

```steps
server: 41 42 43 44 45 46 / phone: 41 42 _ _ _ _ | | Ben's phone was off. It has messages up to 42.
server: 41 42 *43 *44 *45 *46 / phone: 41 42 _ _ _ _ | | When it is back, it asks: "chat 7, everything after 42".
server: 41 42 43 44 45 46 / phone: 41 42 +43 +44 +45 +46 | | It gets 43 to 46 in one answer. If 44 were missing, it would notice the gap and ask again.
```

So the open line is only the **quick way**. The truth is in the database, and the phone can always catch up. With this idea a lost connection is never a lost message.

## Hard part 2: the right order

Clocks of phones are wrong, sometimes by hours. So the server decides the order, and **only inside one chat**. Nobody needs to know whether a message in another chat came earlier.

All messages of a chat therefore pass through one place that counts. Shard by `chat_id`: then the counter and the messages of a chat are on the same machine, and the most frequent question, "the last 50 of this chat", asks exactly one shard.

**Which database?** Very many small writes, never changed, read by chat and number. This is the strength of a wide-column store such as Cassandra or ScyllaDB: key `chat_id`, sorted by `message_no`. Old messages sink to cheaper disks.

Very old, very busy chats grow too large for one partition. So cut by stretches: `chat_id + month`.

## Hard part 3: groups

Asha writes to a group of 500. Two ways:

- **Store once** in the chat, and tell the members. 1 write and up to 500 deliveries.
- **Store 500 times**, in an inbox for each member. Reading is simple and 500 writes are made for every "OK 👍".

We store once. The delivery to the members is done by a worker from a queue. Only those who are online get it immediately, the others catch up with "everything after 42", just as in a single chat.

With a limit of 500 this is fine. Channels with a million readers are a different product: there, as in the news feed, the readers should fetch.

## Ticks and "online"

**Ticks** are small messages in the other direction. Not for each message: "I have read up to 46" is one number for each person and chat. In a group you get the number of readers by comparing 500 such numbers, and only when somebody opens the details.

**Online** seems harmless and is expensive. Each phone sends a small sign of life every 30 seconds. If nothing comes for a minute, the person counts as offline. But whom do you tell? If a person with 400 contacts goes in and out of a tunnel, that makes 400 messages each time.

So do not tell everybody. Ask for the state **only when a chat is open**, and accept that it is some seconds old. This one decision removes most of the traffic.

## Pictures

A picture does not travel through the chat. The phone uploads it directly to object storage (see the lesson on files) and then sends a normal message with the address, the size and a tiny blurred preview. The other phone shows the preview at once and loads the picture when it is needed.

## End-to-end encryption in short

Only the two phones have the keys. The server passes on locked boxes. This is good for the people, and it changes the design: the server cannot search, cannot show previews and cannot filter. Searching happens on the phone. In a group a message is encrypted once, and its key is passed to each member separately.

If you mention it, also mention its price: whoever loses the phone and the key loses the history, unless there is a protected backup.

## When things break

- **A socket server dies**: 100,000 phones lose their line and come back, all at once. Each waits for a random time first, and the load balancer spreads them. Nothing is lost, as each phone asks for what it has missed.
- **The table "who is where" is wrong**: the message goes to server 9, and Ben is no longer there. No confirmation comes, so a push is sent and he catches up later.
- **A release**: you cannot simply stop a server with 100,000 lines. It tells the phones to look for another one, in small groups over ten minutes.

```case
Good morning, India
Every morning between 7 and 9, millions of good-morning pictures are sent, and on New Year's Eve everything comes within one minute. In one app the servers kept up, but the **push provider** did not: it accepted only a part, and phones woke up to an hour later.
Two changes: when several messages wait for the same phone, only one push is sent ("5 new messages"). And the phone that has been woken fetches **all** chats at once, so the other pushes are no longer needed.
Look at the whole chain. The narrowest part is often not your own.
```

```think
Q: Ben uses the app on a phone and on a laptop. How do you keep both in step?
A: Think of **devices**, not of people. Each device has its own line and its own "last number" for each chat. Ben has two entries in the table "who is where", and a message goes to both.

If he reads on the laptop, "read up to 46" is stored for the **person** and also sent to the phone, which then takes away its notification.

A new device starts with the list of chats and the last 50 messages of each, and loads older ones when somebody scrolls.
```

```think
Q: Asha deletes a message "for everyone" one minute after sending it. Ben has been offline since yesterday. What does he see?
A: If the message were simply removed, Ben's phone would notice a gap in the numbers and ask for it again and again. And a phone that already has it would never learn that it is gone.

So deleting is a **new message**: "number 45 is deleted". The text of 45 is removed on the server, and its place remains. Ben's phone gets 43, 44, the empty 45 and the note, and shows "This message was deleted".

What a phone has already received can only be removed by the app itself. You cannot promise more, and should say so.
```

```quiz
Q: When does Asha get the first tick?
- [ ] When she presses send
- [x] When the server has stored the message
- [ ] When Ben has read it
Why: From then on it cannot be lost. Before that, her phone must be ready to send it again.
Q: How does a phone get messages it has missed?
- [x] It asks for everything after the last number it has
- [ ] The sender sends them again
- [ ] They are lost
Why: The database keeps all of them, and the numbers show exactly what is missing.
Q: What is the best shard key for messages?
- [ ] The sender
- [ ] The day
- [x] The chat
Why: A chat is read and ordered as a whole. By sender, one chat would be spread over many shards.
Q: Ben is not connected to any socket server. What happens to a new message?
- [ ] The server keeps it in its memory until he is back
- [x] It is in the database already, and a push wakes his phone
- [ ] Asha gets an error
Why: Storing comes first. The open line is only the quicker way.
```
