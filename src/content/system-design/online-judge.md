## The task

"Design a site on which students send in programs, and the site runs them against hidden tests and says whether they are right."

You use one each time you press Submit on this site. So you know the product, which is a good start. What is special: our service **runs code written by strangers**, and during a contest all of them press the button at the same time.

### Questions to ask

| You ask | Answer |
|---|---|
| Which languages? | Python, C++, Java |
| How quickly must the answer come? | In 5 seconds, in a contest in 15 |
| How many tests? | 20 to 100 for each problem |
| How large is a contest? | 20,000 people, 2 hours |
| What is the worst that can happen? | Somebody's program breaks out. Then: a wrong verdict |

## The numbers

Normal days: 2 lakh submissions, 2 to 3 a second. Each needs perhaps 3 seconds of processor time, compiling included. So about 7 to 10 processor cores are busy.

Contest: 20,000 people, and in the last ten minutes each sends two: 40,000 in 600 seconds are 67 a second. Times 3 seconds: **200 cores**.

Thinking in **seconds of processor time** is the key here. Requests are few. Each is heavy.

## The design

```diagram
col u:client Student
col a:server API
col d:data Submissions ; q:queue Jobs
col w:lock Workers ; r:socket Live results
col t:files Tests
u > a
a > d
a ~> q
q ~> w
w > t
w > d
w ~> r
step u a d : The code arrives. It is saved with the state "waiting" and gets a number. The student sees "in the queue" at once.
step a q w : Number 812 goes into the queue. Any free worker takes it.
step w t : The worker fetches the tests. It keeps them on its disk, as the same problem will come again.
step w d : It compiles, runs the tests in a closed box, compares the output and stores the verdict.
step w r : The browser hears about it through an open line, or simply asks every second.
```

Why not run it directly in the API? A program may take 10 seconds and eat all memory. With a queue, a rush makes the line longer and **does not break the site**. And the machines that run foreign code are separate from those that know the users.

## Hard part 1: running strangers' code

What could be inside a submission?

| Attempt | Protection |
|---|---|
| `while True: pass` | Limit for processor time **and** for real time |
| Take 50 GB of memory | Memory limit, then it is stopped |
| A program that starts itself again and again | Limit for the number of processes |
| Write a file of 1 TB | Limit for output and disk |
| Read the tests or other people's code | Own, nearly empty file system, tests never inside the box |
| Call the internet, copy solutions, attack others | No network at all |
| Use a hole in the operating system | Several walls, and machines that get thrown away |

Both time limits are needed: `sleep(1000)` uses no processor time at all and would block the worker for ever.

The walls, from thin to thick:

- **Process limits**: necessary, and not enough alone.
- **Container** (namespaces and control groups of Linux): light, starts in milliseconds. But all containers share **one** operating system core.
- **Filter for system calls**: a program that adds two numbers need not be allowed to change the network.
- **A small virtual machine** (for example Firecracker): its own core, starts in some hundred milliseconds. Safest.

Then assume that somebody gets out in spite of it all. So the worker has **nothing worth stealing**: no passwords for the database, no way into the internal network. It gets jobs, returns verdicts, and after some hours it is thrown away and made anew.

```story
The sandbox of the programming Olympiad
Judges for contests used to watch a program by stopping it at each system call and looking at what it wanted. That was slow, and programs with several threads were difficult to control.
In 2012 two people from the community of the International Olympiad in Informatics, Martin Mareš and Bernard Blackham, described another way: use what Linux has built in since then, namespaces and control groups. The kernel itself closes the box, with much less extra work, and programs with many threads are no problem either.
The result is called `isolate`. It is open source and still used in contest systems. So you need not invent this wall yourself, and should say so in an interview.
Source: Mareš and Blackham, A New Contest Sandbox | https://ioinformatics.org/journal/INFOL094.pdf
```

## Hard part 2: fair measuring

"Time limit exceeded" must not depend on whether someone else is computing next door.

- **One program for each core**, never more jobs than cores.
- Measure **processor time**, not the clock on the wall.
- The same kind of machine for everybody in a contest.
- If a program is just over the limit, run it again before you judge. Cheap, and it avoids most complaints.
- **A factor for each language.** Python gets more time than C++.

And the comparison of the output: spaces at the end of a line do not count, decimal numbers are compared with a tolerance. If several answers are right, a small **checker program** decides and not a simple comparison.

## Hard part 3: the rush at the end

```steps
queue: 3 / workers: 20 | | The contest is running quietly. Nobody waits.
queue: *900 / workers: 20 | | Ten minutes before the end everybody submits. With 20 workers the last one waits for over two minutes.
queue: *900 / workers: +80 | | More workers. But a new machine needs two minutes to start, and by then it is nearly too late.
queue: 12 / workers: 80 | | So better: start them **before** the contest. Its date is known, after all.
```

What else helps:

- **Two queues.** Contest submissions come first, practice waits. Nobody minds 20 seconds while practising.
- **Stop at the first wrong test.** Most submissions are wrong, and that saves much computing time.
- **Small tests first.** Then wrong ones end early.
- **One waiting submission for each person.** Whoever presses five times has only the last one judged.
- **The same code again?** Same hash, same problem: answer with the stored verdict.

The time that counts in the contest is when the code **arrived**, not when it was judged. So a long queue is annoying but never unfair.

## Hard part 4: nothing lost, nothing judged twice

A worker dies in the middle of number 812. It had "borrowed" the job for 60 seconds. As no "done" comes, the queue gives it to another one.

Was the first only slow? Then two work on the same number. That is no harm if storing the verdict is **idempotent**: `UPDATE submissions SET verdict='AC' WHERE id=812 AND verdict IS NULL`. The second changes nothing, and points are only given by the one who changed the row.

If a submission kills **three** workers one after the other, it is probably the submission itself. Put it aside and have a person look at it. Otherwise one file brings down the whole farm.

## The tests

Tests are small files that rarely change and are read very often. Object storage, with a version number. Each worker keeps the ones it has used on its own disk. When a test is corrected, the version number changes, and nobody uses the old ones by mistake.

And they are **secret**. They never appear in an answer of the API. When a student fails, show "test 7 failed" and not the content, or else the next submission is a list of `if` lines.

## When things break

- **All workers are gone**: submissions are accepted and wait. The page says so honestly.
- **The database stops for a minute**: workers keep the verdict and try again. The API cannot accept anything in this time.
- **A test was wrong**: judge all submissions of this problem again, in a slow queue, and recalculate the ranking. This happens in real contests, so plan a button for it.

```case
The sleeping program
On a young judge, a student sent a program with `time.sleep(100000)`. The limit counted only processor time, and sleeping uses none. The worker waited. The student got no answer, and so he pressed Submit again. And again. After twenty tries all twenty workers were asleep, and 3,000 others were in the queue.
No attack, just a curious beginner.
Since then there is a limit for real time in addition, only one running submission for each person, and a watcher that stops any box after 30 seconds, whatever it is doing.
```

```think
Q: How would you notice that somebody has copied a solution during a contest?
A: After the contest, not during it, and with several signs together:

- **Similar code**: take away names, spaces and comments, compare what is left. Programs such as MOSS do this, and only within the same problem.
- **Time**: a hard problem solved four minutes after opening, without one wrong try.
- **Behaviour**: the whole program appeared in one piece.

Each of these signs alone can be harmless. Two people can write the same ten lines for a simple problem. So the system only makes a list, and **a person decides** and hears the student first.
```

```think
Q: "Run" with your own input should answer in one second, and "Submit" may take ten. Would you use the same way for both?
A: The same box, but another lane.

"Run" is frequent, has one small input and somebody is looking at the screen. It gets its own queue with its own workers that are always warm, and short limits. If that queue is full, rather say "please try again" than let people wait for a minute.

"Submit" must never be lost. It goes into the database first and then into the queue.

If both shared one queue, the 50,000 tries would stand in front of the submissions that count.
```

```quiz
Q: Why does a submission go through a queue?
- [ ] The code becomes safer
- [x] A rush makes the line longer and does not break the site
- [ ] Programs run faster
Why: The API only saves and answers. The workers take as many jobs as they can manage.
Q: Why is a limit for processor time not enough?
- [ ] It cannot be measured
- [ ] It is different for each language
- [x] A sleeping program uses none and would block the worker for ever
Why: A limit for real time catches what does nothing.
Q: What is the best protection if somebody gets out of the box in spite of everything?
- [x] The machine has no secrets and no way to the rest of the system
- [ ] A longer password
- [ ] A faster worker
Why: Assume that a wall will fall one day, and make sure there is nothing behind it.
Q: Two workers finish the same submission. How do you avoid giving points twice?
- [ ] The slower one is switched off
- [x] Only the one whose update finds an empty verdict gives the points
- [ ] The student decides
Why: The conditional update changes exactly one row, once.
```
