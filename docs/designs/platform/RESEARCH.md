# The Cinder King on PC and the ANBERNIC RG40XXV: research report

Researched 26 Nov 2026 by a research agent (web only; nothing installed). Input to the coming platform design. Asked by the author: ship as
an executable for PC and the RG40XXV; Godot or LÖVE likely; native 640x480?; also Game Boy and other emulated consoles; deciding criterion
"Let's find the easiest path." Every figure has its source; **unconfirmed** marks what no source settled.

## Summary

**The device.** The RG40XXV runs 64-bit Linux (confirmed): Allwinner H700 (4x Cortex-A53 1.5 GHz), Mali-G31 MP2 (hardware OpenGL ES 3.2 /
Vulkan), 1 GB RAM, 4-inch 640x480 (4:3), d-pad, ABXY, two pairs of shoulder buttons, one stick. PortMaster supports it on Knulli, ROCKNIX
and muOS (not stock firmware), with shared runtimes Godot 3 (FRT), Godot 4.2.2-4.7.1 and LÖVE 11.5.

**The finding that changes the question.** A new MIT runtime, **Powerboat** (V8 + WebGL1/Canvas2D/Web Audio/Gamepad/fetch/localStorage),
runs HTML5 games (Phaser among them) on PortMaster handhelds; tested on the RG CubeXX (same H700). Very young: 6 commits, 0 stars, no
releases, packaging unfinished; only a Phaser 2 game listed; Phaser 3 has test scenes only. Older PortMaster guidance: browser runtimes
(Electron, NW.js) "use too much RAM" on these devices.

**Resolution.** 640x480 = 2.5x our 256x192 (borders at 2x, or uneven pixels). **320x240 at 2x fills the screen exactly**, keeps every 16 px
tile, the 37 px hero and the 64x64 portraits, and scales cleanly on PC (4x = 1280x960 on 1080p, 6x = 1920x1440 on 1440p). Native 640x480
art is the most expensive and buys nothing in this style.

**Retro consoles.** Each is a full rewrite plus redrawn art under hard colour/tile/sprite limits. SNES is closest in size (256x224) but has
the least mature toolchain (PVSnesLib); GB Studio is the easiest retro tool but cuts the most (160x144, 4 colours per palette, about 255
characters per text string). None is the easiest path.

**Ranking, easiest first:** 1. keep Phaser (PC via Electron/NW.js, device via Powerboat; no port; the headless Chromium suite stays);
2. LÖVE 11.5 (Lua); 3. Godot 4 Compatibility (GDScript); 4. retro targets. Godot is the better fallback if the browser build for the board
matters; LÖVE if device performance matters.

**Easiest path:** keep Phaser, internal resolution 320x240. **Main risk:** Powerboat may not run Phaser 3 + rexUI well enough on the H700.
Settle it with a one-day proof on the device before committing; if it fails, port to Godot 4 or LÖVE at 320x240.

## 1. ANBERNIC RG40XXV

| Item | Finding | Source |
|---|---|---|
| Chip / CPU | Allwinner H700, 4x Cortex-A53 1.5 GHz | [Notebookcheck](https://www.notebookcheck.net/Anbernic-RG40XX-V-released-globally-with-pocket-sized-dimensions-and-budget-friendly-pricing-aimed-at-emulating-up-to-Dreamcast-PlayStation-and-N64-games.879839.0.html) |
| GPU | Mali-G31 MP2 ("the smallest GPU to support OpenGL ES 3.2 and Vulkan"); on these firmwares Vulkan only via malisx2 or Mesa's experimental PanVk | [Arm](https://www.arm.com/products/silicon-ip-multimedia/gpu/mali-g31), [malisx2](https://newreleases.io/project/github/bmdhacks/malisx2/release/v0.5.1), [Mesa](https://docs.mesa3d.org/drivers/panfrost.html) |
| GL as shipped | Knulli: "Mali G31 (GL driver)", BSP kernel 4.9.170 | [Knulli](https://knulli.org/devices/anbernic/rg40xx-v) |
| RAM / screen / controls | 1 GB LPDDR4; 4-inch IPS 640x480; d-pad, ABXY, 2x2 shoulders, one stick | Notebookcheck, [PortMaster](https://portmaster.games/installation/supported-handhelds/) |
| Stock OS | "Linux 64-bit"; Wi-Fi 802.11ac, BT 4.2 | Anbernic page via search summary (direct fetch 429) |
| Custom firmware | Knulli, ROCKNIX (H700 image), muOS; ArkOS not for H700 | PortMaster, [ROCKNIX H700](https://rocknix.org/configure/h700-installation/) |
| Stock firmware + PortMaster | "Not supported; ports will break" | [bmdhacks gist](https://gist.github.com/bmdhacks/f26dbb60dc0ff0b9bc8e043fac8b813b/e8e26efdd1272c55e00eac1f806a924cfc0fd35b) |
| Emulation | "everything up to the PS1 era works great" | [Retro Dodo](https://retrododo.com/anbernic-rg40xx-v-review/) |
| Same-chip siblings | RG28XX, RG34XX(SP), RG35XX H/Plus/SP, RG40XX H, RG CubeXX | PortMaster |

HTML5 on the device: no stock browser found (unconfirmed). **Powerboat** (Rust + V8; RPG Maker MV/MZ, Construct, Phaser, NW.js; CubeXX:
Moonstone Island 29-32 fps, an RPG Maker MZ game about 30 fps; V8 heap 163-205 MB) [GitHub](https://github.com/Knifethrower/powerboat);
**PMJS** (OMORI port, GLES 3.0) [GitHub](https://github.com/AbdullahTrees/omori-pmjs); **quixjs** (JavaScriptCore + GLES2, CrossCode)
[GitHub](https://github.com/ruslan-k/crosscode-portmaster-tsps); Electron / NW.js impractical on 1 GB (gist).

## 2. PortMaster

Godot runtimes: FRT (Godot 3) 2.1.6-3.6 (and 4.0.4); native Godot 4 under Weston 4.2.2-4.7.1 (`--rendering-driver opengl3_es`); "Godot 3 is
the smoother target where you have the choice", "Lower-end devices struggle with Godot 4" [PortMaster Godot](https://portmaster.games/contribute/porting/engines/godot/).
LÖVE: `love_11.5` shared (aarch64, x86_64; do not bundle) [PortMaster LÖVE](https://portmaster.games/contribute/porting/engines/love2d/).
Package: `ports/<Name>/` + `<Name>.sh`, `port.json`, `gameinfo.xml`, 640x480 screenshot, README, `licenses/`; tested on the major
firmwares at 640x480; licence files for every component [Packaging](https://portmaster.games/contribute/porting/packaging/). Input:
`gptokeyb` maps pad buttons to keys, so **a keyboard-only game works unchanged**. Runtimes download online; offline via `.squashfs`
[runtimes](https://jantrueno.github.io/PortMaster-Wiki/installation/runtimes); user install via the PortMaster app (detail unconfirmed).

## 3. Godot on the H700

Dome Keeper (Godot 4.3 + Weston) on an RG35XX H: 60 fps title, 28-34 fps play, about 3.5 min first start [domekeeper-portmaster](https://github.com/crxssrazr93/domekeeper-portmaster).
Godot 2D fine, Godot 4 "fillrate-heavy" (gist). Memory unconfirmed. Integer stretch mode since 4.2 [docs](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html).
Web export without threads since 4.3; audio-crackle reports [blog](https://godotengine.org/article/progress-report-web-export-in-4-3/).
`--headless` has a dummy renderer (no screen capture; Xvfb or a bridge needed); GdUnit4 Scene Runner simulates keys and frames
[ask](https://ask.godotengine.org/150510/godot-headless-not-same-godot-window-cant-render-the-backend), [GdUnit4](https://mikeschulze.github.io/gdUnit4/advanced_testing/sceneRunner). Official ARM64 export templates for 4.x.

## 4. LÖVE on the H700

11.5 shared runtime; no measured H700 figures; Balatro runs via PortMaster on an RG35XX SP [80.lv](https://80.lv/articles/balatro-running-on-game-boy-advance-sp-looking-emulator).
`.love` zip; saves via `XDG_DATA_HOME`; gamepad via SDL or gptokeyb. Web: love.js community players 11.3-11.5, 12.0 experimental, audio
complaints [2dengine/love.js](https://github.com/2dengine/love.js). Headless: needs the window module, so Xvfb + own input hook
[wiki](https://www.love2d.org/wiki/Config_Files). Pixel-perfect scaling in code (no built-in mode found, unconfirmed).

## 5. Keeping Phaser

| Target | Option | Size / memory | Verdict |
|---|---|---|---|
| PC | Electron | about 85-150 MB, idle 160-400 MB | trivial, same Chromium as the tests ([dev.to](https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4)) |
| PC | Tauri | about 3 MB; system WebView (WebKitGTK on Linux) may render differently (unconfirmed) | small, slight risk |
| Device | Powerboat | V8 heap 160-205 MB in one game; texture pool 32-256 MB | **plausible, unproven for Phaser 3** |
| Device | Electron / NW.js / WPE | | impractical on 1 GB |

The game fits Powerboat's offer (WebGL1/Canvas, fetch, localStorage, keys via gptokeyb). Unconfirmed: rexUI on its partial DOM; CSS-loaded
fonts (Press Start 2P).

## 6. Resolution

| Option | 640x480 screen | PC 1080p / 1440p | Art |
|---|---|---|---|
| Keep 256x192 | 2x = 512x384 with borders, or 2.5x uneven | 5x / 7x | none |
| **320x240** | **2x = 640x480 exactly** | 4x = 1280x960 / 6x = 1920x1440 | tiles, hero, portraits unchanged; view 16x12 -> 20x15 tiles; maps need the size or a camera clamp; text box 32 -> 40 columns; menus re-laid out |
| Native 640x480 | 1x | 2x / 3x | redraw all art at 2.5x; the look stops being Dragon Quest / Game Boy |

## 7. Retro consoles

| Target | Tools | Hardware | Closeness | Cuts | Testing |
|---|---|---|---|---|---|
| GBA | Butano (C++, zlib) / libtonc (C) | 240x160; 128 sprites up to 64x64; up to 511 colours; 256+32 KB RAM, 96 KB VRAM | about 15x10 tiles; portraits fit as sprites | painted maps -> tile sets; tighter text and menus | mGBA Lua ([mGBA](https://mgba.io/docs/scripting.html)) |
| SNES | PVSnesLib (C, tcc fork) | 256x224; 256 of 32,768 colours | closest | palette limits; least mature compiler | unconfirmed |
| Mega Drive | SGDK 2.00 (C, MIT) | 320x224; 61 of 512 colours | width good | re-palette everything | unconfirmed |
| GB/GBC | GB Studio 4.3.x (visual; `.gbsres` JSON; web export) / GBDK-2020 4.5.0 (C) | 160x144; 4 colours a palette | far | painted maps, portraits, long text (about 255 chars a string), D&D battles rebuilt | mGBA Lua ([GB Studio](https://github.com/chrismaltby/gb-studio/blob/main/CHANGELOG.md), [Pan Docs](https://gbdev.io/pandocs/OAM.html)) |
| TIC-80 / PICO-8 | Lua | 240x136 / 16 colours, 64 KB carts | far | nearly everything | ([Batocera](https://wiki.batocera.org/systems:tic80)) |

No shipped Butano/SGDK/PVSnesLib RPG found (unconfirmed).

## 8. Porting effort and the local model

| Path | Code | Data / art / text | Local 35B | Headless tests |
|---|---|---|---|---|
| Phaser (stay) | none; a 320x240 layout pass + a Powerboat launcher | unchanged | JS is the largest-data language (Stack v2: JS 17.0%, C++ 5.4%, Lua 0.5%; [arXiv 2508.04865](https://arxiv.org/html/2508.04865)) | suite unchanged |
| LÖVE | rewrite ~150 files in Lua | JSON via a library; art/text unchanged | small models "comparatively high" on Lua ([ESEM 2026](https://drops.dagstuhl.de/storage/00lipics/lipics-vol394-esem2026/LIPIcs.ESEM.2026.44/LIPIcs.ESEM.2026.44.pdf)) | build Xvfb + input hook; rewrite 125 tests |
| Godot 4 | rewrite in GDScript + scenes | JSON native | drift to Godot 3 syntax; Qwen3-8B 38%, Qwen3.5-9B 73% on Godot 4 tasks ([blugart](https://blugart.dev/blog/fine-tuning-godot-gdscript-specialist/), [summerengine](https://www.summerengine.com/blog/best-llm-for-godot)) | GdUnit4 + Xvfb; rewrite tests |
| Retro | full rewrite in C/C++ or visual editor | ROM banks; all art redone | niche SDKs (unconfirmed) | mGBA Lua for GB/GBA |

Relative effort: stay < LÖVE ≈ Godot < GB Studio < GBA/SGDK < SNES.

## 9. Recommendation

1. **Phaser at 320x240: PC via Electron, RG40XXV via Powerboat on PortMaster** (lowest effort; high device risk). 2. LÖVE 11.5 at 320x240.
3. Godot 4 (or 3.6) at 320x240. 4. GB Studio. 5. GBA > Mega Drive > SNES.

**Easiest path:** keep Phaser; canvas 320x240 with integer scaling (2x device, 4x/6x PC); Electron on PC; on the device a PortMaster folder
running Powerboat with gptokeyb. **Main risk:** Powerboat does not run Phaser 3 + rexUI acceptably on the 1 GB H700. **Fallback:** Godot 4
Compatibility at 320x240 (LÖVE if device frame rate matters more than one web build).

**First steps:** (1) one-day proof on the device, no game changes: muOS or Knulli + PortMaster; build Powerboat for aarch64; a stripped copy
(one map, the hero walking, one conversation box with portrait and reply); gptokeyb for d-pad and A/B; measure fps and RAM; check fetch(),
localStorage and the font. (2) resolution card: 320x240, integer scaling, HUD/menus/text box re-laid out, suite screen reads updated.
(3) PC wrapper: Electron around index.html, same headless suite. If (1) fails, one day on the same proof in Godot 4 before choosing.
