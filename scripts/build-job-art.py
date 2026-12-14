#!/usr/bin/env python3
"""Builds the Job Town pictures (docs/JOB-TOWN.md) from Microsoft's Fluent 3D emoji (MIT licence).

  git clone --depth 1 --filter=blob:none https://github.com/microsoft/fluentui-emoji /tmp/fluentui-emoji
  python3 scripts/build-job-art.py /tmp/fluentui-emoji

Writes:
  img/jobs/w/<job>-<f|m>-<tone>.webp   workers: every job as a woman and a man, 5 skin tones (160 px)
  img/jobs/p/<codepoints>.webp         3D props for every emoji used in js/jobs.js and js/games.js (128 px)
  js/jobart.js                         which props exist (js/jobs.js falls back to the emoji when one is missing)
Soldier, nurse and vet have no Fluent emoji of their own: soldier = pilot with an olive uniform and the Fluent
military helmet; nurse = health worker in teal scrubs; vet = health worker in green scrubs.
Needs Pillow with WebP. Re-run after adding an emoji to the job tasks.
"""
import colorsys, json, os, re, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FL = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fluentui-emoji'
A = os.path.join(FL, 'assets')
TONES = {'l': 'Light', 'ml': 'Medium-Light', 'm': 'Medium', 'md': 'Medium-Dark', 'd': 'Dark'}
JOBS = {  # job id -> (Fluent base name, recolour)
    'firefighter': ('firefighter', None), 'police': ('police officer', None), 'doctor': ('health worker', None),
    'nurse': ('health worker', 'teal'), 'vet': ('health worker', 'green'), 'astronaut': ('astronaut', None),
    'soldier': ('pilot', 'soldier'), 'farmer': ('farmer', None), 'teacher': ('teacher', None), 'chef': ('cook', None),
    'mechanic': ('mechanic', None), 'pilot': ('pilot', None), 'scientist': ('scientist', None),
    'builder': ('construction worker', None), 'gamemaker': ('technologist', None)}


TREE = None


def fetch(paths):
    """Partial clones download files on first checkout (only paths that exist in the repo, or git refuses them all)."""
    global TREE
    if TREE is None:
        TREE = set(subprocess.run(['git', '-C', FL, 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True).stdout.splitlines())
    missing = [p for p in paths if p in TREE and not os.path.exists(os.path.join(FL, p))]
    for i in range(0, len(missing), 40):
        r = subprocess.run(['git', '-C', FL, 'checkout', 'HEAD', '--'] + missing[i:i + 40], capture_output=True, text=True)
        if r.returncode:
            print('fetch failed:', r.stderr[-300:])


def worker_path(base, gender, tone):
    name = ('Woman ' if gender == 'f' else 'Man ') + base
    slug = name.lower().replace(' ', '_')
    return os.path.join('assets', name, TONES[tone], '3D', slug + '_3d_' + TONES[tone].lower() + '.png')


def recolour(img, kind):
    px = img.load(); W, H = img.size
    for y in range(int(H * 0.45), H):
        for x in range(W):
            r, g, b, al = px[x, y]
            if al == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if kind == 'soldier':
                if 0.55 < h < 0.85 and s > 0.2:      # navy jacket -> olive
                    nh, ns, nv = 0.22, min(1, s * 0.8 + 0.2), v * 0.8
                elif 0.55 < h < 0.85 and v > 0.75:   # lilac shirt -> khaki
                    nh, ns, nv = 0.13, 0.22, v * 0.92
                else:
                    continue
            else:  # white coat -> scrubs
                if s < 0.22 and v > 0.72 and not (0.0 < h < 0.12 and s > 0.08):
                    nh, ns, nv = (0.47, 0.55, v * 0.78) if kind == 'teal' else (0.30, 0.5, v * 0.72)
                else:
                    continue
            rr, gg, bb = colorsys.hsv_to_rgb(nh, ns, nv)
            px[x, y] = (int(rr * 255), int(gg * 255), int(bb * 255), al)
    if kind == 'soldier':
        helm = Image.open(os.path.join(A, 'Military helmet', '3D', 'military_helmet_3d.png')).convert('RGBA')
        helm = helm.crop(helm.getbbox()); hw, hh = helm.size
        helm = helm.crop((0, 0, hw, int(hh * 0.6)))
        nw = int(W * 0.54); helm = helm.resize((nw, int(nw * helm.size[1] / helm.size[0])), Image.LANCZOS)
        img.alpha_composite(helm, (int(W * 0.5 - nw * 0.47), int(H * 0.285) - helm.size[1]))
    return img


def save(img, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path, 'WEBP', quality=82, method=6)


def main():
    # Workers
    fetch([os.path.join('assets', 'Military helmet', '3D', 'military_helmet_3d.png')])
    paths = [worker_path(base, g, t) for base, _ in JOBS.values() for g in 'fm' for t in TONES]
    fetch(paths)
    n = 0
    for job, (base, kind) in JOBS.items():
        for g in 'fm':
            for t in TONES:
                src = os.path.join(FL, worker_path(base, g, t))
                img = Image.open(src).convert('RGBA')
                if kind:
                    img = recolour(img, kind)
                save(img, os.path.join(ROOT, 'img', 'jobs', 'w', '%s-%s-%s.webp' % (job, g, t)), 160)
                n += 1
    # The standing patient for doctor tasks, cropped to the body so the body-part spots in js/jobs.js (BODY.person) line up.
    rel = os.path.join('assets', 'Person standing', 'Medium', '3D', 'person_standing_3d_medium.png')
    fetch([rel])
    fig = Image.open(os.path.join(FL, rel)).convert('RGBA'); fig = fig.crop(fig.getbbox())
    fig.resize((int(400 * fig.size[0] / fig.size[1]), 400), Image.LANCZOS).save(os.path.join(ROOT, 'img', 'jobs', 'fig-person.webp'), 'WEBP', quality=84, method=6)
    # Props: every emoji in the job tasks and the picture words they borrow from games.js
    glyph = {}
    for d in os.listdir(A):
        mp = os.path.join(A, d, 'metadata.json')
        fetch([os.path.join('assets', d, 'metadata.json')]) if not os.path.exists(mp) else None
        try:
            m = json.load(open(mp, encoding='utf-8'))
        except Exception:
            continue
        glyph[m.get('glyph', '').replace('️', '')] = d
    text = open(os.path.join(ROOT, 'js', 'jobs.js'), encoding='utf-8').read() + open(os.path.join(ROOT, 'js', 'games.js'), encoding='utf-8').read()
    found = set(re.findall(r"'([^'\x00-\x7f]{1,8})'", text))
    have = {}
    want = []
    for e in sorted(found):
        e2 = e.replace('️', '')
        d = glyph.get(e2)
        if not d:
            continue
        slug = d.lower().replace(' ', '_')
        rel = os.path.join('assets', d, '3D', slug + '_3d.png')
        if rel not in TREE:
            rel = os.path.join('assets', d, 'Medium', '3D', slug + '_3d_medium.png')
        want.append((e2, rel))
    fetch([r for _, r in want])
    for e2, rel in want:
        src = os.path.join(FL, rel)
        if not os.path.exists(src):
            continue
        key = '-'.join('%x' % ord(c) for c in e2)
        save(Image.open(src).convert('RGBA'), os.path.join(ROOT, 'img', 'jobs', 'p', key + '.webp'), 128)
        have[key] = 1
    with open(os.path.join(ROOT, 'js', 'jobart.js'), 'w', encoding='utf-8') as f:
        f.write('// Generated by scripts/build-job-art.py: which 3D props exist in img/jobs/p/ (Fluent 3D emoji, MIT).\n')
        f.write('window.LGJobArt = { props: ' + json.dumps(have, separators=(',', ':')) + ' };\n')
    print('workers', n, 'props', len(have))


main()
