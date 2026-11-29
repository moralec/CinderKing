# Step 877: systems/talk.js, the face holds still through a conversation

Change `systems/talk.js` only.

The author, 29 Nov: "make sure the character pictures (when they speak) don't move around every screen."

When `measure.stick_ms` (`engine.content.layouts.talk.measure.stick_ms`) is set:
1. the box keeps one top through a conversation: each page is drawn at `top = min(its own fitPage top, the kept top)`, and that top is
   kept; the box's height is then `measure.bottom - top` (its bottom stays where it was). The face, the rows and the replies are placed
   from that top exactly as now (the replies stay under the rows; any room left is at the bottom).
2. `say(pages, who, ...)` measures all its pages before drawing the first (each page's top as `fitPage` gives it, with that page's
   name and face) and starts from the smallest top, so every page of one say is drawn at the same top.
3. A conversation is a run of say/choose calls that each open within `stick_ms` (by `engine.clock.now()`) of the last box closing; a
   say or choose that opens later forgets the kept top and starts afresh. Record the time in the clean-up (`finally`) of say and choose.
When `stick_ms` is not set, nothing changes: each page is drawn at its own `fitPage` top and height, as today.

This is the reference (a diff against today's file):

```diff
--- /home/moralec/Work/CinderKing/game-v2/systems/talk.js	2026-11-29 11:54:26.002079571 +0100
+++ /tmp/claude-1000/-home-moralec-Work-CinderKing/571296d7-a4ac-4d8f-861b-58e527e637f6/scratchpad/h876/systems/talk.js	2026-11-29 14:40:08.607387442 +0100
@@ -14,6 +14,11 @@
   const ink = hex(layout.ink);
   let openFlag = false;
   let handles = [];
+  // The face holds still through a conversation (step 877; the author, 29 Nov): with measure.stick_ms set, the box keeps its top
+  // (null: none yet) while each new say or choose opens within stick_ms of the last box closing; it may grow taller, never shorter.
+  let stickTop = null;
+  let closedAt = -Infinity;
+  const sticks = () => measure.stick_ms != null;
 
   function destroyAll() {
     for (const h of handles) h.destroy();
@@ -23,6 +28,28 @@
   // One box at a time: a second say/choose would draw over the first and steal its keys.
   function claim() {
     if (openFlag) throw new Error('the talk box is already open');
+    if (!sticks() || engine.clock.now() - closedAt > measure.stick_ms) stickTop = null;
+  }
+
+  /** Mark the box closed (the start of the stick_ms window). */
+  function closed() {
+    closedAt = engine.clock.now();
+  }
+
+  /** The speaker's name and whether a face is drawn, for a page said by `who`. */
+  function speakerOf(page, who) {
+    const isNarration = page !== null && typeof page === 'object';
+    if (isNarration || !who) return { name: null, hasFace: false };
+    const speaker = who === cast.hero.id ? cast.hero : cast.people[who];
+    if (!speaker) throw new Error('unknown person: "' + who + '"');
+    return { name: speaker.short || speaker.name, hasFace: Boolean(speaker.portrait) };
+  }
+
+  /** The top a page's box needs (as drawPage would draw it alone). */
+  function topOf(page, who, replies = []) {
+    const { name, hasFace } = speakerOf(page, who);
+    const text = page !== null && typeof page === 'object' ? page.text : (page || '');
+    return fitPage({ name, text, replies, face: hasFace }, measure).top;
   }
 
   /** The (i) help tab above the box (layouts talk.help): a dark tab, a gold disc with its letter, the rows. */
@@ -69,8 +96,13 @@
       await engine.screen.loadImage(faceKey, speaker.portrait + '-' + moodVal + '.png');
     }
 
-    const top = fit.top;
-    const h = fit.height;
+    // With stick_ms, the box keeps the conversation's top (or grows taller): its bottom stays at measure.bottom.
+    let top = fit.top;
+    if (sticks()) {
+      if (stickTop != null) top = Math.min(top, stickTop);
+      stickTop = top;
+    }
+    const h = sticks() ? measure.bottom - top : fit.height;
 
     // Determine if this is a game-message page (no speaker).
     const isGame = !speaker;
@@ -229,6 +261,8 @@
     };
     engine.input.push(mode);
     openFlag = true;
+    // Every page of this say at the tallest one's top, so the face holds still from page to page.
+    if (sticks()) for (const page of pages) stickTop = Math.min(stickTop ?? Infinity, topOf(page, who));
 
     let threw = false;
     try {
@@ -247,6 +281,7 @@
       destroyAll();
       engine.input.pop(mode);
       openFlag = false;
+      closed();
     }
     return picked;
   }
@@ -297,6 +332,7 @@
       destroyAll();
       engine.input.pop(mode);
       openFlag = false;
+      closed();
     }
   }
 
```
