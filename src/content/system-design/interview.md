## What is really being tested

"Design Instagram" in 45 minutes is impossible. Hundreds of engineers have needed ten years. Both of you know that.

The interviewer wants to find out something else: **what is it like to work with you on a problem that is not clear?** Do you ask before you build? Can you choose, and say why? Do you notice what could break? Do you listen when somebody gives you a hint?

So there is no secret drawing to learn by heart. Somebody who repeats a memorised design is recognised after the first follow-up question.

**The sentence to remember:** think aloud, in an order, and give a reason for everything you draw.

## The plan for 45 minutes

| Minutes | Step | You leave it with |
|---|---|---|
| 0 to 6 | Ask and agree | 3 or 4 features, 3 promises |
| 6 to 10 | Numbers | Reads, writes, storage, and what they mean |
| 10 to 15 | API and data | 4 endpoints, the main tables |
| 15 to 23 | First drawing | A simple system that works |
| 23 to 40 | Go deep | 2 or 3 hard places, solved properly |
| 40 to 45 | Look back | What breaks, what you would do next |

Write the steps at the edge of the board and tick them off. It calms you, and the interviewer sees that you have a plan.

## Step 1: ask, then agree

Six minutes of good questions save you from building the wrong thing. Ask about three areas:

- **What**: "Which features matter most today? I suggest posting a photo, following people and reading the feed. Shall I leave out stories and messages?"
- **How many**: "Do we think of ten thousand users or a hundred million? All over the world?"
- **How good**: "May a new post appear a few seconds late? Is it worse to show something old or to show an error?"

Do not ask twenty questions, and do not ask what you can decide yourself. **Suggest and let them correct you.** "I assume people read a hundred times more than they write. Is that fair?" is better than "What is the ratio of reads to writes?"

Then repeat it in two sentences: "So: post, follow, feed. 100 million users a day, mostly reading, the feed may be a few seconds old, and it has to open in under half a second." Wait for the nod.

## Step 2: numbers that decide something

Two or three sums, rounded hard, and then the important part: **what follows from them**.

"About 1,000 posts a second and 100,000 feed reads a second. So reading is the problem, not writing. Photos add up to petabytes, so they go to object storage, not into the database."

If a number changes nothing, leave it out.

## Step 3: promises first, then tables

Write down a few endpoints. It proves that you have understood the features.

`POST /posts`, `GET /feed?after=...`, `POST /users/7/follow`

Then the main data, with the questions asked of it: "posts by author, newest first", "followers of a user". Only now choose the database, and give the reason in the same breath.

## Step 4: the simple drawing

First draw the smallest thing that does the job: client, load balancer, service, database. Walk through **one write and one read** with your finger: "Asha posts a photo. The request goes here, then here..." Most mistakes show themselves on this walk.

Do not draw fifteen boxes at once. Each box must answer the question "what hurts without you?"

## Step 5: go deep where it is hard

Here the decision is made. Every famous question has one or two hard places. Find them yourself:

| Question | The hard place |
|---|---|
| URL shortener | Short codes that never repeat |
| News feed | One author with crores of followers |
| Chat | Finding the other person's connection, order of messages |
| Ticket booking | Two people, one seat, one second |
| Ride hailing | Who is near, while all of them move |
| Payments | "No answer" is not "no" |

Offer a choice: "I see two hard parts, the feed of a celebrity and ranking. I would start with the first, is that all right?"

Then for each of them: **two ways, one decision, one reason, one price.** "We can build the feed when somebody posts or when somebody reads. I choose the first, because reads are a hundred times more frequent. The price is that a celebrity's post means crores of writes, so for those I do it the other way."

## Step 6: look for trouble yourself

Point at your own drawing: "What happens if this dies?" If you find the weak spot before they do, you look like somebody who has run a system. Then say what you would do with more time: monitoring, a second region, cost.

## Sentences that help

- "Let me check that I understood you correctly..."
- "I start simple and improve it when the numbers ask for it."
- "There are two ways. I choose the first, because... It costs us..."
- "I do not know this product well. I need something that keeps messages in order per user, and I think Kafka does this."
- "You mentioned users in Brazil. Does this change the promise about speed?"
- "May I have a minute to think?" Silence for one minute is fine. Silence for five is not.

## Seven ways to lose

1. **Drawing at once.** You solve a question nobody asked.
2. **Throwing names.** "Kafka, Redis, Kubernetes, Cassandra" without a reason for each.
3. **Only the sunny day.** Nothing ever fails in your system.
4. **Overbuilding.** Ten services for a thousand users.
5. **Not hearing hints.** "What if there are many comments?" is not small talk. It is a signpost.
6. **Defending a mistake.** "You are right, that does not work with two servers. Let me change it" is a *good* moment in an interview.
7. **Silence.** They cannot judge what you do not say.

```case
The same question, two candidates
The task is "design a system for the results of a university".
**Priya** draws a load balancer, five services, Kafka and a sharded database within three minutes. Asked what Kafka is for, she says "for scale".
**Karan** asks: "Is the rush only on the day of the results? May people see the marks a minute late?" He works out 3 lakh students in ten minutes, about 500 requests a second and much more when they reload. Then he says: "Marks never change after they are published. So I would make each result a small file in advance and serve it from a CDN. The database is hardly touched on the big day."
Karan's system has three boxes. He got the offer.
```

## For freshers: what is enough

Nobody expects a fresher to know how to run Cassandra. What counts at this stage:

- You ask about the task before you solve it.
- You know the basic parts: load balancer, cache, queue, database, index, copies.
- You can walk through one request from beginning to end.
- You can compare two ways honestly.
- You know the limits of what you know, and say so.

Often the question is smaller and nearer to code: "design a parking lot", "design a library". Then speak about classes, tables and rules rather than servers.

## How to practise

- Take a case study of this course and **close it**. Forty-five minutes, paper, aloud. Then compare.
- Practise with a friend who only asks "why?" and "what if that fails?"
- Look at apps you use and guess: how does this work? Why does the blue tick come late?
- Repeat a design after a week. The second time you find out what you have really understood.

```think
Q: The interviewer says: "Design Twitter." What are your first three sentences?
A: For example:

"Before I start, I would like to agree on the size of the task. I would concentrate on three things: writing a post, following people, and the home timeline. I leave out search, messages and advertising, unless one of them matters to you.

I assume something like 200 million people a day, who read far more than they write, and that it is all right if a post shows up a few seconds late. Is that a good frame?"

You have shown that you can limit a task, have a feeling for numbers, and make decisions, in thirty seconds.
```

```think
Q: In the middle of your explanation the interviewer asks: "Are you sure about that?" What does it mean and what do you do?
A: It may mean that you are wrong, or that they want to hear your reasons. In both cases the answer is the same: **check it aloud, calmly**.

"Let me go through it once more. Two people press the button in the same moment. Both read 'free', then both write. Yes, here is a gap. I need a condition in the write itself."

Or: "I think it holds, and this is why..." Never just change your mind because somebody asked, and never defend something you have not checked.
```

```think
Q: You get a topic you have never heard of: "Design a system for a blood bank network." How do you begin?
A: With the same steps. They work precisely because they do not depend on the topic.

**What**: hospitals search for a blood group nearby, reserve a unit, banks report their stock. **How many**: perhaps 5,000 banks and a few thousand searches an hour. Tiny, so one relational database. **How good**: one unit must never be promised twice, and it must work in emergencies.

The hard place follows by itself: reserving a unit is **ticket booking** with an end time, and "nearby" is **ride hailing** without the movement. Most new questions are two old ones in a new dress.
```

```quiz
Q: What should happen in the first five minutes?
- [ ] Draw the main parts
- [x] Agree on the features, the size and the promises
- [ ] Choose the database
Why: Everything that follows depends on it, and it is the cheapest moment to find out that you understood something else.
Q: You do not know the product that the interviewer mentions. What is best?
- [x] Say so, and describe what you need such a tool to do
- [ ] Pretend, and hope for no questions
- [ ] Change the subject
Why: Needs matter more than names. Pretending is noticed with the next question.
Q: Which explanation is strongest?
- [ ] "I use Redis, as everybody uses it."
- [ ] "I use Redis, as it is fast."
- [x] "The same 200 items get most reads, so I cache them in Redis. They may be a minute old."
Why: It names the problem, the solution and the price.
Q: The interviewer asks: "And what if one author has 50 million followers?" What is this?
- [ ] An unfair question
- [x] A hint at the hard part of the problem
- [ ] A sign that you have failed
Why: Follow it. Interviewers lead you to the place where you can show the most.
```
