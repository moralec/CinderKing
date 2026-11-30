# Card CK-161A: the screen in one place, then 320 x 240 (steps 384-400)

The author approved a 320 x 240 screen (27 Nov): twice the handheld's 640 x 480, four times on a 1080p PC screen. Steps 384-399 move every number that says how big the screen is into `js/screen.js` (`SCREEN`), one screen at a time, with **no visible change**. Step 400 changes that one line to 320 x 240. Card CK-161B then makes the map fill the screen with the new HUD.

Every step gives the exact lines to change. Change only those lines.
