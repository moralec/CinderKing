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
