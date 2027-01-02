## Files are a different animal

A row in a table has a few hundred bytes and changes often. A photo has a few million bytes and never changes. Keeping both in the same place is like storing furniture in your wallet.

Put a million photos of 3 MB into a database and it holds 3 TB that it must back up, copy and load into memory, pushing out the small rows it needs for real work. So the rule is: **the file goes to file storage, and the database keeps only its address.**

| In the database | In file storage |
|---|---|
| `id`, `owner`, `title`, `created_at`, `size` | the bytes of the file |
| `path: notes/2027/8f3a.pdf` | found by that path |

## Three kinds of storage

| Kind | Think of | Used for |
|---|---|---|
| Block storage | A disk plugged into one machine | Databases, operating systems |
| File storage | A shared folder in an office | Old applications, teams sharing files |
| Object storage | A cloakroom: give an item, get a ticket | Photos, videos, backups, logs |

**Object storage**, such as Amazon S3, is the usual answer in system design. You put in an object under a key and get it back by that key. It has no real folders, and you replace whole objects instead of changing a few bytes. In return it grows without limit, costs little per GB, and keeps several copies in different buildings.

## Uploading without passing through your server

The simple way is phone → server → storage. Every photo is received once and sent once, by machines that have better things to do. A hundred slow uploads at the same time keep a hundred connections open.

A better way: the server only hands out permission.

```diagram
col ph:client Phone
col app:server App server ; st:files Object storage
col db:data Database ; w:worker Photo worker
ph > app > db
ph > st
st ~> w
step ph app : "I want to upload a photo of 3 MB." The server checks who is asking, the type and the size.
step app ph : It answers with a **pre-signed URL**: an address that allows one upload, of this size, for the next five minutes.
step ph st : The phone sends the photo straight to the storage. Our servers never touch the bytes.
step st w : The storage announces the new file. A worker checks it, removes the location hidden inside, and makes small versions.
step ph app db : The phone says "done", the server makes sure the file is there, and only then writes the row that makes it visible.
```

Downloading private files works the same way: the server checks the right to see it and hands out an address that stops working after a few minutes.

## Large files in pieces

A video of 2 GB on hostel Wi-Fi will break off. Starting again from zero is cruel. So the app cuts the file into **parts** of, say, 8 MB, and uploads several at a time. If part 37 fails, only part 37 is sent again. At the end the storage puts them together.

Each part carries a **checksum**, a short number worked out from its content. If the storage gets a different number, the part was damaged on the way.

## CDN: a copy near everyone

A **content delivery network** has machines in hundreds of cities. The first person in Kochi who asks for a picture waits until it arrives from Mumbai. The machine in Kochi keeps it, and the next ten thousand people get it from there.

```diagram
col a:client Asha in Kochi ; b:client Ben in Kochi ; c:client Carla in Rome
col k:cdn Kochi edge ; _ ; r:cdn Rome edge
col o:files Storage in Mumbai
a > k > o
b > k
c > r > o
step a k o : Asha is the first. The edge server in Kochi does not have the picture, fetches it from Mumbai and keeps a copy.
step b k : Ben asks for the same picture a minute later. It comes from Kochi, in 10 ms, and Mumbai knows nothing about it.
step c r o : Carla is far away. Her first request still has to travel, the next ones in Rome do not.
```

What you gain: speed for the user, far less traffic at your storage, and a shield, as a flood of requests is spread over hundreds of places.

**How does the network find the nearest edge?** Either DNS gives a different address to people in different places, or all edges announce the same address and the internet leads everyone to the closest one (**anycast**).

## How long may a copy live?

The `Cache-Control` header tells browsers and CDNs what they may keep.

| Header | Meaning | For |
|---|---|---|
| `public, max-age=31536000, immutable` | Everybody may keep it for a year | Files whose name changes with their content |
| `public, max-age=60` | A minute | News pages, public lists |
| `private, max-age=0` | Only this browser, and ask each time | My orders, my profile |
| `no-store` | Nobody may keep it | Bank statements |

**The trick that solves most cache problems:** never change a file, give the new version a new name. `app.4f2c.js` can be kept for ever. The page that mentions it is kept only for a moment.

Sometimes something must go at once, for example a photo published by mistake. CDNs let you **purge** an address everywhere. Use it for emergencies, not as part of every release.

## What about pages that change?

A CDN can also help when nothing can be stored: it ends the TLS connection near the user and talks to your data centre over lines that are already open. And much more can be stored than people think. A cricket score that may be **two seconds** old, asked for by a crore of people every second, is fetched from your server only once every two seconds per edge.

```case
The bill that doubled overnight
A start-up let users share video files. The storage cost little. One morning the bill had doubled: a film had been posted in a large group, and 90,000 people downloaded 1.4 GB each. Storing that file cost a few rupees a month. Sending it 90,000 times moved 126 TB.
With object storage and CDNs you mostly pay for what goes **out**. So they added links that expire, a limit per user, and smaller versions for preview.
In an interview, mention the bill. "Traffic out is the largest cost here" is a sentence that few candidates say.
```

```case
Ten sizes of the same photo
A list shows pictures 80 pixels wide, and the app loaded the originals of 4,000 pixels. Scrolling used 200 MB of mobile data.
A worker now makes a few fixed sizes after each upload, in a modern format such as WebP or AVIF. Each picture in the list fell from 3 MB to 12 KB. No faster server would have brought as much.
Making sizes on request is the other way: the first person waits, the CDN keeps the result, and unused sizes are never made.
```

```think
Q: Someone uploads a file named `photo.jpg` that is really a program, or a picture of 50,000 × 50,000 pixels that fills the memory of your worker. What protects you?
A: Never trust the name or the type that the phone sends.

- The pre-signed URL fixes the **maximum size**.
- A worker looks at the **first bytes** to see what the file really is, and reads the dimensions before opening it.
- The worker runs with little memory and no access to other systems, so a bad file can only hurt itself.
- Files stay **invisible** until the check is done, and are served from a separate domain, so they can never act as part of your site.
```

```think
Q: A user deletes a photo, but her friend still has the link and it still opens. Why, and is that a problem?
A: The row is gone and perhaps the file too, but the **CDN still has its copy** until it expires.

For a cat picture that is fine. For something private it is not. Options: purge the address when something is deleted, use short-lived signed links for everything private, and keep a short TTL where deleting must work quickly. Say which one you choose and how long the picture can survive.
```

```quiz
Q: Where should the 4 MB photo of a profile be stored?
- [ ] In a column of the users table
- [x] In object storage, with its path in the users table
- [ ] In the session
Why: The database stays small and quick, and the storage is built for exactly this.
Q: What does a pre-signed URL achieve?
- [ ] It makes the photo smaller
- [ ] It makes the file public for ever
- [x] The phone can upload directly, for a short time, without having any keys
Why: The server decides who may upload and the bytes take the short way.
Q: You publish a new version of `app.js` and some people still run the old one. What is the cleanest cure?
- [x] Put a mark of the content into the file name, so that a new version is a new address
- [ ] Ask everybody to clear the cache
- [ ] Forbid caching completely
Why: New name, no old copy anywhere. Old files can stay cached for a year without harm.
Q: A 2 GB upload stops at 90%. What should have been done?
- [ ] Buy a faster server
- [x] Upload in parts and repeat only the ones that failed
- [ ] Store it in the database
Why: With parts, a broken line costs 8 MB and not 2 GB.
```
