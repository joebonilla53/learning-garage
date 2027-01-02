"""Records the clips listed by collect.mjs with Kokoro-82M (Apache-2.0), offline and free. See docs/VOICE.md.
Usage: python record.py lines.json out_dir model.onnx voices.bin [part of parts]   (skips clips that exist)"""
import json, os, re, subprocess, sys
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

src, out, model, voices = sys.argv[1:5]
part, parts = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (0, 1)
VOICE, SPEED = 'af_heart', 0.92
KEEP = {'JDM', 'USA', 'ABC', 'DNA', 'NASA'}

def spoken(t):
    """Writes a line the way it should be said: letter names, symbols and shouted words."""
    t = re.sub(r'\b[A-Z]{3,}\b', lambda m: m[0] if m[0] in KEEP else m[0].lower(), t)
    for a, b in ((' + ', ' plus '), ('−', ' minus '), (' - ', ' minus '), ('×', ' times '), ('÷', ' divided by '), (' = ', ' equals '), ('1/2', 'one half'), ('1/3', 'one third'), ('1/4', 'one fourth'), ('3/4', 'three fourths'), ('2/3', 'two thirds')):
        t = t.replace(a, b)
    # "a" as a letter name, not the word (the voice reads "eigh" as the letter): alone, at the end, or after big / little / letter and so on.
    t = re.sub(r'^[aA]([.!?]?)$', r'Eigh\1', t.strip())
    t = re.sub(r'\b(letter|big|little|short|long|find|for|is|says|to|say|found|with) A\b(?! [a-z])', r'\1 eigh', t, flags=re.I)
    t = re.sub(r'\b(short|long) a\b', r'\1 eigh', t)
    return re.sub(r'\s+', ' ', t)

def trim(a, sr):
    loud = np.where(np.abs(a) > 0.012)[0]
    if not len(loud): return a
    a = a[max(0, loud[0] - int(sr * .03)):min(len(a), loud[-1] + int(sr * .09))].copy()
    f = int(sr * .02); a[-f:] *= np.linspace(1, 0, f)
    rms = np.sqrt(np.mean(a ** 2)); return np.clip(a * min(0.09 / max(rms, 1e-4), 0.95 / np.abs(a).max()), -1, 1)

def main():
    os.makedirs(out, exist_ok=True); 
    o = ort.SessionOptions(); o.intra_op_num_threads = 1  # run several parts at once instead; it is faster
    k = Kokoro.from_session(ort.InferenceSession(model, o, providers=['CPUExecutionProvider']), voices)
    todo = [p for i, p in enumerate(json.load(open(src))) if i % parts == part]
    for p in todo:
        f = os.path.join(out, p['id'] + '.mp3')
        if os.path.exists(f): continue
        t = spoken(p['text']); t += '' if re.search(r'[.!?…,]$', t) else '.'
        a, sr = k.create(t, voice=VOICE, speed=SPEED, lang='en-us')
        r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-b:a', '24k', '-f', 'mp3', f + '.tmp'], input=trim(a, sr).astype('<f4').tobytes())
        if r.returncode: raise SystemExit('ffmpeg failed on ' + p['text'])
        os.replace(f + '.tmp', f)
main()
