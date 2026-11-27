# Local image generation on the Cinder King GPUs

Researched 2026-11-26 by a research agent (web only; nothing installed or run). Every figure cites its source; **unconfirmed** marks what no
source settled (no estimate put in its place). Asked by the author: "investigate the possibility of using local image generation models
... both broad and models that can do anything like [Z-Image], models that support image to image, and more smaller but specialized
models like something similar to retro diffusion", with a 22 GB card coming (46 GB in all).

Machine (checked 26 Nov): Quadro RTX 4000 8 GB + Tesla T4 16 GB, both Turing (compute 7.5: fast fp16, no bf16, no FP8); 125 GB RAM; dual
Xeon X5690 (no AVX2). The 22 GB card is probably a modded RTX 2080 Ti (also Turing). The GPUs are shared with the coding LLM (GPU lease).

## 0. Short answer

- **General model: yes.** Z-Image-Turbo (the "set image" model: 6B, Apache-2.0, released 26 Nov 2025) runs in fp16 under ComfyUI with
  `--force-fp16 --disable-comfy-compiler` (plain fp16 gives black images; Z-Image **Base** fails in fp16). 1024²: **39 s warm on the T4**
  (about 102 s for the first image of a session), **16.9 s on a 2080 Ti 22G** (54.2 s in fp32).
- **Editing with references: yes, at small scale.** FLUX.2 klein 4B (Apache-2.0, Jan 2026): text-to-image and single/multi-reference edits,
  about 12-15 s a 1024² request on a T4 in fp16, about 13 GB. FLUX 3 Image Klein (5.6B, 15 Oct 2026; free commercial use under $5M yearly
  revenue): 34-38 s an image, about 96 s an edit on a T4, 9.1 GB peak.
- **Heavy 20B editors: poor fit for Turing.** Qwen-Image-Edit-2511 (Apache) overflows in fp16; the ComfyUI fix is unmerged; base Qwen-Image
  Q4 took about 103 s an image on 2x T4. Wait for the 22 GB card or a bf16 card. Excluded by licence: Qwen-Image 2.1, FLUX.1 Kontext dev,
  FLUX.2 klein 9B. Z-Image-Edit is not released.
- **Pixel art:** RD Flow 64 (Retro Diffusion, 24 Nov 2026): 271M, 64x64, locked palettes, real transparency; the **model is non-commercial**
  and its outputs may be sold but **may not be used to train AI**: ask Retro Diffusion before using it for game assets. Apache LoRAs exist:
  a Z-Image pixel-art LoRA (tarn59) and a klein-base-4B walk-sheet LoRA (svntax: 32 px, 4 directions). Clean-up: unfake / proper-pixel-art
  (snap to a true pixel grid), BiRefNet (MIT) for backgrounds; avoid RMBG-2.0 (non-commercial).
- **Several cards:** no tool runs one model on several cards in parallel. ComfyUI-MultiGPU puts the text encoder and VAE on another card;
  stable-diffusion.cpp does the same (`--backend diffusion=CUDA0,te=CUDA1`) and can split a model's blocks across cards (tested on 2x T4).
- **The 22 GB card on Turing adds room, not new abilities** (model and encoder loaded together; 20B models fit). An Ampere-or-newer card
  would add bf16, which makes LoRA training on Klein / Z-Image practical: the biggest difference another card would make.
- **Cost:** the money saved is small (a $1-3 session). Local pays off in unlimited retries, privacy and a style LoRA trained on our own
  art; the catch is that image jobs take the GPUs from the coding LLM.

## 1. Candidates

### 1a. General generators and editors

| Model | What | Size / VRAM | Turing | Speed (1024²) | Licence | Fit |
|---|---|---|---|---|---|---|
| Z-Image-Turbo | 6B distilled, 8 steps, CFG off; encoder Qwen3-4B | bf16 12.3 GB + encoder 8 GB [K]; GGUF Q4_K_M 4.98 GB, Q8_0 7.22 GB [J]; "fits within 16G" [Z] (on a T4 the encoder reloads [K]) | fp16 OK in ComfyUI with the two flags [K][I12176]; plain fp16 black [Z14]; Base fails [I12176]; stable-diffusion.cpp supports it since 2025-12-01 [SD] (fp16 there unconfirmed) | 2080 Ti 22G 16.9 s fp16 / 54.2 s fp32 [M]; T4 39 s warm, 18 s at 768², first image 102 s, int8 split 60 s [K] | Apache-2.0 [Z] | **best first try** |
| FLUX.2 klein 4B | generation + single/multi-reference edits | Q8 GGUF about 4.3 GB [KG]; about 13 GB (HF card), README says about 8 GB [F2] | fp16 works on a T4 [U1] | T4 fp16, 4 steps: 2.29-2.41 s a step, 11.9-15.3 s a request [U1] | Apache-2.0 (9B is non-commercial); 15 Jan 2026 [F2] | **the licence-clean editor that fits a T4** |
| FLUX 3 Image Klein | 5.6B; generation, editing, up to 10 references, box placement [VB] | Q4 3.9 GB, Q8 6.1 GB; 8.0 GB on an L4 (stable-diffusion.cpp), 9.1 GB peak in a T4 edit [U3] | T4 fp16 with INT8 weights, Unsloth 2026.11.5+ [U3] | T4 34-38 s an image, about 96 s an edit [U3] | FLUX Kommunity (free under $5M revenue), gated; 15 Oct 2026 [VB] | strong, slower than klein 4B |
| Qwen-Image-Edit-2511 | 20B editor, best character consistency, several inputs [QE] | Q4_K_M fits 16 GB (about 30 s on an RTX 5060 Ti) [QN] | fp16 NaN/black [C11865]; partial-fp16 patch unmerged [P12522] | no Turing figure for 2511; base Qwen-Image Q4 on 2x T4 about 103 s warm [U2]; V100 with the patch 23 s at 512² [P12522] | Apache-2.0; 23 Dec 2025 [QE][GZ] | wait for the 22 GB / a bf16 card |

Excluded or unavailable: Qwen-Image 2.1 (research licence) [Q21L]; FLUX.1 Kontext dev (non-commercial) [KX]; FLUX.2 klein 9B (about 29 GB,
non-commercial) [F2]; Z-Image-Edit (not released) [ZE]. Not researched: OmniGen, HiDream-E1, Step1X-Edit, IP-Adapter.

### 1b. Pixel art

| Piece | What | Notes | Licence |
|---|---|---|---|
| RD Flow 64 (Retro Diffusion) | 64x64 pixel art, one palette colour per pixel, binary transparency, lockable palettes [RD] | 271M (542 MB) + 6.2 GB encoder; 6.6 GB peak and 0.7 s for 4 images on a 4090; bf16 or fp32 [RDH]; Turing run unconfirmed | model and fine-tunes non-commercial; outputs may be sold, not used to train AI [RDH]: **ask RD first** |
| tarn59 pixel-art LoRA (Z-Image-Turbo) | pixel style for Z-Image | | Apache-2.0 [PL] |
| svntax walk-sheet LoRA (klein base 4B) | 32 px characters, 4x4 sheet, 4 directions; generate at 512², downscale x4 | | Apache-2.0 [SV] |
| Limbicnation pixel-art-lora, fal 2x2 sprite-sheet LoRA (klein 4B) | | | unconfirmed [LB] |
| pixel-art-xl (SDXL) | | | OpenRAIL-M [NX] |
| unfake / proper-pixel-art | grid detection, palette locking: snap to a true pixel grid | | [UF][PPA] |
| BiRefNet | background removal; 3.5 GB fp16; 152 ms on a V100 | | MIT code [BR] (avoid RMBG-2.0: CC BY-NC [RM]) |

### 1c. Consistency and outpainting

Multi-reference editing is built into Klein [F2][VB]; Qwen-Image-Edit-2511 is best for consistency but a poor fit for Turing. A LoRA is the
dependable way to keep one character across pictures. **No local equivalent found** for the pixel-keeping strip outpainting we get from
kie.ai's nano-banana-2-1.

## 2. What fits where

| Card | What runs |
|---|---|
| RTX 4000, 8 GB | text encoders; klein 4B as Q8 GGUF (anecdotal) [KG]; FLUX 3 Klein at 8.0 GB (tight) [U3]; BiRefNet; RD Flow 64's drawing model |
| T4, 16 GB | Z-Image-Turbo (encoder reloads unless it sits on the RTX 4000); klein 4B; FLUX 3 Klein; RD Flow 64; SDXL LoRA training |
| 22 GB card | Z-Image with model + encoder loaded together (20.3 GB by file sizes; untested); Qwen-Image-Edit-2511 split with stable-diffusion.cpp [U2]; Klein LoRA training (24 GB recommended [KL]; unproven on Turing) |
| Out | klein 9B, Qwen-Image 2.1, RMBG-2.0, Z-Image LoRA training on Turing |

Multi-GPU tools: ComfyUI-MultiGPU (encoder/VAE loaders on any GPU, DisTorch layer offload; steps still run one after another) [MG];
stable-diffusion.cpp `--backend diffusion=CUDA0,te=CUDA1,vae=CUDA1`, or `diffusion=CUDA0&CUDA1 --max-vram` to split blocks (2x T4: 144 s
split vs 149-155 s on one card) [U2]; diffusers `device_map="balanced"` (experimental) [DF].

## 3. LoRA training (our own style)

- **SDXL on the T4 in fp16 (kohya / OneTrainer): yes** [KT][KW]; T4 time unconfirmed (a V100 takes about 1 h for 2000 steps [KT]).
- **Klein 4B (ai-toolkit):** 24 GB recommended [KL]; FLUX models are unstable in fp16 [AT]; Unsloth refuses a T4 [U3].
- **Z-Image (OneTrainer): blocked on Turing** (dtype mismatch, crashing presets) [OT1299][OT1535].
- **Ampere or newer** gives bf16 (compute 8.0+ [BF][U3]); FP8 needs Ada or newer [OT1535].
- **Data rights:** RD Flow 64 outputs may not be used for training; whether the cloud services allow training on their outputs is unconfirmed.

## 4. Cost

Cloud: a $1-3 session buys about 7-100 images. Local, 100 Z-Image images: about 28 min on the 22 GB card or 65 min on the T4; 100 klein
images on the T4 about 20-25 min. The T4 draws 70 W [U1]: electricity negligible. Real costs: GPU time taken from the coding LLM, setup,
about 100 s for the first image after a load. At one session a day the saving is about $365-1,100 a year (from our own spend figures).
Verdict: worth it for retries, privacy and a style LoRA; keep RD for final sprites until local beats it side by side.

## 5. Recommendation

1. **ComfyUI on the T4** (`--force-fp16 --disable-comfy-compiler`): `z_image_turbo_bf16.safetensors`, `qwen_3_4b.safetensors`,
   `ae.safetensors` [CZ] + the tarn59 LoRA [PL]; lumina2 CLIPLoader, shift 3, res_multistep, 8 steps, CFG off [K]. Optionally the encoder on
   the RTX 4000 as a GGUF (ComfyUI-MultiGPU). Test: 10 real asset prompts, cleaned with unfake and BiRefNet, side by side with RD and Gemini.
2. **Then klein 4B + the svntax walk-sheet LoRA** for edits and outpainting.
3. **RD Flow 64:** the licence answer in writing first.
4. **GPU lease:** check that ComfyUI can be stopped or made to free VRAM between jobs (unconfirmed).

When the 22 GB card arrives: **if a Turing 2080 Ti**, Z-Image there (about 17 s an image), Klein edits on the T4, encoders and BiRefNet on
the RTX 4000; try Qwen-Edit-2511 with stable-diffusion.cpp (expect 100 s+ an image); train an SDXL LoRA. **If Ampere or newer**, train our
style LoRA on Klein 4B or Z-Image, and run Qwen-Edit-2511 normally.

## Not confirmed

SDXL speed on a T4; Qwen-Edit-2511 speed on Turing; RD Flow 64 on Turing; whether cloud outputs may be used for training; whether ComfyUI
frees VRAM on request for the GPU lease.

## Sources

[Z] https://huggingface.co/Tongyi-MAI/Z-Image-Turbo · [ZS] https://rits.shanghai.nyu.edu/ai/z-image-alibabas-efficient-6b-open-source-image-generation-model/ · [Z14] https://github.com/Tongyi-MAI/Z-Image/issues/14 · [I12176] https://github.com/Comfy-Org/ComfyUI/issues/12176 · [ZE] https://localaimaster.com/blog/z-image-base-edit-guide · [M] https://ai-muninn.com/en/blog/turing-unlock-2080ti-fp16-tensor-core · [K] https://github.com/KodeIsFun/run-z-image-on-free-colab · [J] https://huggingface.co/jayn7/Z-Image-Turbo-GGUF · [CZ] https://docs.comfy.org/tutorials/image/z-image/z-image-turbo · [F2] https://raw.githubusercontent.com/black-forest-labs/flux2/HEAD/README.md , https://huggingface.co/black-forest-labs/FLUX.2-klein-9B · [KG] https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF/discussions/2 , https://civitai.com/models/2320093 · [U1] https://github.com/unslothai/unsloth/pull/12503 · [U3] https://unsloth.ai/docs/models/flux-3 · [VB] https://venturebeat.com/technology/black-forest-labs-opens-flux-3-image-klein-weights-with-free-commercial-use-limited-to-smaller-businesses · [QE] https://huggingface.co/Qwen/Qwen-Image-Edit-2511 · [GZ] https://gigazine.net/gsc_news/en/20251224-qwen-image-edit-2511 · [QN] https://note.com/mayu_hiraizumi/n/n89a343aa1f49?hl=en · [C11865] https://github.com/Comfy-Org/ComfyUI/issues/11865 · [P12522] https://github.com/Comfy-Org/ComfyUI/pull/12522 · [CQ] https://huggingface.co/city96/Qwen-Image-gguf/discussions/8 · [U2] https://github.com/unslothai/unsloth/pull/17276 · [Q21L] https://github.com/QwenLM/Qwen-Image-2.1/blob/main/LICENSE · [KX] https://bfl.ai/legal/non-commercial-license-terms · [SD] https://github.com/leejet/stable-diffusion.cpp · [RD] https://retrodiffusion.ai/blog/rd-flow-64-technical-report · [RDH] https://huggingface.co/Retro-Diffusion/rd-flow-64 · [PL] https://huggingface.co/tarn59/pixel_art_style_lora_z_image_turbo · [SV] https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_small_lora_v1 · [LB] https://huggingface.co/limbicnation/pixel-art-lora · [NX] https://huggingface.co/nerijs/pixel-art-xl · [UF] https://pypi.org/project/unfake/ · [PPA] https://pypi.org/project/proper-pixel-art/ · [BR] https://github.com/ZhengPeng7/BiRefNet · [RM] https://huggingface.co/briaai/rmbg-2.0 · [MG] https://github.com/pollockjj/ComfyUI-MultiGPU · [DF] https://huggingface.co/docs/diffusers/main/en/training/distributed_inference · [KL] https://huggingface.co/blog/black-forest-labs/flux-2-klein-lora · [AT] https://deepwiki.com/ostris/ai-toolkit/2.4-training-configuration · [KT] https://huggingface.co/spaces/mvp-lab/SyncAI/blob/main/train_lora.py , https://education.civitai.com/sdxl-1-0-training-overview · [KW] https://github.com/bmaltais/kohya_ss/wiki/LoRA-training-parameters · [OT1299] https://github.com/Nerogar/OneTrainer/discussions/1299 · [OT1535] https://github.com/Nerogar/OneTrainer/issues/1535 · [BF] https://huggingface.co/my-ai-stack/Stack-2-9-finetuned/commit/bdf34ba766c828c935cc70eaa9bf8cd58f414ed8
