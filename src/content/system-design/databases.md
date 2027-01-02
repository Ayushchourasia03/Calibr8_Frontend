## The question is not "SQL or NoSQL"

It is: **what will you ask this data, and how often?** A library sorts books by subject, because that is how people look for them. A warehouse sorts parcels by lorry. Both are right.

So before naming a product, write down the three or four questions your system asks most. Then look for the database that answers those cheaply.

## Five kinds of database

| Kind | Looks like | Strong at | Examples |
|---|---|---|---|
| Relational | Tables linked by keys | Rules, links between things, any question you think of later | PostgreSQL, MySQL |
| Key-value | A giant hash map | One key, one answer, very fast | Redis, DynamoDB |
| Document | Folders of JSON | Things read and written as a whole | MongoDB |
| Wide-column | Rows grouped by a key and sorted inside | Enormous amounts of writes, "the latest 50 of X" | Cassandra, ScyllaDB |
| Graph | Points and lines | Paths: friends of friends, fraud rings | Neo4j |

And some specialists you will meet: **search engines** (Elasticsearch) for words in text, **time-series** stores for measurements, **warehouses** (BigQuery, ClickHouse) for reports over billions of rows, **vector** stores for "things that are similar".

## Why relational is the right default

**Transactions.** Several changes happen together or not at all. The four letters **ACID** describe what you get:

- **Atomic**: all or nothing. Money never leaves one account without reaching the other.
- **Consistent**: the rules you set always hold, for example "no seat number twice".
- **Isolated**: two people working at the same time do not see each other's half-finished work.
- **Durable**: once it says "saved", it survives a power cut.

**Freedom.** You can ask things nobody planned. "Which students solved 50 problems but no graph problem?" is one query.

**Size.** On one good machine, a relational database handles hundreds of millions of rows and thousands of writes a second. Most companies never grow out of that.

So say in the interview: "I start with PostgreSQL. I would leave it when..." and name the reason.

## When another kind is better

- **Writes beyond one machine**, each of them simple: chat messages, clicks, positions of cars. Wide-column.
- **One key, one answer, in a millisecond**: sessions, baskets, limits. Key-value.
- **Things that look different each time**: a product list with phones, shirts and sofas. Document, or a JSON column in PostgreSQL.
- **Ten steps along links.** Graph.

The price: you usually lose joins, and often transactions across many rows. You must know your questions **before** you store anything, since the data is laid out for them.

## What an index really does

Without an index, "find the user with this e-mail" means reading every row. With 50 million rows that takes seconds. An index is a sorted copy of one column with pointers to the rows, arranged as a wide, flat tree (**B-tree**).

```diagram
col q:client Find meera@x.in
col root:search A to M, N to Z
col l1:search A to H ; l2:search I to M
col r1:data Rows of A to H ; r2:data Row of Meera
q > root
root > l1 > r1
root > l2 > r2
step q root : The search starts at the top page. Is "meera" in the first or the second half?
step root l2 : First half. One page further down the range is much smaller.
step l2 r2 : The last page points at the row itself. Three or four pages are enough for hundreds of millions of rows.
```

Each page holds hundreds of entries, so the tree stays flat. Four reads instead of fifty million.

**Nothing is free.** Every index must be updated on every write. Ten indexes on a table that takes 5,000 writes a second are ten extra jobs per write. Index what you search by, no more.

Three rules that answer most questions in an interview:

1. An index on `(city, price)` helps for "city = Pune" and for "city = Pune, cheapest first". It does not help for "price under 500" alone, like a phone book sorted by surname does not help with first names.
2. An index helps when it leaves **few** rows. On a column with only "yes" and "no" it rarely does.
3. `LIKE 'ram%'` can use an index, `LIKE '%ram'` cannot.

## Two ways to store on disk

| | B-tree | LSM tree |
|---|---|---|
| A write | Finds its place and changes it | Is noted in memory and a log, and sorted into files later |
| Strong at | Reading, changing | Writing very much |
| Weak at | Very many scattered writes | Reading may have to look into several files |
| Found in | PostgreSQL, MySQL | Cassandra, RocksDB, ScyllaDB |

You need not build either. But "we write far more than we read, so a store based on LSM trees fits" is a strong sentence.

## Normal form, and when to break it

**Normalised** data stores each fact once. A customer's address lives in one row, orders point at it. Change it once and it is right everywhere.

**Denormalised** data stores a fact again where it is read. The list of posts holds the author's name too, so showing it needs no join. Reads get faster, and a changed name must be repaired in many places.

Start normalised. Copy on purpose, for a question that you have measured to be slow, and write down how the copies are kept right.

Some copies are not even a compromise. An **invoice must** keep the address and price of the day it was written.

```story
Discord and the busiest channel
Discord stores chat messages by channel and by stretches of time. In a small group this is perfect. In a channel with hundreds of thousands of members, everyone reads the same piece at the same moment, and the machine holding it slows down, together with everything else it holds. This is a **hot partition**.
By 2022 they ran 177 Cassandra machines with trillions of messages. They moved to ScyllaDB, which works the same way but is written in C++, and were able to do the job with 72 machines.
Just as important was a small service in front of the database: if a thousand people ask for the same message at the same time, it asks the database **once** and gives the answer to all. A new database alone would not have cured a hot partition.
Source: Discord, how Discord stores trillions of messages | https://discord.com/blog/how-discord-stores-trillions-of-messages
```

```case
The query that became slow by itself
"The list of open orders" took 5 ms in the first year and 4 seconds in the third. Nobody had changed the code.
The table had grown from 10,000 to 30 million rows, and the query read all of them to find the 200 that were open. In the first year, reading everything was quick enough to hide the mistake.
One index on the open orders brought it back to 5 ms. Test with the amount of data you will have in three years, not with the twenty rows on your laptop.
```

```think
Q: For each of these, which kind of database comes first to mind, and why? (a) exam marks, (b) who is online now, (c) positions of 2 lakh buses every 5 seconds, (d) orders of a shop.
A: **(a) Relational.** Small, full of links between student, subject and exam, and must be right.

**(b) Key-value, in memory.** One key per user with an end time of 60 seconds. If it is lost, it is back a minute later.

**(c) Wide-column or time-series.** 40,000 writes a second, always new rows, read as "the last hour of bus 17". The latest position alone also goes into a key-value store.

**(d) Relational.** Money, stock and payment change together, so transactions are worth more than anything else.
```

```think
Q: A candidate says: "I use MongoDB because SQL does not scale." How would you answer?
A: Two things are wrong with it. Relational databases do scale: bigger machines, read copies, and sharding, and very large companies run on MySQL and PostgreSQL. And a document store does not scale by magic either, it also needs a good shard key.

A good reason sounds different: "Each product is read as one piece and has different fields, we never join products with each other, and we expect more writes than one machine can take."
```

```quiz
Q: You need to book a seat, take a payment note and reduce a counter, all or nothing. What is the natural choice?
- [x] A relational database with a transaction
- [ ] A key-value store
- [ ] A search engine
Why: Atomic changes over several rows are exactly what transactions are for.
Q: There is an index on `(city, age)`. Which search can use it well?
- [ ] Everyone who is 25
- [x] Everyone in Pune who is 25
- [ ] Everyone whose name ends in "an"
Why: The index is sorted by city first. Without a city, it is a phone book searched by first name.
Q: Why not put an index on every column?
- [ ] Databases allow only one
- [ ] Reads would get slower
- [x] Every write has to update all of them
Why: Each index is a second copy that must be kept right. You pay on every insert and change.
Q: An invoice stores the customer's address although it is also in the customers table. Is that a mistake?
- [ ] Yes, each fact may exist only once
- [x] No, the invoice records what was true on that day
- [ ] Yes, because it uses more disk space
Why: If the customer moves, old invoices must not change. It is a different fact that looks the same.
```
