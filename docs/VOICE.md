# The Learning Garage voice

The app used the device's own text-to-speech, which sounds robotic on most tablets. It now plays recorded clips of one natural voice.

| Id | Requirement | How |
|---|---|---|
| VOI-01 | Every line the early learning app says, and every School question read aloud, has a recording | `scripts/voice/collect.mjs` finds the lines, `tests/voice.mjs` checks them |
| VOI-02 | Two voices never mix in one line: if any piece is missing, the whole line uses the device's voice | `LGVoice.has` |
| VOI-03 | The child's name and other free text is never recorded. Spoken lines do not use the name | `js/app.js` |
| VOI-04 | A parent can still pick a device voice, and the buddy voices still work (the same recording, tuned up or down) | Grown-ups > Settings > Voice |
| VOI-05 | Heard once, a clip plays offline. The tablet apps carry all of them | `sw.js`, `scripts/build-web.mjs` |

**How it works.** `shared/voice.js` cuts a line into sentences and short lists into items, turns each piece into an id, and plays `voice/<id>.mp3`. `voice/list.js` lists the ids that exist.

**The voice.** Kokoro-82M (Apache-2.0 licence), voice `af_heart`, speed 0.92. It runs offline, costs nothing, and no text from the app is sent anywhere.

**When you change or add a spoken line:**

```
node scripts/voice/collect.mjs /tmp/lines.json          # every piece the app can say
python scripts/voice/record.py /tmp/lines.json voice kokoro-v1.0.onnx voices-v1.0.bin   # records only the new ones
node scripts/voice/index.mjs                             # rebuilds voice/list.js
node tests/voice.mjs
```

`record.py` needs `pip install kokoro-onnx` and ffmpeg. The two model files are on the kokoro-onnx GitHub releases page.

**Limits.** Questions are built at random, so a rare combination can still fall back to the device's voice. A parent's typed cheer is always read by the device's voice.
