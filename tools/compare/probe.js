/* Runs inside each of the two copies of the site. It takes over the drawing loop, so that the Compare page decides when a frame is drawn. */
{
  const real = loop, gpu = () => !!R.backend?.isWebGPUBackend, gl = self.GPU_ON ? null : R.getContext(), px = new Uint8Array(4), later = window.requestAnimationFrame;
  let clock = 1e6, held = false, busy = 0;
  const fetch0 = window.fetch;
  window.fetch = (...a) => { busy++; return fetch0(...a).finally(() => busy--); };
  const load0 = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (u, ok, on, no) { busy++; return load0.call(this, u, t => { busy--; ok && ok(t); }, on, e => { busy--; no && no(e); }); };
  window.loop = n => { if (held) later(window.loop); else { if (last > n) last = n - 16; /* our own clock runs ahead of the real one */ real(n); } };
  /* waits until the graphics chip has caught up. On WebGL, reading a pixel back does that */
  const caught = async () => { if (gpu()) await R.backend.device.queue.onSubmittedWorkDone(); else if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  /* one frame, a sixtieth of a second after the last */
  const frame = turn => {
    clock = Math.max(clock, last) + 1000 / 60; dirty = true;
    if (turn && !fl) yaw += .012;
    window.requestAnimationFrame = () => 0;
    try { real(clock); } finally { window.requestAnimationFrame = later; }
  };
  /* let time pass without drawing, so that a section has finished opening */
  const skip = n => { const d = window.draw; window.draw = () => {}; window.requestAnimationFrame = () => 0; try { while (n--) real(clock += 1000 / 60); } finally { window.draw = d; window.requestAnimationFrame = later; } };
  window.probe = {
    gpu,
    ready: () => (gl || R.on) && ELS.length && cur && PLACES && document.fonts.status === 'loaded',
    busy: () => busy > 0,
    hold(on) { held = on; },
    /* scene: [name, page, section or null, page to fly from] */
    async open([, id, part]) { await visit(BY[id], true); yaw = 0; if (part != null) SECTION.go(cur.sections.findIndex(s => s.name === part)); skip(90); frame(); },
    has: ([, id, part]) => !!BY[id] && (part == null || !!BY[id].sections?.some(s => s.name === part)),
    /* total milliseconds for n frames */
    async time([, id, , from], n) {
      if (from) { if (typeof CODE !== 'undefined') await CODE.get(BY[id]); await visit(BY[from], true); frame(); visit(BY[id]); }
      await caught();
      const t = performance.now();
      /* catching up after every frame would time the wait as well, and never doing so would pile up frames */
      for (let i = 0; i < n; i++) { if (from && fl) fl.ms = n * 1000 / 60; frame(!from); await null; /* a frame ends where the code does */ if (i % 10 === 9 || i === n - 1) await caught(); }
      return performance.now() - t;
    },
    info: () => { if (!gl) return { chip: 'WebGPU', size: [R.domElement.width, R.domElement.height] }; const x = gl.getExtension('WEBGL_debug_renderer_info'); return { chip: gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], memory: { ...R.info.memory } }; },
  };
}
