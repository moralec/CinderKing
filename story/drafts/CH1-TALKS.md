# Chapter 1: deeper talks (draft 5 Dec, unsupervised; story/CHAPTER-1-EXTRAS.md)

Read by the story compiler like story/drafts/TALKS.md (STAGING "talks" in tools/story/emit_engine.py; that file's head has the
grammar). Mabel's store once the crypt is open (two more wares, data/shops.json `fenn-store-1`), and its answers on every talk of
hers in this pack: her line after the chapter had lost the store (a bug, fixed here). Brother Tobin's answer after the heather.

## talk mabel-fenn crypt

- when: crypt-open not:done:the-restless-crypt
> Going down into Tobin's crypt, are you? Then you'll want a lantern that won't blow out, and Mother Hesk's sheaf round your neck. I've put out both.

## reply mabel-fenn buy

- in: all
- ask: Let me see your wares
- opens: shop fenn-store-1 buy

## reply mabel-fenn sell

- in: all
- ask: I've things to sell
- opens: shop fenn-store-1 sell

## reply mabel-fenn bye

- in: all
- ask: Bye, Mabel
- leave: yes
> Bring my lantern back in one piece, dear. And yourself.

## reply brother-tobin heather

Not an answer to pick: a remark, the next time Rowan talks to him after the heather is laid, at any stage (once).

- in: notice
- when: laid-heather
> Did you, now. She'd have liked that. She picked it on the way up, and left half of it on strangers' graves.
> Said nobody should lie under bare grass just because their people were far away.

## Follow-ons while a mission is under way (the author, 11 Dec: "talking to the elder during her mission is not giving anything relevant. She should remind of the mission or something. It's important for all missions to have follow ons. Like in the first one")

Lost Things (Orwyn: "How are you getting on, lad?") and Rats in the Kettle (Pella, a line for each stage) already have them;
these are the other three: Elder Maren between giving The Restless Crypt and its end (in story/drafts/TALKS.md: this file's talks wait for
left-for-thornwood, and her answers are there), Hale while his charm is still down there,
Orwyn while Rowan carries one or two of the Watch's badges (a remark each, so his usual answers stay).

## talk hale key-found

Between the crypt key and the lamp (the talk audit of 15 Dec found Hale silent there: up his yew with no talk; the author: "All of
them"). He comes down for the lamp when Rowan walks to the path (ch1-hale-lamp).

- when: left-for-thornwood stage:the-restless-crypt:3 not:hale-lamp
> You found the key? In there? Then you'll want a light for the stairs.
> Wait on the path. I'll come down for that. Not for much else.

## talk hale charm-still

- when: left-for-thornwood stage:hales-charm:1
> Did you see it down there? The straw sheaf, on a red thread.
> I'm not going back for it. Not ever. But I'd like it back.

## reply orwyn badge-one

- in: notice
- when: stage:watch-badges:1
> A badge with a lamp on it. I wore one like that, once. Not that one. That one is far older.
> The watch walked in threes, lad. Where you found one, the other two won't be far.

## reply orwyn badge-two

- in: notice
- when: stage:watch-badges:2
> Two of them now. There's one more of that patrol somewhere, lad.
