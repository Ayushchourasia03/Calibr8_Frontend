## The task

"Design something like Google Drive or Dropbox: a folder that is the same on my laptop, my phone and the web. Files can be large, can be shared, and older versions can be brought back."

The uploading you already know. What is new: **many devices change the same thing, and some of them are offline.**

### Questions to ask

| You ask | Answer |
|---|---|
| How large can a file be? | 10 GB |
| What matters most? | A file may never be lost or silently overwritten |
| How quickly does a change reach my other device? | In a few seconds, when it is online |
| Do two people edit the same text at the same time? | No, that is Google Docs. We treat files as a whole |
| How long do we keep old versions? | 30 days |

## The numbers

5 crore users, 1 crore of them a day, on average 10 GB each: **500 PB**. So the price of storage matters more than anything else, and everything that avoids storing and sending pays off.

Changes: 1 crore people × 5 changes a day = 600 a second. The number of operations is small. The bytes are the problem, not the requests.

## Files become blocks

If you change one sentence in a presentation of 200 MB, the whole file should not travel again. So a file is cut into **blocks** of, say, 4 MB. Each block gets a name made from its content: a **hash** (SHA-256). The same content always has the same name.

```steps
version1: a1 b2 c3 d4 | | A file of 16 MB is four blocks. The list of names, `a1 b2 c3 d4`, **is** the file.
version2: a1 b2 *x9 d4 | | Somebody changes something in the third block. Only this one gets a new name.
upload: ~a1 ~b2 +x9 ~d4 | | The laptop asks "which of these do you not have?" The server answers "x9". 4 MB travel instead of 16.
version1: a1 b2 c3 d4 / version2: a1 b2 x9 d4 | | Both versions exist, and share three blocks. An old version costs only what was different.
```

Three gifts from one idea:

- **Less sending**: only changed blocks. If a line breaks, only the block in question is sent again.
- **Less storing**: if 10,000 people keep the same PDF, its blocks exist once. This is **deduplication**.
- **Safety**: after each download, work out the hash again. If it does not match, the block is broken.

One weakness: with fixed borders, a single letter added at the beginning moves **all** blocks. Clever programs therefore let the content decide where a block ends. Mention it, and do not go deeper unless asked.

## The data

- **Blocks** go to object storage, with their hash as the key. They never change.
- **Everything else** is small and has to be exact, so it is relational: `files` (name, folder, owner, newest version), `versions` (list of blocks, size, time, by whom), `devices`, `shares`.

Shard by owner. Almost every question is about one person's files.

The order of writing decides about safety: **first the blocks, then the version.** If the laptop dies in between, there are some unused blocks, but never a file with holes.

## The design

```diagram
col a:client Laptop ; _ ; b:client Phone
col s:files Block storage ; api:server File service ; n:socket Notify service
col _ ; m:data Files, versions ; q:queue Changes
a > api
a > s
api > m
m ~> q
q ~> n
b <> n
b > api
step a api m : The laptop notices a saved file, cuts it, and sends the list of names. The service answers which blocks are missing.
step a s : The laptop uploads the missing blocks directly to the storage, with a pre-signed address.
step a api m : Then it says: "version 8 of report.pptx, based on version 7, is this list". The service writes it down.
step m q n b : The phone has an open line. It hears: "something has changed for you". Not what, only that.
step b api m : The phone asks for all changes since its last number, and fetches the blocks it is missing.
```

As in the chat app, the open line is only a bell. Every account has a **growing number of changes**: the phone says "I am at 5,120" and gets everything after that. A device that has been off for three weeks works in exactly the same way as one that was off for three seconds.

## Hard part 1: two people change the same file

Asha changes `plan.xlsx` on the train, without a network. Meanwhile Ben changes the same file in the office. Both started from version 7.

- Ben saves: "version 8, based on 7". Fine.
- Asha comes online: "version 8, based on **7**". But the newest is already 8. **Conflict.**

The service notices it because every change says **what it is based on**. This is optimistic locking again: `UPDATE ... SET version = 8 WHERE id = 42 AND version = 7`.

And now? Never choose one and throw away the other. A program does not know which of the two tables is the right one. So both are kept: Ben's stays as `plan.xlsx`, and Asha's is saved as `plan (Asha's conflicted copy).xlsx`. It is not beautiful, but nobody loses an hour of work.

**The sentence to remember:** if a program cannot decide safely, it should keep both and ask.

(Google Docs solves it differently: it does not exchange files, but single changes, "insert an a at place 17", and can put them in an order that fits everybody. That is a question of its own.)

## Hard part 2: what the laptop has to do

Half of this design runs on the customer's computer. It has to:

- **Notice changes**, also those made while the program was not running. So it compares the folder with its own small database when it starts.
- **Wait a moment.** A program that saves every second should not cause 60 versions a minute.
- **Not wake itself up.** If it writes a file that came from the server, this is a change in the folder too. Without care it would be uploaded again, for ever.
- **Save in two steps**: load next to the old file, check the hash, and then swap. Then there is never a half file, even if the power goes.

## Hard part 3: sharing

Ben shares a folder with 200 people. Do not copy anything. A row in `shares` says "these people may read folder 9". Each access asks: does it belong to you, or is it shared with you, or is one of its parent folders shared with you?

Walking up the folders each time is slow, so the result is cached for some seconds. But when somebody is **removed** from a share, this must take effect quickly. So clear the cache then, and keep addresses for downloading short-lived.

Links "for everyone who has it" need a long random code, an optional password and an end date.

## Cheaper storage

500 PB in three copies would be 1.5 EB. What helps:

- **Cold files to cheaper storage.** Most files are never opened again after a month.
- **Calculate instead of copying**: cut a block into 10 pieces and work out 4 more from them. Any 10 of the 14 are enough to get it back. That survives the loss of 4 pieces and needs 1.4 times the space, not 3 times. It is called **erasure coding**.
- **Delete late.** A block may only go when no version uses it. Mark it first, and delete it weeks later. A mistake in this clean-up would be the worst accident this company can have.

## When things break

- **The notify service is down**: the devices also ask by themselves every few minutes. Changes arrive later, but they arrive.
- **The upload breaks off**: the blocks that have arrived are there. The laptop continues with the rest.
- **The database of an area dies**: a copy that the leader waits for takes over, as no version may be lost.
- **The customer deletes everything by mistake**, or a virus encrypts the folder: this is synchronised too, faithfully and quickly! That is why there are versions for 30 days and a button "set my whole folder back to yesterday".

```story
Moving half an exabyte while people use it
For years Dropbox kept the contents of its files at Amazon and only the details, such as names and versions, on its own machines. Then it built a block store of its own, called Magic Pocket, for more than 500 petabytes of data from 500 million registered people.
You cannot switch such a thing on overnight. In August 2014 it began to run in the dark: it did the real work next to the old system, and nobody depended on it yet. Only in February 2015 did it start to serve files alone.
Running the new system **beside** the old one and comparing both is the calmest way to replace something that must not lose anything.
Source: Dropbox, Inside the Magic Pocket | https://dropbox.tech/infrastructure/magic-pocket-infrastructure
```

```case
The folder that emptied itself
A customer took the disk out of an old laptop. The sync program started, found an empty folder, concluded that everything had been deleted, and reported 40,000 deletions. Within a minute the files were gone on all devices of the whole team.
They could be brought back. But afterwards the program got a new rule: if more than a few hundred files disappear at once, **stop and ask** the person. And if the folder itself is missing, this is an error and not a wish.
A program that carries out a large destructive action should be a little slow.
```

```think
Q: Deduplication across all customers saves much space. Which danger is in it?
A: If the laptop only sends the hash and the server says "I have that already", a stranger can **test** whether a certain file exists somewhere. Worse: if knowing the hash were enough, one could get a file without ever having had it.

Ways out: share blocks only within one account or company. Or let the laptop prove that it really has the whole block. If files are encrypted with a key of the customer, sharing between customers is impossible anyway.

Here, saving space stands against privacy. Say what you choose. For private files I would do without sharing between strangers.
```

```think
Q: A video file of 8 GB is renamed. What travels over the network, and what happens on the other devices?
A: No block at all. The name is a line in `files`, the content is the same list of hashes.

The other devices hear "file 42 now has this name" and rename it on their disk. For that the file needs a **number of its own** that does not depend on its name. Without it, renaming would look like "deleted and newly created": 8 GB to compare again, and the history would be lost.

The same is true for moving a folder with 10,000 files: one row changes, as the files only know the number of their folder.
```

```quiz
Q: A sentence is changed in a file of 200 MB. What is uploaded?
- [ ] The whole file
- [x] Only the blocks whose content has changed, and the new list
- [ ] Only the sentence
Why: Each block has a name made from its content. Equal names do not have to be sent again.
Q: How does the service notice that two people have changed the same version?
- [x] Each change names the version it is based on
- [ ] It compares the clocks of the laptops
- [ ] It asks both people
Why: If the newest version is no longer the one named, somebody was quicker.
Q: In which order are blocks and version written?
- [ ] First the version, so that others see it early
- [ ] The order does not matter
- [x] First the blocks, then the version
Why: Otherwise there would be versions that point at missing blocks.
Q: What does an open line to the phone carry?
- [ ] The changed files
- [x] A short hint that there is something new
- [ ] A complete list of all files
Why: The phone then asks for everything after its last number. So nothing is missed, even if hints get lost.
```
