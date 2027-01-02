## The question behind the question

"What happens when you type an address and press Enter?" is asked in almost every company. It is a good question because the answer touches everything: names, networks, security, servers and databases. Here it is once in order.

```diagram
col you:client Your browser
col dns:search DNS ; site:balance Front door of the site
col app:server App server
col db:data Database
you > dns
you > site > app > db
step you dns : You typed a name. Computers need a number, so the browser asks DNS: "Where is calibr8.in?" The answer is an IP address such as `203.0.113.7`.
step you site : The browser opens a **TCP** connection to that address, and both sides agree on a secret with **TLS**. Nobody in between can read what follows.
step you site app : Now the real question is sent: `GET /problems HTTP/2`. The front door passes it to one of the app servers.
step app db : The app server checks who you are and asks the database for the list.
step db app site you : The answer travels back. The browser reads the HTML, finds links to styles, scripts and pictures, and asks for each of them too.
```

## DNS: the phone book of the internet

Nobody remembers numbers, so there are names. Looking up a name goes through several places, and stops at the first one that knows the answer:

1. The browser and the operating system, which remember recent answers.
2. The **resolver** of your internet provider, or a public one such as `8.8.8.8`.
3. If it does not know: the **root** servers ("who knows `.in`?"), the `.in` servers ("who knows `calibr8.in`?"), and the site's own **name server**, which has the final answer.

Every answer carries a **TTL** (time to live): how many seconds it may be remembered. A long TTL means fewer lookups. A short one means you can move the site to another address quickly. Before a planned move, teams lower the TTL a day early.

DNS can also answer differently depending on who asks. A person in Chennai gets the address of the Chennai data centre, a person in London that of London.

## TCP, TLS and why distance matters

Before the first useful byte, the two sides have to greet each other.

| Step | What it is for | Round trips |
|---|---|---|
| TCP handshake | Both sides agree to talk and number their messages | 1 |
| TLS 1.3 handshake | They prove the site's identity and agree on a secret | 1 |
| HTTP request and answer | The actual question | 1 |

One round trip inside Mumbai takes a few milliseconds. From Mumbai to the east coast of America and back takes around 200 ms, because light in a cable needs time. Three round trips are 600 ms before a single letter appears, however fast the server is. No amount of clever code fixes distance. You have to **move closer**, which is what a CDN does, or **ask fewer times**.

**TCP** promises that everything arrives, in order. If a packet is lost, it is sent again. **UDP** sends and forgets. A web page needs TCP. A video call prefers UDP, as a word that arrives two seconds late is of no use.

## HTTP: the language of the web

An HTTP request has a method, a path, headers and sometimes a body.

| Method | Meaning | Safe to repeat? |
|---|---|---|
| `GET` | Give me this | Yes, changes nothing |
| `POST` | Create something, or do something | No, may create two |
| `PUT` | Replace this with that | Yes, the second time changes nothing |
| `PATCH` | Change a part of it | Depends |
| `DELETE` | Remove it | Yes, gone is gone |

An action that can be repeated without doing harm is called **idempotent**. Remember this word. It returns in almost every lesson, because on a network you often do not know whether the first try arrived.

The answer carries a status code. The first digit says who has to act:

- **2xx** it worked. `200` fine, `201` created, `202` accepted and will be done later.
- **3xx** look elsewhere. `301` moved for good, `302` for now, `304` you already have the newest version.
- **4xx** you made a mistake. `400` cannot read it, `401` who are you, `403` you may not, `404` not here, `429` too many requests.
- **5xx** we made a mistake. `500` the code failed, `502` and `504` a server behind us gave no good answer, `503` too busy.

## HTTP/1.1, HTTP/2 and HTTP/3

| Version | What changed | The problem it solved |
|---|---|---|
| HTTP/1.1 | Keeps the connection open between requests | Greeting again for every picture |
| HTTP/2 | Many requests at the same time on one connection | One slow answer blocking the rest |
| HTTP/3 | Runs on QUIC over UDP instead of TCP | One lost packet stopping everything on the line |

HTTP/3 helps most where packets get lost: on a phone in a train. It also survives a change from Wi-Fi to mobile data, because the connection has its own name and does not depend on your address.

## Reverse proxy and API gateway

The "front door" of a site is usually a **reverse proxy** such as Nginx. It stands in front of the app servers, ends the TLS connection, compresses answers, serves static files and passes the rest on.

An **API gateway** is a front door that also knows about your users and services: it checks log-ins, limits how often someone may ask, and sends `/orders` to one service and `/search` to another. Small sites need only the first. Companies with dozens of services want the second, so that each service does not build log-in again.

```story
Six hours without Facebook
On 4 October 2021 a command during routine maintenance cut the links between Facebook's data centres. Their DNS servers were built to step back when they cannot reach the data centres, so they stopped announcing how to find them.
The servers were running. The data was safe. But nobody could find the address any more: for browsers, `facebook.com`, Instagram and WhatsApp did not exist. Even the engineers' own tools depended on the same names, which made the repair slow.
The lesson: DNS is part of your system. Ask of every tool you need in an emergency, "does this still work when the thing it repairs is down?"
Source: Meta Engineering, more details about the October 4 outage | https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
```

## Where the time goes

When a page is slow, split the time before you guess:

- **Before the first byte**: DNS, greetings, and the server's own work.
- **Download**: the size of the answer and the speed of the line.
- **After the download**: the browser building the page, often with megabytes of script.

```think
Q: Your page is fast in the office in Bengaluru and slow for users in Germany. The server needs only 20 ms. What are your first two ideas?
A: The server is not the problem, the distance is. Each round trip costs well over 100 ms.

1. **Serve static files from a CDN**, which has machines in Germany. Pictures, styles and scripts are most of a page.
2. **Cut round trips**: let the CDN end the TLS connection close to the user, keep connections open, and join several small requests into one.

Only if that is not enough do you think about a second data centre in Europe with its own copy of the data, as that is much more work.
```

```think
Q: A shop's app shows "Something went wrong" after pressing Pay. Is it safe to press Pay again?
A: With a plain `POST` nobody can know. The payment may have failed, or it may have worked and only the *answer* got lost.

A good API solves this with an **idempotency key**: the app creates one random ID for this payment and sends it with every try. The server remembers the key and answers the second try with the result of the first. Now pressing twice is safe. You will build this in the payments case study.
```

```quiz
Q: What does DNS give back?
- [ ] The page itself
- [x] The address of a server for a name
- [ ] The password for the site
Why: DNS turns a name into an IP address. Everything else happens after that.
Q: The app server crashed, and the reverse proxy in front of it is fine. Which answer does the user most likely get?
- [ ] 404
- [ ] 301
- [x] 502
Why: The proxy got no good answer from the server behind it. That is a 502, Bad Gateway.
Q: Why does HTTP/3 help a phone in a moving train?
- [x] A lost packet no longer holds up everything else, and the connection survives a change of network
- [ ] It makes pictures smaller
- [ ] It does not need a server
Why: QUIC handles each stream alone, and recognises a connection by its own ID instead of the phone's address.
Q: Which request can be sent twice without any worry?
- [ ] `POST /orders`
- [x] `PUT /users/7/name` with the same name
- [ ] `POST /payments`
Why: Setting a name to the same value again changes nothing. Creating an order twice gives two orders.
```
