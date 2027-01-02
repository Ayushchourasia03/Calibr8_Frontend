## The task

"Design the home feed of an app like Instagram: I follow people, and when I open the app I see their newest posts."

This is perhaps the most popular question of all, because it has one beautiful conflict in its centre: do the work **when somebody posts**, or **when somebody reads**?

### Questions to ask

| You ask | Answer |
|---|---|
| What is in scope? | Post a photo, follow, read the feed |
| In which order? | Newest first. Ranking later |
| How many people can I follow? | Up to 5,000 |
| How many followers can somebody have? | Crores |
| How fresh? | A few seconds late is fine |
| How quick? | The feed opens in under 300 ms |

## The numbers

```calc
people=100000000
write=0.1 posts made
read=10 times the feed is opened
bytes=500
years=5
```

- 10 million posts a day, about 120 a second. In the busy hour 350.
- A billion feed openings a day, 12,000 a second, **35,000** in the busy hour.
- So for each post there are **100 reads**. Reading must be cheap, and posting may cost something.
- Each row is small: 5 GB a day. The photos themselves go to object storage and come from the CDN. They never pass our servers.

## The data

- `posts`: id, author, text, path of the photo, time. Sharded by author. As the ID contains the time, sorting by ID is enough.
- `follows`: who follows whom. Needed in **both directions**: "whom do I follow?" and "who follows me?" So it is stored twice, each sorted by what is asked.
- `feed`: explained in a moment.

## Way 1: work when reading (pull)

I open the app. The service looks up the 300 people I follow, fetches the newest posts of each, merges them and takes the first 20.

Posting is trivial: one row. Reading is expensive: up to 300 questions on many shards, 35,000 times a second. That is over 10 million small questions a second, and the slowest shard decides how long I wait.

## Way 2: work when posting (push)

Everybody has a ready list, like a letter box. When Asha posts, the number of her post is put into the letter boxes of all her followers. Opening the app means: read my own list. One question.

```diagram
col a:client Asha posts ; _ ; b:client Ben reads
col p:server Post service ; _ ; r:server Feed service
col q:queue New posts ; d:data Posts ; _
col w:worker Fan-out worker ; _ ; f:cache Ready feeds
col _ ; g:data Who follows ; _
a > p ~> q ~> w
p > d
w > g
w > f
b > r > f
r > d
step a p d : Asha's post is saved. She gets her answer at once. The photo has already been uploaded to the storage.
step p q w : A message goes into the queue: "post 812 by Asha".
step w g : The worker asks who follows Asha. 400 people.
step w f : It writes the number 812 at the front of 400 lists. Only the number, not the post itself.
step b r f : Ben opens the app. The feed service reads his list: 20 numbers.
step r d : It fetches these 20 posts, nearly always from a cache, and sends them. Done in a few milliseconds.
```

Why only the number? Because 8 bytes in 400 lists are cheap, and if Asha corrects or deletes her post, there is one place to change.

Each list is cut at, say, 500 entries. Hardly anyone scrolls further, and those who do get the rest with way 1.

## Hard part 1: the celebrity

With an average of 200 followers, 350 posts a second become 70,000 entries a second. Redis manages that.

Then a cricketer with **5 crore followers** posts a photo. One post means 50 million writes. At 500,000 writes a second this takes 100 seconds, and everybody else's posts wait behind it. Some followers see the photo two minutes before others. And most of these lists belong to people who will not open the app today.

### The answer is a mixture

- **Normal people**: push. Their posts go into the ready lists.
- **Very popular people** (say over 1 lakh followers): no push. Their newest posts are fetched **when reading** and mixed in.

```steps
ready: 812 809 805 801 / stars: *811 *803 | | Ben's ready list has posts of his friends. He also follows two stars. Their newest posts are in a cache that all their fans share.
feed: 812 *811 809 805 *803 801 | | When he opens the app, both are merged by time. Two extra questions instead of 50 million writes.
```

Whoever follows 300 people follows perhaps 10 stars. That is 10 extra questions, and all of them hit the same few cached lists.

**The sentence to remember:** push for the many small ones, pull for the few big ones.

```story
How Twitter filled its timelines
Around 2013 Twitter had 150 million active people, and they opened their timelines 300,000 times a second. New tweets were far fewer. So the work was done when writing: each tweet was put into the ready lists of all followers, and these lists lived in Redis.
The very popular accounts did not fit into this plan. An entry in tens of millions of lists takes its time, and an answer could reach people before the tweet it belonged to. So the engineers described the mixture you have just seen: ready lists for nearly everybody, and the tweets of the stars added when somebody reads.
Two good solutions, and the best one uses each where it is strong.
Source: High Scalability, the architecture Twitter uses to deal with 150M active users | https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/
```

## Hard part 2: people who do not come

Half of all accounts have not been opened for weeks. Filling their lists is wasted work. So only fill lists of people who were active in the last 30 days. If somebody comes back after months, build the list once with way 1. This takes a second and nobody minds after such a long time.

This one rule saves more than most clever technology.

## Hard part 3: ranking

"Newest first" is often not what people want. To rank, the feed service does not take the first 20 but about 500 candidates and gives each of them points: how old, how close are the two, how many likes, photo or video? The best 20 are shown.

Calculating points for 500 posts at each opening is expensive. So the features are prepared beforehand, a quick, rough model chooses 100 of 500, and a better, slower one sorts these 100.

You need not design the model. It is enough to show **where** it stands, and that the feed falls back to "newest first" when it fails.

## The small things that make it feel right

- **Pages with a cursor**: "20 posts older than 801". New posts arriving meanwhile do not shift anything.
- **My own post** must be there at once. Put it into my own list directly and do not wait for the queue.
- **Deleted**: the number stays in the lists, the post is gone. When fetching, leave out what no longer exists.
- **Somebody stops following Asha**: do not clean up the lists. Filter when reading.
- **Likes** are counted in the cache, collected and written in groups. A count that is two seconds old hurts nobody.

## When things break

- **The fan-out is slow**: posts appear later. Watch the age of the oldest message in the queue. Give stars and normal people separate queues.
- **A machine with ready lists dies**: the lists are only a copy. Build them again when somebody opens the app, and limit how many at once.
- **The ranking service does not answer**: after 100 ms show the newest first.
- **One post goes viral**: everybody reads the same row. Keep it in the memory of each feed server for some seconds.

```case
The new year's wish
At midnight on 31 December five times more people post than on any other day, and everybody opens the feed as well. In one app the fan-out queue grew to 90 million messages. Until 2 in the morning people saw yesterday's posts.
The next year they prepared: for two hours the limit for "star" was lowered from 1 lakh to 10,000 followers. That moved work from posting to reading, where there was still room. Afterwards it was set back.
A limit that you can change while the system is running is worth more than one that is perfectly calculated.
```

```think
Q: Your interviewer asks: "Why not pull for everyone, but with a good cache?" Is this a bad idea?
A: Not at all. If the newest posts of every author are in a cache, a feed is 300 quick questions to the cache, and they can be asked together. For a **smaller** app this is simpler: no lists, no fan-out, no clean-up, and it is always fresh.

It becomes expensive with many readers: 35,000 openings a second times 300 are 10 million cache reads a second. There, push pays off, as most of the work is done once instead of again at each opening.

A good closing sentence: "Under a million users a day I would start with pull."
```

```think
Q: Somebody makes an account private. From now on strangers may not see the old posts. But their numbers are already in many ready lists. What do you do?
A: Never rely on the list for **permission**. The list is only a suggestion of what could be shown. When the posts are fetched, check again: does this reader still follow the author, is the account private, has somebody blocked the other?

So lists may be old without doing any harm. Clean-up in the background is nice to have.

The same holds for deleted posts and blocked people. The rule is: **fast copies for finding, the truth for deciding.**
```

```quiz
Q: 100 reads for each post. What does this say about the design?
- [x] Do more work when posting, so that reading becomes cheap
- [ ] Do all the work when reading
- [ ] Use a faster network
Why: Work done once at posting saves work a hundred times.
Q: Why are posts of very popular people not pushed into all lists?
- [ ] Their photos are larger
- [x] One post would cause crores of writes, most of them for people who never look
- [ ] They do not want it
Why: A few extra questions when reading are far cheaper.
Q: What is stored in a ready feed list?
- [ ] The photos
- [ ] The complete posts
- [x] Only the numbers of the posts
Why: It saves a lot of space, and a changed or deleted post must be handled in one place only.
Q: The ranking service has not answered for 100 ms. What should people see?
- [ ] An error
- [x] The newest posts first
- [ ] An empty page until it answers
Why: Ranking is nice to have. A feed in simple order is far better than none.
```
