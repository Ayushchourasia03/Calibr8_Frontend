## An API is a promise

When you build a plug, you can change everything behind the socket, but not the shape of the holes. An **API** is that shape: the questions others may ask your system and the answers they can rely on. Code behind it can change every day. The promise cannot, since there are phones out there with an app that nobody has updated for two years.

In an interview, writing down four or five endpoints is the quickest way to show that you understood the task.

## REST: things and verbs

REST thinks in **things** (resources) with an address, and uses the HTTP methods as verbs.

| Task | Request | Answer |
|---|---|---|
| List the problems | `GET /problems?topic=array` | `200` and a page of them |
| One problem | `GET /problems/42` | `200`, or `404` |
| Hand in a solution | `POST /problems/42/submissions` | `202` and the address of the result |
| Change my name | `PATCH /me` | `200` |
| Remove a note | `DELETE /notes/7` | `204` |

Habits that interviewers like to see:

- Nouns in the path, not verbs: `POST /orders`, not `/createOrder`.
- The user comes from the log-in, never from the body. With `{"user_id": 7}` in the body, anyone can be user 7.
- Errors have one shape with a code for programs and a sentence for people.
- A version from the first day: `/v1/...`. Add fields freely, never change the meaning of an old one.

## REST, GraphQL or gRPC?

| | REST | GraphQL | gRPC |
|---|---|---|---|
| Idea | One address per thing | One address, the client writes what it wants | Call a function on another machine |
| Strong at | Simple, and caches understand it | Screens that need bits of many things | Speed between your own services |
| Weak at | Many small requests for one screen | Caching, and limiting expensive questions | Browsers, and reading it by eye |
| Use for | Public APIs, most apps | Large apps with many kinds of screens | Service to service |

Many companies use two of them: REST or GraphQL for the outside, gRPC inside.

## Pages: do not count, continue

A list of a million things is given out in pages. The simple way is `?page=5000`, which becomes `OFFSET 100000` in SQL: the database reads 100,000 rows and throws them away. Page 5,000 is slow, and if something new is added while you read, you see an entry twice.

Better is a **cursor**: "give me 20 after this one".

```steps
rows: *90 *88 *85 81 77 74 | | `GET /posts?limit=3` gives 90, 88 and 85, and a cursor that says "after 85".
rows: 93 ~90 ~88 ~85 81 77 74 | | While you read, someone adds post 93. Counting would now show 85 a second time on page two.
rows: 93 ~90 ~88 ~85 *81 *77 *74 | | `GET /posts?limit=3&after=85` continues exactly where you stopped. With an index it is as quick on page 5,000 as on page one.
```

The price: you cannot jump to page 312. For a feed nobody wants to. For a table in an office tool, pages with numbers are fine.

## Do not do it twice

The network breaks after you pressed Pay. Did it work? Let the app send an **idempotency key**, a random ID made once for this payment:

`POST /payments` with the header `Idempotency-Key: 8f3a...`

The server stores the key with the result. If the same key comes again, it returns the stored result instead of paying again. Use this for everything that creates or moves something valuable.

## Who are you, and what may you do?

Two different questions: **authentication** (who are you?) and **authorisation** (may you do this?). Most serious leaks come from forgetting the second: `GET /orders/1002` shows somebody else's order, because the server only checked that *someone* is logged in.

| | Session | Signed token (JWT) |
|---|---|---|
| The client holds | A random number | The facts themselves, with a signature |
| The server must | Look the number up each time | Only check the signature |
| Log out at once | Easy: delete the session | Hard: valid until it expires |
| Good for | Websites | Many services that must not all ask one place |

The usual mix: a token that lives 15 minutes, and a long one that can be taken back and is only used to get a new short one.

**OAuth** is the "Sign in with Google" way: the other side confirms who you are, and your site never sees the password.

Two more rules. Passwords are stored only as a slow hash with salt (bcrypt, Argon2), so a stolen table is of little use. And for websites, the log-in belongs in a cookie marked `HttpOnly`, so no script on the page can read it.

## When the server has something to say

HTTP works by asking. What if the news is on the server: a chat message, a driver's position, a score?

```diagram
col p:client Phone
col a:server Ask again ; b:server Long wait ; c:socket Open line
col d:data Events
p > a
p > b
p <> c
a > d
b > d
d ~> c
step p a d : **Polling.** "Anything new?" every five seconds. Simple, and nearly all answers are "no".
step p b d : **Long polling.** The server keeps the question open until something happens, or for 30 seconds. Fewer empty answers, still one request per message.
step d c p : **An open line.** With WebSocket both sides can talk at any time. With SSE (server-sent events) only the server talks.
```

| | Polling | SSE | WebSocket |
|---|---|---|---|
| Direction | Client asks | Server to client | Both |
| Delay | Up to the interval | None | None |
| Cost | Many empty requests | One open connection | One open connection, special servers |
| For | A build that takes minutes | Scores, notifications, progress | Chat, games, drawing together |

A common mistake is to use WebSockets for everything. For "tell me when my report is ready", polling every three seconds is fine and there is nothing that can break.

Open lines have a price: the server must remember who is connected where. If Asha's line ends at server 3 and Ben's at server 9, a message has to find its way between them. The chat case study is about exactly that.

```case
The address that showed every bill
A telephone company let customers open their bill at `/bill?id=48213`. A curious customer typed 48214 and saw the name, address and calls of a stranger. He wrote a small loop and had 90,000 bills in an evening.
There was no hacking. The server checked that he was logged in, and never whether this bill was **his**.
Long random IDs make guessing harder but are not the cure. The cure is one condition in every query: `WHERE id = ? AND customer_id = ?`, with the customer taken from the log-in.
```

```think
Q: The start screen of a food app needs your name, your last order, offers near you and 20 restaurants. With REST that is five requests. What can you do?
A: On a slow phone network five requests one after the other can take two seconds.

- **Send them at the same time** instead of one after the other. HTTP/2 makes that cheap. Often this is enough.
- **One address for the screen**: `GET /home` collects everything on the server, where the services are a millisecond apart. This is called a *backend for frontend*.
- **GraphQL**, if there are many such screens that all differ.

Also send the quick parts first. The list of restaurants can appear while the offers are still loading.
```

```think
Q: Your API is used by 2,000 other companies. You want to rename the field `name` to `full_name`. How?
A: Not by renaming it. Their programs would break tonight.

1. **Add** `full_name` and keep `name`. Both are sent.
2. Tell everybody, mark `name` as old in the documentation, and give a date, for example in a year.
3. **Measure** who still uses the old version, and write to them.
4. Only then remove it, in a new version `/v2`.

Adding is safe, removing and renaming are not.
```

```quiz
Q: Why is `OFFSET 100000` slow?
- [ ] The network is slow for large numbers
- [x] The database reads the 100,000 rows before it throws them away
- [ ] Offsets cannot use memory
Why: A cursor uses the index to jump directly to the right place.
Q: Live cricket scores should appear on a web page. People only watch. What fits best?
- [x] Server-sent events
- [ ] A WebSocket, as it is the newest
- [ ] Reloading the page every second
Why: Only the server has something to say. SSE is plain HTTP and reconnects by itself.
Q: `GET /orders/1002` shows the order of a stranger to a logged-in user. What is missing?
- [ ] Authentication
- [ ] Encryption
- [x] Authorisation
Why: The server knows who it is, and did not ask whether this order belongs to them.
Q: What is an idempotency key for?
- [ ] It encrypts the payment
- [x] The same request can be sent again without being carried out twice
- [ ] It makes the request faster
Why: The server recognises the key and repeats the first answer.
```
