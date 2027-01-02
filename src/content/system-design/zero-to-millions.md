## One laptop, fifty friends

Two students build **NoteShare**, a site where people upload their class notes. It runs on one rented server. The web server, the code, the database and the uploaded files are all on that machine.

This is the right way to start. It costs little, it is easy to understand, and nobody knows yet whether people want it. We will now let it grow and add a part **only when something hurts**. At every step ask two questions: what is the bottleneck now, and what does the new part cost us?

```diagram
col users:client Students
col lb:balance Load balancer ; cdn:cdn CDN
col a1:server App server 1 ; a2:server App server 2 ; files:files File storage
col cache:cache Cache ; db:data Main database ; copy:data Read copies
users > a1 > db
users > lb > a1
lb > a2 > db
a1 > cache
a2 > copy
users > cdn > files
db ~> copy
new users a1 : **50 users.** Everything lives on one server. When it stops, the site stops, and that is fine for now.
new db : **1,000 users.** The database moves to its own machine. Now each can get the memory it needs, and a busy web server no longer slows down every query.
new lb a2 -users>a1 : **10,000 users.** Exams begin and one server is too slow. A load balancer spreads the visitors over two. If one dies, the other carries on.
new copy : **1 lakh users.** People read notes a hundred times for each upload. Copies of the database answer the reads, the main one keeps the writes.
new cache : **5 lakh users.** The same 200 popular notes are asked for again and again. A cache keeps them in memory, and the database can breathe.
new cdn files : **10 lakh users.** PDFs fill the disks and the network. They move to file storage, and a CDN serves them from a city near the reader.
```

## Scale up or scale out?

When one server is too slow there are two ways forward.

| | Scale up (vertical) | Scale out (horizontal) |
|---|---|---|
| You do | Buy a bigger machine | Add more machines |
| Code changes | None | The servers must not depend on their own memory |
| When one dies | Everything stops | The others carry on |
| Limit | The biggest machine there is, and its price | Very high |
| Good for | The start, and databases | App servers |

Scaling up is not silly. A single large machine can serve more people than most start-ups will ever have. But it remains **one** machine: a single point of failure.

## The memory that must move out: stateless servers

With two servers a strange bug appears. Asha logs in, and server 1 remembers her in its own memory. Her next click goes to server 2, which has never heard of her and shows the log-in page again.

The cure: a server must not keep anything that the next request needs. Sessions go to a shared store such as Redis, uploads go to file storage, facts go to the database. Such a server is called **stateless**. Any server can answer any request, so you can add ten in the morning and remove nine at night.

There is a shortcut called **sticky sessions**: the load balancer always sends Asha to the same server. It works until that server dies, and then everyone on it is logged out at once. Use it as a bridge, not as a plan.

## Slow work leaves the line

NoteShare now makes a preview picture of every PDF. That takes eight seconds. The student stares at a spinner, and the server that is busy drawing cannot answer anybody else.

The upload does not have to wait for the preview. The server saves the file, puts a note into a **queue** ("make a preview for file 812"), and answers at once. Separate **workers** take the notes and do the slow part.

```diagram
col u:client Student
col app:server App server
col q:queue Queue ; files:files File storage
col w:worker Preview workers
u > app
app ~> q ~> w
app > files
w > files
step u app : Asha uploads a PDF of 40 pages.
step app files : The server stores the file. This is the part that must not fail.
step app q : It writes one short message: "preview for file 812", and answers Asha. She waited half a second.
step q w files : A worker takes the message, makes the picture and stores it. If a thousand uploads arrive, the line gets longer, but the site stays fast.
```

If the line gets too long, add workers. They can be added and removed without touching the site.

## When the main database is full

Copies help with reads. They do nothing for **writes**: every copy must still take every write. With 1 crore users, the main database is the bottleneck again.

Before splitting it, do the cheap things: find missing indexes, move old rows away, take big text out of hot tables, put more into the cache. Only then **shard**: cut the data into pieces, for example by user, and give each piece to another database. Sharding solves the problem and brings new ones, like "how do I list the best notes of all users?" It has a lesson of its own.

## A second city

One data centre can lose power. A second one in another city gives two things: people get answers from the nearer one, and if one is gone, the other takes over.

The servers are easy to copy. The data is hard. If Asha uploads in Mumbai and her friend in Delhi looks a second later, is it there? Choosing what may be a little old, and what may not, is the real work. See the lessons on copies and on consistency.

## Nobody can watch forty machines

Somewhere on this path, people stop being able to look at machines one by one. Three habits become parts of the system:

- **Logs and metrics** in one place, so a question can be answered without logging in anywhere.
- **Automatic releases** that replace a few servers at a time and go back when errors rise.
- **Automatic repair**: a server that fails its health check is removed and a new one is started.

## The whole path on one page

| What hurts | What you add | What it costs |
|---|---|---|
| App and database fight for memory | A database machine | One network hop |
| One server is too slow or dies | Load balancer and a second server | Servers must be stateless |
| Too many reads | Read copies | Copies may be a little old |
| The same reads again and again | A cache | Old data, one more thing to run |
| Big files | File storage and a CDN | Files must be replaced carefully |
| Slow work blocks people | A queue and workers | Results come later |
| Too many writes | Sharding | Joins and totals get hard |
| A whole city fails | A second data centre | Data must be kept in step |

Learn the left column, not the right one. In an interview the right order of reasons is worth more than the biggest drawing.

```case
The start-up that began with forty services
Two founders had read how large companies work. For an app with no users they built forty small services, three databases, Kafka and two data centres. Every new button needed changes in six places. After eight months the money was gone, and the app had 300 users, which one cheap server could have carried in its sleep.
A design is not good because it is big. It is good when it fits the load of this year and can grow to that of the next. Say so in the interview too: "At this size, one server and one database are enough. I would change that when..."
```

```think
Q: NoteShare has two app servers, a load balancer and one database. Which parts can still stop the whole site?
A: **The database**: there is only one. A copy that can take over removes this.

**The load balancer** itself. People often forget it. Real set-ups run two, and the second takes over the address when the first stops. Cloud load balancers do this for you.

Also the things outside the drawing: the one data centre, the DNS entry, an expired certificate, and a release that breaks every server at the same time.
```

```think
Q: The site is slow. A friend says "add more app servers". How do you find out whether that helps?
A: Look at where the time goes first. If the app servers sit at 20% and the database at 100%, more app servers make it **worse**: they send even more queries to the part that is already drowning.

Find the busiest part, fix that one, and measure again. There is always a next bottleneck.
```

```quiz
Q: NoteShare added a second app server, and now people are logged out at random. Why?
- [ ] The load balancer deletes cookies
- [x] Sessions are kept in the memory of a single server
- [ ] The database is too slow
Why: The next request may reach the other server, which does not know the session. Move sessions to a shared store.
Q: Reads are fast, but writes have reached the limit of the main database. What does another read copy do?
- [x] Nothing for the writes, as every copy must take all of them too
- [ ] It halves the number of writes
- [ ] It doubles the write speed
Why: Copies share out reads only. Writes need a bigger machine, fewer writes, or sharding.
Q: Why is the preview picture made by a worker and not during the upload?
- [ ] Workers draw nicer pictures
- [ ] The database cannot store pictures
- [x] The student gets an answer at once, and a rush only makes the line longer
Why: A queue takes slow work out of the request, so many uploads do not block the site.
Q: An app has 300 users a day. What is the best first design?
- [ ] Two data centres with sharded databases
- [x] One server, one database and good backups
- [ ] Forty services with a queue between each
Why: It carries the load many times over, and every part you leave out is a part that cannot break.
```
