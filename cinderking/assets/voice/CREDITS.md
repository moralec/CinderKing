# Voices

Every file here is AI-generated speech made by text-to-speech from the game's own text (tools/voice/make.py; docs/designs/narration).
No voice is cloned from a recording of a real person. The players are told so in the credits ("AI-generated voices").

- Model: OpenAI gpt-audio, through OpenRouter (https://openrouter.ai/openai/gpt-audio), since 9 Dec 2026. The author picked one voice
  per person from two takes a line (play notes #3): ash (Orwyn), sage (Elder Maren), nova (Pella Thrushcombe), marin (Mabel Fenn),
  fable (Old Hollis), cedar (Brother Tobin), verse (Hale). Each person's direction (age, mood, accent): tools/voice/directions.json.
- Terms: OpenAI's terms assign the output to the user; its usage policies ask that people hearing a TTS voice be told it is
  AI-generated, which the credits do.
- Before 9 Dec: Kokoro-82M by hexgrad (Apache 2.0) through voicebox, the speech service on the Mac Pro; no Kokoro file is left.
- Which file says what, and which take: manifest.json.

- **The narrator, 11 Dec 2026:** the twelve cover lines (manifest rows "narrator cover-prologue" and "narrator cover-ch1") were made
  quicker from the picked takes, with no new speech: pauses over 0.2 s cut to 0.18 s, 0.3 s of silence at the end, then 10% faster
  with the pitch kept. The author picked this from four versions ("C. Shorter pauses and a little faster"). ffmpeg filter:
  `silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-30dB:stop_silence=0.18,apad=pad_dur=0.3,atempo=1.1`

- **The narrator, 17 Dec 2026:** the twelve cover lines remade in sage with the same direction, at her own pace and with no echo
  (tools/voice/make.py: trim, even loudness, 0.6 s pause after). The author picked "B. Same voice, natural" from 14 versions
  (gpt-audio sage, ballad, fable, onyx; Kokoro bm_george, bm_fable, bf_emma, bf_isabella). The two lines of that test are its own
  takes; "The old folk ..." was made twice, the first take dropped "The".
