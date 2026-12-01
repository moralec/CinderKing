# The golden containers (a test fixture)

A containers draft for tools/story/tests/test_kinds.py: every shape a thing kind gives. The expected things are in
../../expected.json. Each section `## <id>` is one thing at its `at:` spot; `kind:` names its thing kind (../kinds.json); a line
`mood:`, `who:`, `sprite:` or `solid:` is the entry's own value and wins over the kind's.

## plain-barrel

at: yard#barrel
kind: empty

> Empty. It smells of rain.

## moody-barrel

The kind says calm; the entry says worried.

at: yard#barrel-two
kind: empty
mood: worried

> Something moved in there.

## keepers-crate

Said by a person, with a picture, and not solid: all from the kind.

at: yard#crate
kind: guarded

> Mine. Hands off.

## golden-chest

at: yard#chest
kind: chest
title: THE GOLDEN CHEST
items: torch rations-1-day

> A chest, banded with brass.

## bare-chest

A loot thing with nothing in it, and its own picture.

at: yard#chest-two
kind: chest
title: THE BARE CHEST
sprite: containers:barrel

> Dust.
