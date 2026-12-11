"""A book's draft (story/drafts/BOOK-<n>-<name>.md) read into the book the game shows.

Design systems-before-ch1, piece 1 (approved 29 Nov): each book lives in one draft, the only source of its text.

The grammar:
    # <anything>                 the file's title line and the author's notes under it: never book text
    - id: <book id>              the fields, before the first chapter
    - title: <the title the game shows>
    - note: <the line under the title>          optional
    - status: approved <date> (<where>)         a book that is not approved does not build
    ## <n>. <chapter title>       a chapter; chapters run 1, 2, 3 ...
    ![<picture id>](<path>)      optional, the chapter's picture (cinderking/assets/books/<id>.png)
    <paragraph>                  one per block of lines between blank lines; its lines are joined with a space
Lines in *italics*, `---`, and any other heading are notes: never book text. A heading that is not `## <n>. ` ends the chapters.
"""
import re

_CHAPTER = re.compile(r'^## (\d+)\. (.+)$')
_PIC = re.compile(r'^!\[([a-z0-9-]+)\]\([^)]*\)$')
_FIELD = re.compile(r'^- (id|title|note|status|after-if|after): (.+)$')


class BookDraftError(ValueError):
    pass


def read(path):
    """{id, title, note?, status, chapters: [{title, paras, pic?}], lines: {<text>: line number}}; BookDraftError for a bad draft."""
    with open(path, encoding='utf-8') as f:
        rows = f.read().split('\n')
    book, chapters, cur, para, where = {}, [], None, [], {}
    ended = False

    def flush():
        if para and cur is not None:
            text = ' '.join(s for _, s in para)
            cur['paras'].append(text)
            where.setdefault(text, para[0][0])
        para.clear()

    for n, line in enumerate(rows, start=1):
        s = line.strip()
        m = _CHAPTER.match(s)
        if m and not ended:
            flush()
            if int(m.group(1)) != len(chapters) + 1:
                raise BookDraftError(f'{path}:{n}: chapter {m.group(1)} follows chapter {len(chapters)}')
            cur = {'title': m.group(2)}
            cur['paras'] = []
            chapters.append(cur)
            continue
        if s.startswith('#'):
            flush()
            if chapters:
                ended, cur = True, None
            continue
        if cur is None:
            f = _FIELD.match(s)
            if f and not chapters:
                if f.group(1) == 'after-if':
                    # a variant of `after` by what Rowan has already heard (the author, 11 Dec: "Rowan figures it out"):
                    # `- after-if: <condition> [<condition> ...] | <thought>`; the first true one is said, else `after`
                    conds, _, text = f.group(2).partition(' | ')
                    if not text:
                        raise BookDraftError(f'{path}:{n}: after-if needs "<conditions> | <thought>"')
                    book.setdefault('after_if', []).append({'if': conds.split(), 'text': text.strip()})
                else:
                    book[f.group(1)] = f.group(2)
            continue
        if s == '' or s == '---' or (len(s) > 1 and s.startswith('*') and s.endswith('*')):
            flush()
            continue
        p = _PIC.match(s)
        if p:
            flush()
            if cur['paras']:
                raise BookDraftError(f'{path}:{n}: a picture goes before the chapter\'s first paragraph')
            cur['pic'] = p.group(1)
            continue
        para.append((n, s))
    flush()

    for k in ('id', 'title', 'status'):
        if k not in book:
            raise BookDraftError(f'{path}: no "- {k}:" field before the first chapter')
    if not book['status'].startswith('approved'):
        raise BookDraftError(f'{path}: status is "{book["status"]}"; only an approved book builds')
    if not chapters:
        raise BookDraftError(f'{path}: no chapters ("## 1. <title>")')
    for c in chapters:
        if not c['paras']:
            raise BookDraftError(f'{path}: chapter "{c["title"]}" has no text')
    out = {'id': book['id'], 'title': book['title']}
    if 'note' in book:
        out['note'] = book['note']
    out['status'] = book['status']
    # after: what Rowan thinks once, when he closes the shelf having read the book to its end (play notes 9 Dec #4)
    if 'after' in book:
        out['after'] = book['after']
    if 'after_if' in book:
        if 'after' not in book:
            raise BookDraftError(f'{path}: after-if lines need a plain "- after:" too, said when none of them is true')
        out['after_if'] = book['after_if']
    # the key order the sheet's books had: title, paras, pic
    out['chapters'] = [{'title': c['title'], 'paras': c['paras'], **({'pic': c['pic']} if 'pic' in c else {})} for c in chapters]
    out['lines'] = where
    return out
