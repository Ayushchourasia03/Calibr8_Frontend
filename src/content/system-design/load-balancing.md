## One address, many servers

A bank branch with five counters needs somebody at the entrance who says "counter three, please". Without that person, everybody stands at counter one, because it is nearest to the door.

A **load balancer** is that person. Users know a single address. Behind it stand as many servers as you like, and users never notice when one is added, updated or broken.

```diagram
col u:client Users
col lb:balance Load balancer
col a:server App 1 ; b:server App 2 ; c:server App 3
col s:cache Session store ; d:data Database
u > lb
lb > a
lb > b
lb > c
a > s
b > s
b > d
c > d
step u lb : Every user talks to one address, that of the load balancer.
step lb a s : The first request goes to App 1. It reads the session from the shared store, not from its own memory.
step lb b d : The next one goes to App 2, which can do exactly the same work.
step lb c : App 3 stops answering its health check. The balancer leaves it out within seconds, and nobody sees an error page.
```

It does three jobs: it **shares the work**, it **hides failures**, and it gives you one place for **TLS**, limits and logs.

## Who gets the next request?

| Method | How it chooses | Good when |
|---|---|---|
| Round robin | One after the other | Servers are equal, requests are short |
| Weighted round robin | Stronger servers get more turns | Old and new machines are mixed |
| Least connections | The server with the fewest open requests | Some requests take much longer |
| Least response time | The one that answers fastest now | Servers differ in speed from hour to hour |
| Hash of the address or key | The same key always goes to the same server | That server keeps something for the key |
| Two random choices | Pick two at random, take the less busy | Very many servers |

Round robin looks fair, and often is not. Imagine every third request is a heavy report and there are three servers. One of them gets all the reports.

```steps
App1: 1 1 1 / App2: 1 1 1 / App3: *9 *9 *9 | | **Round robin** with every third request heavy. App 3 gets all the heavy ones and has work for 27 seconds, the others for 3.
App1: 1 1 1 1 +9 / App2: +9 / App3: *9 | | **Least connections** looks at who is still busy. The short requests flow to the free server and the heavy ones spread out.
```

Why would "two random choices" be enough? Asking a thousand servers how busy they are takes too long, and if all balancers send to the single least busy one, they bury it together. Comparing only two gives almost the same result for almost no effort.

## Is it alive? Health checks

Every few seconds the balancer asks each server a small question, often `GET /healthz`. Three wrong answers in a row, and it gets no more traffic. A few right ones, and it is back.

What should the check test? Here hides a famous trap.

- **Too shallow**: "the program is running" is true even when it cannot answer anything.
- **Too deep**: the check also asks the database. Now the database hiccups for five seconds, **all** servers report ill, the balancer removes all of them, and a small problem has become a full outage.

A good check tests what this server alone is responsible for. If every server fails at the same time, a good balancer stops believing the checks and sends traffic to all of them.

## Layer 4 and layer 7

| | Layer 4 | Layer 7 |
|---|---|---|
| Sees | Addresses and ports | The whole HTTP request |
| Can decide by | Connection | Path, header, cookie, user |
| Work per request | Very little | More, it must read and decrypt |
| Use for | Millions of connections, databases, games | Websites and APIs |

With layer 7 you can send `/images` to one group and `/api/payments` to another, or 1% of users to a new version. Large systems use both: a layer 4 balancer in front spreads connections over several layer 7 balancers.

## The balancer must not be the weak spot

If everything goes through one box, that box can stop everything. Two ways out:

- **A pair.** One works, one watches. When the first goes silent, the second takes over its address.
- **Several, all working.** DNS gives out more than one address, or the same address is announced from many places, and the network leads each user to the nearest one. This is called **anycast**.

In the cloud you rent a balancer that already works this way. In the interview still say it: "the load balancer is a managed one in two zones, so it is not a single point of failure".

## Growing and shrinking by itself

Stateless servers behind a balancer allow **autoscaling**: when the average processor load is over 60% for three minutes, add two servers. When it is under 30% for twenty minutes, remove one.

Three details that people learn the hard way:

1. **Starting takes time.** If a server needs four minutes until it is ready, it arrives after the rush. Before a known event, scale up early.
2. **Slow start.** A new server has cold caches. Give it a small share first.
3. **Draining.** Before removing a server, stop sending new requests and let it finish the open ones.

```story
Cricket grows faster than servers start
In the semi-final of the 2019 World Cup, India against New Zealand, Hotstar reached 25.3 million viewers at the same moment. Within 43 minutes the number had climbed from 14.8 to 25.3 million, and it was highest around the run-out of M. S. Dhoni.
Think what that means for autoscaling. About ten million people joined in less than an hour, a few hundred thousand every minute. A rule that waits until the processors are busy is too late.
For events like this, capacity is prepared before the match, and the plan also covers the other direction: when a wicket falls and everybody presses Back, the home page gets the whole crowd in one second.
Source: Business Insider India, Hotstar's viewers during the semi-final | https://www.businessinsider.in/india-vs-new-zealand-world-cup-semifinal-hotstar-viewership-data/amp_articleshow/70161643.cms
```

## Sticky sessions: a loan with interest

Some old applications keep the user's basket in the memory of one server. Then the balancer must always send this user to the same one. It works, and you pay for it later: load is uneven, a server cannot be removed without losing baskets, and a crash logs out everyone on it.

Pay the loan back early: move the session to a shared store such as Redis, or put it into a signed token that the user carries.

```case
One server was always at 100%
A company used "hash of the user's address" to choose the server. In the office tests it was perfectly even. In production one server of ten burned at 100%.
The reason: a college with 9,000 students reached the internet through a single address. For the balancer, they were one very busy user.
They changed to least connections, and the load was even within a minute. Hash by address only when you really need the same server again, and remember that one address can be a whole city on mobile data.
```

```think
Q: You release a new version that needs 90 seconds to warm up. During every release, users see errors for a minute. What do you change?
A: The balancer sends traffic before the server is ready. Separate two questions:

- **Is it alive?** If not, restart it.
- **Is it ready?** If not, leave it running and do not send traffic yet.

The new server answers "not ready" until its caches are filled and its connections are open. Also replace servers a few at a time, and drain the old ones first. Then nobody notices a release.
```

```think
Q: You have 10 servers at 70% load. Three of them fail. What happens next?
A: The same work lands on 7 servers: 10 × 70 ÷ 7 = 100%. They slow down, health checks time out, the next one is removed, and the remaining six get even more. Within minutes everything is gone. This is a **cascading failure**.

Plan for it. If you want to survive the loss of one of three zones, run at no more than about two thirds of what you can carry. And when it still gets too much, refuse some requests quickly (`503`) instead of answering all of them too late.
```

```quiz
Q: Some requests take 20 ms, others 20 seconds. Which method shares the work best?
- [ ] Round robin
- [x] Least connections
- [ ] Hash of the address
Why: It looks at who is still busy. Round robin counts requests and does not see that one of them is a thousand times longer.
Q: All servers fail the health check at the same moment, because the check asks the database. What was the mistake?
- [x] The check tests something that removing a server cannot repair
- [ ] The check runs too often
- [ ] There are too few servers
Why: The database had the problem. Taking all app servers out turned a slow site into no site.
Q: You want to send `/search` and `/pay` to different groups of servers. What do you need?
- [ ] A layer 4 balancer
- [ ] Two domain names, nothing else works
- [x] A layer 7 balancer
Why: Only layer 7 reads the HTTP request and knows the path.
Q: Why should sessions not live in the memory of an app server?
- [ ] Memory is too slow
- [x] Any server must be able to answer any request, and servers come and go
- [ ] Sessions are too large
Why: With shared sessions you can add, remove and lose servers without logging anyone out.
```
