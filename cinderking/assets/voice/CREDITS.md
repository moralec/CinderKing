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
