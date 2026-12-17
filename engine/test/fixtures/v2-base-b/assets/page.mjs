// The card's test page (page.html?use=text,draw,fx,input&renderer=...): boots the screen with config.js, ticks a clock and polls the
// input every frame, and puts what it made on window.__t for the step tests. Only the files named in `use` are loaded.
const q = new URLSearchParams(location.search);
const use = (q.get('use') || '').split(',').filter(Boolean);
const t = window.__t = { frames: () => 0 };
try {
  const C0 = await import('../../../../config.js');
  const C = q.get('renderer') ? { ...C0, RENDERER: q.get('renderer') } : C0;
  const { makeClock } = await import('../../../../core/clock.js');
  const clock = makeClock();
  let n = 0;
  t.frames = () => n; t.clock = clock; t.C = C;
  if (use.includes('input')) { const { createInput } = await import('../../../../input.js'); t.input = createInput(C); }
  const { boot } = await import('../../../../gfx/screen.js');
  t.screen = await boot(C, () => { n++; clock.tick(); if (t.input) t.input.poll(); });
  if (use.includes('text')) { const { createText } = await import('../../../../gfx/text.js'); t.text = createText(t.screen); }
  if (use.includes('draw')) { const { createDraw } = await import('../../../../gfx/draw.js'); t.draw = createDraw(t.screen); }
  if (use.includes('fx')) { const { createFx } = await import('../../../../gfx/fx.js'); t.fx = createFx(t.screen, t.draw, clock); }
  t.ok = true;
} catch (e) { t.error = String(e && e.message || e); }
