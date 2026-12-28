/* Runs inside each of the two copies of the site. It takes over the drawing loop, so that the Compare page decides when a frame is drawn. */
{
  const real = loop, gl = R.getContext(), px = new Uint8Array(4), later = window.requestAnimationFrame;
  let clock = 1e6, held = false, busy = 0;
  const fetch0 = window.fetch;
  window.fetch = (...a) => { busy++; return fetch0(...a).finally(() => busy--); };
  const load0 = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (u, ok, on, no) { busy++; return load0.call(this, u, t => { busy--; ok && ok(t); }, on, e => { busy--; no && no(e); }); };
  window.loop = n => { if (held) later(window.loop); else { if (last > n) last = n - 16; /* our own clock runs ahead of the real one */ real(n); } };
  /* one frame, a sixtieth of a second after the last, finished before this returns: reading a pixel back makes the graphics chip catch up */
  const frame = turn => {
    clock = Math.max(clock, last) + 1000 / 60; dirty = true;
    if (turn && !fl) yaw += .012;
    window.requestAnimationFrame = () => 0;
    try { real(clock); } finally { window.requestAnimationFrame = later; }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  };
  /* let time pass without drawing, so that a section has finished opening */
  const skip = n => { const d = window.draw; window.draw = () => {}; window.requestAnimationFrame = () => 0; try { while (n--) real(clock += 1000 / 60); } finally { window.draw = d; window.requestAnimationFrame = later; } };
  window.probe = {
    ready: () => ELS.length && cur && PLACES && document.fonts.status === 'loaded',
    busy: () => busy > 0,
    hold(on) { held = on; },
    /* scene: [name, page, section or null, page to fly from] */
    open([, id, part]) { visit(BY[id], true); yaw = 0; if (part != null) SECTION.go(cur.sections.findIndex(s => s.name === part)); skip(90); frame(); },
    has: ([, id, part]) => !!BY[id] && (part == null || !!BY[id].sections?.some(s => s.name === part)),
    /* total milliseconds for n frames */
    time([, id, , from], n) {
      if (from) { visit(BY[from], true); frame(); visit(BY[id]); }
      const t = performance.now();
      if (from) for (let i = 0; i < n; i++) { if (fl) fl.ms = n * 1000 / 60; frame(); } else for (let i = 0; i < n; i++) frame(1);
      return performance.now() - t;
    },
    info: () => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return { chip: gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], memory: { ...R.info.memory } }; },
  };
}
