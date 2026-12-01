"""The item stories (story/drafts/ITEM-STORIES.md, approved 30 Nov) as {item id: story}.

`## <id>` then `> ` lines: lines that follow each other join into one paragraph; a lone `>` starts the next. Paragraphs are joined
with a blank line ("\\n\\n"), which the item card (card V2C3, pages/itemcard.js) draws as an empty row.

Run as a script, it writes each story into the shared item files the story compiler does not emit (cinderking/data/srd/items.json,
one item per line, and cinderking/data/items.json); the chapter's own items (items.P.json) get theirs from the compiler.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DRAFT = os.path.join("story", "drafts", "ITEM-STORIES.md")


MAX_ROWS, COLS = 6, 36    # the author, 30 Nov: "keep the description to just what fits" (item card v3's story box, layouts.card3)


def rows(text, cols=COLS):
    """The rows the item card (pages/itemcard.js wrap) draws for a story."""
    out = []
    for para in text.split("\n"):
        row = ""
        for w in [x for x in para.split(" ") if x]:
            if row == "":
                row = w
            elif len(row) + 1 + len(w) <= cols:
                row += " " + w
            else:
                out.append(row)
                row = w
        out.append(row)
    while out and out[-1] == "":
        out.pop()
    return out


def too_long(st):
    """[(id, rows)] of the stories over MAX_ROWS."""
    return [(k, len(rows(v))) for k, v in st.items() if len(rows(v)) > MAX_ROWS]


def stories(root=ROOT):
    out, cur, paras = {}, None, []

    def close():
        if cur and paras:
            out[cur] = "\n\n".join(" ".join(p) for p in paras if p)

    for ln in open(os.path.join(root, DRAFT), encoding="utf-8").read().split("\n"):
        m = re.match(r"^## ([a-z0-9-]+)\s*$", ln)
        if m:
            close()
            cur, paras = m.group(1), []
            continue
        if cur is None:
            continue
        if ln.strip() == ">":
            paras.append([])
        elif ln.startswith("> "):
            if not paras:
                paras.append([])
            paras[-1].append(ln[2:].strip())
    close()
    return out


def write_shared(content, root=ROOT):
    st, done = stories(root), set()
    # srd/items.json: one item per line, kept that way
    p = os.path.join(content, "data", "srd", "items.json")
    lines = open(p, encoding="utf-8").read().split("\n")
    for i, ln in enumerate(lines):
        m = re.match(r'^(\s*)(\{"id": "([a-z0-9-]+)".*\})(,?)\s*$', ln)
        if m and m.group(3) in st:
            it = json.loads(m.group(2))
            it["story"] = st[m.group(3)]
            lines[i] = m.group(1) + json.dumps(it, ensure_ascii=False) + m.group(4)
            done.add(m.group(3))
    open(p, "w", encoding="utf-8").write("\n".join(lines))
    # items.json: the kit's own items
    p = os.path.join(content, "data", "items.json")
    d = json.load(open(p, encoding="utf-8"))
    for it in d["list"]:
        if it["id"] in st:
            it["story"] = st[it["id"]]
            done.add(it["id"])
    open(p, "w", encoding="utf-8").write(json.dumps(d, indent=1, ensure_ascii=False) + "\n")
    return done, set(st) - done


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 tools/story/item_stories.py <game folder>")
    done, rest = write_shared(os.path.abspath(sys.argv[1]))
    print(f"stories written: {len(done)}; left for the chapter's items (the compiler): {sorted(rest)}")
    sys.exit(0)
