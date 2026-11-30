# apply161.py - apply one CK-161A step page to a build, from the page's own code blocks (the green half of the validation).
#   python3 apply161.py <page.md> <build>
import re, sys, pathlib
page, B = pathlib.Path(sys.argv[1]).read_text(), pathlib.Path(sys.argv[2])
blocks = re.findall(r'```\n(.*?)\n```', page, re.S)
m = re.search(r'Create `js/screen.js` with exactly these two lines:\n\n```\n(.*?)\n```', page, re.S)
if m:
    (B / 'js/screen.js').write_text(m.group(1) + '\n')
    idx = (B / 'index.html').read_text(); first = re.search(r'<script src="js/[^"]+"></script>', idx).group(0)
    (B / 'index.html').write_text(idx.replace(first, '<script src="js/screen.js"></script>\n' + first, 1))
cur, n = None, 0
for part in re.split(r'\n(?=In `js/|\d+\. this line|\*\*Do\.\*\* In `js/screen.js` this line)', page):
    f = re.match(r'In `(js/[\w-]+\.js)`', part)
    if f: cur = f.group(1); continue
    pair = re.findall(r'```\n(.*?)\n```', part, re.S)
    if re.match(r'(\d+\. this line|\*\*Do\.\*\* In `js/screen.js` this line)', part) and len(pair) >= 2:
        file = 'js/screen.js' if part.startswith('**Do.** In `js/screen.js`') else cur
        p = B / file; src = p.read_text().split('\n'); old, new = pair[0], pair[1]
        hits = [i for i, l in enumerate(src) if l.strip() == old.strip()]
        if not hits: sys.exit(f'{file}: line not found: {old}')
        src[hits[0]] = new; p.write_text('\n'.join(src)); n += 1
print('applied', n, 'changes')
