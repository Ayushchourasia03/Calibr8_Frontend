## One kitchen or a food court?

A small restaurant has one kitchen. The cooks talk across the table, share the knives and can help each other out. A food court has twelve kitchens with their own staff, rent and electricity. One can burn down and the others go on selling. But if you want rice from one and curry from another, you walk.

A **monolith** is the single kitchen: one program, one release, one database. **Microservices** are the food court: many small programs, each with its own data, talking over the network.

Neither is modern or old-fashioned. They fit different sizes of **team**.

## What you gain and what you pay

| | Monolith | Microservices |
|---|---|---|
| Calling another part | A function call, nanoseconds | A network call, milliseconds, and it can fail |
| Changing two parts together | One commit | Two releases in the right order |
| Transactions | Built in | Sagas |
| Finding a mistake | One log, one debugger | Traces over ten services |
| Releasing | All together | Each team when it likes |
| Scaling | All of it | Only the part that needs it |
| When one part crashes | Possibly all of it | Possibly only that part |

Read the table again and notice what is **not** in it: microservices are not faster. Each request gets slower by the network calls. What they give you is **independence** for many teams.

**The sentence to remember:** split because people stand in each other's way, or because one part has completely different needs, and not because it looks professional.

## The middle way: a modular monolith

One program, but inside there are clear walls. Orders may not read the tables of payments. It must ask through a small, agreed interface, exactly as if payments were a service.

You keep simple releases and transactions. And if payments must really become a service one day, the cut is already there. For most companies with fewer than about fifty engineers this is the best answer, and saying so in an interview shows judgement.

## Where to cut

Cut along the **business**, not along the technology.

- **Good**: catalogue, orders, payments, delivery. Each has its own words, rules and data.
- **Bad**: "the database service", "the validation service". Then every new button needs changes everywhere.

Three tests for a good cut:

1. Can the team release without asking another team?
2. Does one service own each piece of data, with nobody else writing to it?
3. Can the service do something useful when its neighbours are down?

If two services are always changed together, they are one service with a cable in the middle.

## One service, one database

```diagram
col a:service Orders ; b:service Delivery
col d:data Shared tables ; o:data Orders data ; l:data Delivery data
a > d
b > d
a > o
b > l
a ~> b
new a b d -a>b : Two services, one database. It looks practical: delivery simply reads the orders table.
new o l -d a>b : Separate data. Delivery learns about a new order through an event, and keeps the three fields it needs in its own table.
```

With shared tables, the orders team renames a column and delivery breaks at night. The services are separate on paper and chained together in reality. This is called a **distributed monolith**, and it has the disadvantages of both worlds.

With separate data, each team can change its tables freely. The price: some data exists twice and may be a second old.

## Talk or announce

- **Ask and wait** (REST, gRPC): "What does item 42 cost?" Use it when you need the answer now. But each link of such a chain lowers availability and adds time.
- **Announce** (events): "Order 812 was paid." Whoever cares reacts. The sender does not know the listeners and does not wait for them.

A good habit: **questions** are asked directly, **news** is announced. If one request runs through six services that wait for each other, think again about the cuts.

## What you need before you split

Microservices need things that a monolith does not:

- Automatic tests and releases for each service.
- One place where the logs, metrics and traces of all services arrive.
- **Service discovery**: how does orders find the three running copies of payments?
- Timeouts, retries and circuit breakers on every call.
- An API gateway at the entrance, so log-in and limits are not built twelve times.
- People who get up when one of them fails.

Containers (Docker) pack a service with all it needs, and Kubernetes starts them, spreads them over machines and replaces broken ones. They make it possible. They do not make it simple.

## Inside a service: keep the core clean

Whatever the size, one idea keeps code healthy: the **business rules** in the middle know nothing about the outside. "An order over 500 rupees has free delivery" should not care whether orders come over HTTP or from a queue, or which database stores them.

The core describes what it needs as an interface ("something that can store orders", a **port**). Small **adapters** outside connect it with PostgreSQL or Kafka. This is called **hexagonal architecture** or ports and adapters. The daily benefit: you can test the rules without any database, in milliseconds.

## Moving from one to many without stopping

Rewriting everything at once nearly always fails: for two years nothing new appears, and the old system keeps changing meanwhile. The better way is named after the strangler fig, a plant that slowly grows around a tree.

```diagram
col u:client Users
col g:balance Gateway
col m:server Old monolith ; n:service New payments
col d:data Old database ; p:data Payments data
u > g
g > m > d
g > n > p
new u g m d : A gateway is placed in front of the old program. Nothing changes for the users.
new n p : Payments is rebuilt as a service with its own data. First it only watches and its results are compared with the old ones.
new g : The gateway sends 1% of the payments to the new service, then 10%, then all. If something goes wrong, one switch brings back the old way.
```

Then the next part follows. Some parts may stay in the old program for ever, and that is fine.

```case
Forty services and nine people
A start-up with nine engineers had forty services, because "we want to scale". Starting everything on a laptop took 40 minutes. A new field on the order form needed changes in seven places. Most of the week went into keeping the machinery alive.
They put 36 of them back into one program with clear modules. Four remained apart, each with a real reason: video processing needs special machines, payments has strict rules and its own audits, and so on.
Releases went from two a week to ten a day. Joining services is not a defeat.
```

```case
The price list that stopped the shop
Orders asked the price service for each item in the basket, one after the other. With 30 items that made 30 network calls of 20 ms: 600 ms only for prices. And when the price service was restarted, no one could buy.
Two changes: one call that asks for all items at once, and events "price changed", so that orders keeps its own copy of the prices. Now a restart of the price service goes unnoticed.
The checkout still writes the price it has used into the order. It must be possible to explain later where a number came from.
```

```think
Q: The interviewer asks: "Design an app for booking sports courts in one city. Would you use microservices?" What do you say?
A: "No. One city means perhaps a few thousand bookings a day, and a team of three or four. I would build **one program** with modules for courts, bookings, payments and users, one PostgreSQL database, and a queue for mails and reminders.

Booking and payment note can then share a transaction, which is the hardest part of this problem.

I would think of splitting when several teams block each other, or when one part needs something special, for example live video from the courts."
```

```think
Q: Two services need the same piece of code: working out the tax. A shared library, a service of its own, or copy it?
A: **A library** is good if the rule changes rarely. But a change only works when all services have taken the new version, and for a while two different taxes are in use.

**A service** has one truth, and every order now depends on it: slower, and if it is down, nobody can order.

**A copy** is fine for three lines, and dangerous for law.

For tax, many choose the library plus the rates as **data** that all services load from one place with a date "valid from". The rule stays the same, only the numbers change, at the same minute everywhere.
```

```quiz
Q: What is the best reason to split a monolith?
- [ ] Function calls are too slow
- [x] Several teams keep blocking each other's releases
- [ ] Large companies do it
Why: Independence of teams is what services really give. Network calls make things slower, not faster.
Q: Two services read and write the same tables. What is this?
- [x] A distributed monolith
- [ ] A good way to save money
- [ ] Event-driven architecture
Why: They look separate, but neither can change its data without breaking the other.
Q: Delivery must know when an order was paid. What fits best?
- [ ] Delivery asks the order service every second for each order
- [ ] Delivery reads the tables of the order service
- [x] The order service announces "order paid", and delivery listens
Why: It is news, not a question. The sender need not know who is interested.
Q: How do you replace an old system with little risk?
- [ ] Rewrite everything and switch on a Sunday
- [x] Move one part at a time behind a gateway, with a way back
- [ ] Copy the database and delete the old program
Why: Small steps show mistakes early and can be undone.
```
