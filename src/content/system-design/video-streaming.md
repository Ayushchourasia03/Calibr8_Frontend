## The task

"Design YouTube. And then tell me what changes for a live cricket match, like on Hotstar."

Two systems in one question. Videos on demand are about **storage and preparation**. Live is about **one moment and a crore of viewers**.

### Questions to ask

| You ask | Answer |
|---|---|
| What is in scope? | Upload, watch, live. No comments, no recommendations |
| Which devices? | From a cheap phone on 3G to a large television |
| How quickly must a video start? | Under 2 seconds |
| How soon after the upload can it be watched? | Some minutes |
| How far behind may live be? | 10 to 30 seconds |

## The numbers

Say 5 crore people watch 30 minutes a day, and 5 lakh videos of 5 minutes are uploaded.

- Watching at 2 megabits a second: 30 minutes are 450 MB. Times 5 crore: **22 PB a day**, 2,100 gigabits a second on average and three times that in the evening.
- Uploading: 5 lakh × 200 MB = 100 TB a day. With all qualities about 200 TB.

One server sends perhaps 10 to 40 gigabits a second. So the sending can only be done by a **CDN**. Our own servers never touch the video. They say where it is.

## Why a video is not one file

A single file of 1 GB would have two problems. Whoever jumps to minute 40 would have to wait, and whoever enters a lift with a weak network would see a standing picture.

So each video is cut into **pieces of about 4 seconds**, and every piece exists in several qualities. A small text file, the **playlist**, lists them all. The player fetches piece after piece and decides **each time** which quality it can afford.

```steps
sharp: 1 2 3 4 5 6 / medium: 1 2 3 4 5 6 / small: 1 2 3 4 5 6 | | One film in three qualities (1080p, 480p and 240p), all cut at the same places.
sharp: +1 +2 3 4 5 6 / medium: 1 2 3 4 5 6 / small: 1 2 3 4 5 6 | | Good network at home: the player takes the sharp pieces.
sharp: ~1 ~2 3 4 5 6 / medium: 1 2 3 4 5 6 / small: 1 2 *3 4 5 6 | | The train leaves the station. Piece 2 took very long, so the player takes the next one in the smallest quality.
sharp: ~1 ~2 3 4 5 6 / medium: 1 2 3 *4 *5 *6 / small: 1 2 ~3 4 5 6 | | It gets better, but the player stays careful. The picture changed its sharpness twice and **never stopped**.
```

This is called **adaptive streaming** (the two usual formats are HLS and DASH). The best part: each piece is a normal small file with a normal address. Any CDN can store it, without knowing anything about video.

## Uploading and preparing

```diagram
col u:client Creator
col d:data Video details ; a:server Upload service ; raw:files Original
col _ ; q:queue Jobs ; w:worker Encoders
col _ ; c:cdn CDN ; out:files Pieces
u > a
u > raw
a > d
a ~> q ~> w
w > raw
w > out
out > c
step u a d : The creator asks to upload. The service makes an entry with the state "uploading" and returns a pre-signed address.
step u raw : The original goes directly to the storage, in parts, so that a broken line costs one part only.
step a q w : When it is complete, the job is cut into small ones: "minute 3, in 480p". Hundreds of encoders work at the same time.
step w raw : Each fetches its bit of the original.
step w out : It stores the finished pieces. Whoever finishes the last bit writes the playlist, and the video becomes "ready".
step out c : From now on the CDN fetches the pieces when the first viewer asks for them.
```

Three remarks that show experience:

- **Parallel pieces.** Encoding an hour of film in one go takes hours. Cut into 60 bits it takes minutes. If one encoder dies, only one bit is done again.
- **The order.** First the small quality. So the video can be watched early, while the sharp versions are still being made.
- **Not everything for everyone.** Most videos are seen by ten people. Make the expensive formats only when a video becomes popular.

## Watching

1. The app asks for the video: title, rights, and the address of the playlist. This comes from a cache.
2. The player loads the playlist and the first pieces from the nearest CDN server. To start quickly, it begins with a small quality.
3. It keeps 20 to 30 seconds in reserve. Not more, since half of all people leave after a minute and the rest would be paid for nothing.

**Protection:** the addresses are signed and end after some hours. Films from studios are encrypted in addition, and the key is given only to those who have paid (DRM).

**The long tail:** a few videos get nearly all the views. They stay in the CDN. The millions of others come from our storage when needed, and very old ones from a cheaper one.

## Live: what is different

With a film all pieces exist beforehand. In a match each piece is made **while** people watch.

Camera → encoder in the stadium → our encoders make 5 qualities → every 4 seconds there is a new piece and a new playlist → CDN → a crore of players, which ask for the playlist every 4 seconds.

The delay adds up: 4 seconds for a piece, encoding, transport, and 2 to 3 pieces reserve in the player. This makes 15 to 30 seconds. That is why the neighbour with the antenna cheers first. Shorter pieces reduce the delay and give the player less reserve against a bad network.

## Hard part: one crore asks for the same piece

Piece 812 appears, and in the same second a crore of players want it. The CDN servers do not have it yet. If all of them asked our storage, that would be the end.

```diagram
col v:client 1 crore viewers
col e:cdn 2,000 edge servers
col m:cdn 20 middle servers
col o:server Our origin
col enc:worker Live encoder
v > e > m > o
enc > o
step enc o : Every 4 seconds the encoder delivers a new piece.
step v e : 5,000 viewers ask the same edge server for piece 812. It lets **one** question through and makes the other 4,999 wait for some milliseconds.
step e m : 100 edge servers ask the same middle server. Again only one goes on.
step m o : Our origin gets 20 questions for each piece. One crore has become twenty.
```

Joining equal questions is called **request coalescing**. Without it a CDN is no protection in the first second.

```story
5.9 crore people, one final
On 19 November 2023 India played Australia in the final of the cricket World Cup. Hotstar counted 59 million viewers at the same moment. The record before that was 53 million, and it was only four days old, from the semi-final.
So within a week the system had to carry the largest crowd in its history twice. Nobody can react to that with rules such as "start a server when the others are busy". The largest day must be built and tried out beforehand, with programs that pretend to be viewers.
And the crowd is not only large, it moves together. When a match is decided, millions press "back" within seconds, and all of them load the start page, which otherwise only few people open.
Source: TechCrunch, World Cup final shatters streaming records on Hotstar | https://techcrunch.com/2023/11/19/india-and-australia-world-cup-final-shatters-streaming-records-on-hotstar
```

### What one prepares for a match

- Servers are started **before**, by a plan, not by measuring. New ones need minutes, and the rush takes seconds.
- Things that are not needed are switched off: recommendations, "continue watching", profile pictures. The match must run.
- Each such service has a ready simple answer, for example a fixed start page from the CDN.
- Several CDNs. The app measures which is good and changes over.

## When things break

- **An encoder dies**: its bit returns to the queue after a time. Live, two encoders always work on the same picture.
- **A CDN has problems in a city**: the player notices slow pieces and takes the next address in the playlist.
- **The details service is down**: who is watching notices nothing, as the player only needs the CDN.

The last line is a good sign for any design: **what is running continues, even if something new cannot start.**

```story
The video that reached the end of a number
A normal whole number with 32 bits ends at 2,147,483,647. In December 2014 "Gangnam Style" reached exactly this number of views, and YouTube wrote that nobody had thought a video would ever be watched so often.
The story went around the world as "the video that broke YouTube". A day later the company explained that it had been a joke: the counter had been changed to 64 bits months before, as they had seen it coming.
That is the better ending. A limit like this does not come suddenly. **Count what grows, and work out on which day it will be full.**
Source: TIME, Gangnam Style and the YouTube counter | https://time.com/3619615/gangnam-style-youtube-2/
```

```think
Q: How do you count the views of a video when a crore of people watch it at once?
A: Not with `views = views + 1` in one row. Everybody would wait for the same row.

The player sends a small event to a queue every 30 seconds. Workers count for, say, 10 seconds in their own memory and then add one number: "+48,211". The display may be a minute behind.

For **money** (advertising, payment of creators) the events are kept and counted again at night, without doubles and without bots. Two numbers for two purposes: one quick and approximate, one slow and exact.
```

```think
Q: Somebody uploads a film that does not belong to them. Where in the design do you find that?
A: After the upload and before "ready". It is one more worker in the chain: it works out a **fingerprint** of picture and sound, which stays similar even if the film was cut or mirrored, and compares it with a list from the owners.

If it is found, the video gets the state "blocked" and never reaches the CDN. Because the steps are connected by a queue, such a check can be added without changing the others.

For live the check has to run next to the stream, and the playlist is stopped when something is found.
```

```quiz
Q: Why is a video cut into pieces of a few seconds?
- [x] So that the player can change the quality at any moment and jump anywhere
- [ ] So that it needs less space
- [ ] Because databases cannot store large files
Why: Each piece exists in several qualities. The player decides anew for each one.
Q: Who sends the video to the viewers?
- [ ] The upload service
- [ ] The database
- [x] The CDN
Why: Thousands of gigabits a second can only come from many servers near the viewers.
Q: Why is an hour of film encoded in 60 separate bits?
- [ ] The quality is better
- [x] Many machines work at once, and a failure costs only one bit
- [ ] Encoders cannot open long files
Why: Hours become minutes, and only the failed bit is repeated.
Q: 5,000 viewers ask an edge server for a live piece it does not have yet. What should it do?
- [ ] Send 5,000 questions to the origin
- [x] Ask once and give the answer to all
- [ ] Refuse 4,999 of them
Why: Joining equal questions protects the origin in the very first second.
```
