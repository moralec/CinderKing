# Voices

Every file here is speech made by text-to-speech from the game's own text (tools/voice/make.py; docs/designs/narration). No voice is
cloned from a recording of a real person.

- Model: Kokoro-82M by hexgrad, https://huggingface.co/hexgrad/Kokoro-82M
- Licence: Apache 2.0 (the model card, read 3 Dec 2026: "License: apache-2.0"; "This is an Apache-licensed model, and Kokoro has
  been deployed in numerous projects and commercial APIs."). The card puts no limit on using or sharing the speech it makes. Its
  per-voice notes (VOICES.md) add CC BY only to Japanese and French voices, none of which is used here.
- Training data, per the card: "trained exclusively on permissive/non-copyrighted audio data and IPA phoneme labels".
- Voices used: bm_lewis (Orwyn), bf_isabella (Elder Maren), bf_lily (Pella Thrushcombe), bf_emma (Mabel Fenn), bm_fable (Old
  Hollis), bm_george (the narrator).
- Made with voicebox, the speech service on the Mac Pro, 3 Dec 2026. Which file says what: manifest.json.
