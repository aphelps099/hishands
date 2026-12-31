/* His Hands: type and water. No libraries. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;

  /* ---------- type ---------- */
  const LINES = 'h1, h2, .psalm .verse, .para p, .mis, .sub';
  const SOFT = 'h3, .txt p, .cols p, .cols blockquote, .caps p, .caps a, .txt > a, .eye, .end a, .star, .hs';

  // Wrap each word, see where the browser broke the lines, rebuild as lines.
  function splitLines(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    const words = [];
    for (const n of nodes) {
      const f = document.createDocumentFragment();
      for (const part of n.data.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { f.append(' '); continue; }
        const w = document.createElement('span'); w.textContent = part; f.append(w); words.push(w);
      }
      n.replaceWith(f);
    }
    const lines = []; let top = null;
    for (const w of words) {
      const y = w.getBoundingClientRect().top;
      if (top === null || Math.abs(y - top) > 6) { lines.push([]); top = y; }
      lines[lines.length - 1].push(w.textContent);
    }
    return lines.map(l => l.join(' '));
  }

  function rise(el, delay = 0) {
    const html = el.innerHTML, lines = splitLines(el);
    el.replaceChildren(...lines.map((t, i) => {
      const o = document.createElement('span'), s = document.createElement('span');
      o.className = 'ln'; o.style.setProperty('--i', i); o.style.setProperty('--d', delay + 's');
      s.textContent = t + (i < lines.length - 1 ? ' ' : ''); o.append(s); return o;
    }));
    el.classList.add('in');
    // Put the original text back afterwards, so it wraps freely when the window changes.
    const done = () => { el.innerHTML = html; removeEventListener('resize', done); clearTimeout(t); };
    const t = setTimeout(done, (delay + lines.length * .13 + 1.6) * 1000);
    addEventListener('resize', done, { once: true });
  }

  function gifts(el) {
    const parts = el.textContent.trim().match(/To be seen,|[^,]+?(?:,| and (?=played))|played with\./g);
    if (!parts) { el.classList.add('in'); return; }
    el.replaceChildren(...parts.flatMap((p, i) => {
      const s = document.createElement('span'); s.className = 'gift'; s.style.setProperty('--i', i); s.textContent = p.trim(); return i ? [' ', s] : [s];
    }));
    el.classList.add('in');
  }

  const verse = document.querySelector('.psalm blockquote');
  if (verse) {
    const v = document.createElement('span'); v.className = 'verse'; v.style.display = 'block';
    while (verse.firstChild && verse.firstChild.nodeName !== 'FOOTER') v.append(verse.firstChild);
    verse.prepend(v); verse.querySelector('footer').classList.add('soft'); verse.querySelector('footer').style.setProperty('--d', '.75s');
  }

  function start() {
    const act = new Map(), big = document.querySelector('.big');
    document.querySelectorAll(SOFT).forEach(e => { e.classList.add('soft'); act.set(e, () => e.classList.add('in')); });
    document.querySelectorAll('.psalm footer, .dv').forEach(e => act.set(e, () => e.classList.add('in')));
    document.querySelectorAll(LINES).forEach(e => act.set(e, () => rise(e, e.matches('.sub') ? .35 : 0)));
    if (big) act.set(big, () => gifts(big));
    // neighbours in a row follow each other
    document.querySelectorAll('.caps, .cols').forEach(r => [...r.children].forEach((c, i) => c.querySelectorAll('.soft').forEach((e, k) => e.style.setProperty('--d', i * .14 + k * .08 + 's'))));
    const io = new IntersectionObserver(es => {
      for (const e of es) {
        const gone = e.boundingClientRect.bottom < 0;
        if (!e.isIntersecting && !gone) continue;
        io.unobserve(e.target);
        if (gone) e.target.classList.add('in'); else act.get(e.target)();
      }
    }, { rootMargin: '0px 0px -5% 0px' });
    act.forEach((_, e) => io.observe(e));
  }
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(start);

  /* ---------- water ---------- */
  const img = document.querySelector('img.print[data-water]');
  if (!img) return;
  const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform sampler2D art, water; uniform float t, amp, HZ, R;
void main(){
  float m = texture(water, uv).r;
  if (m < .004) { o = texture(art, uv); return; }
  float d = clamp((uv.y-HZ)/(1.-HZ), 0., 1.);          // 0 far shore, 1 at our feet
  float x = uv.x*R, y = uv.y, k = mix(1.9, 1., d);  // ripples tighten with distance
  float bend = sin(y*13.*k + t*.31)*.9 + sin(x*2.3 - t*.23)*.8;
  float a = sin(x*7.5*k - t*.62 + bend);
  float b = sin(x*13.*k + y*38.*k - t*.86 + bend*.6);
  float c = sin(y*62.*k - t*1.05 + sin(x*4.1 + t*.27)*1.4);
  vec2 q = vec2(c*.62 + a*.38, a*.68 + b*.32);
  q *= vec2(.0045, .0076) * mix(.30, 1., d) * m * amp;
  vec4 s = texture(art, uv + q);
  s *= 1. + (a*.6 + c*.4) * .055 * m;                    // pigment thins and pools as it passes
  o = clamp(s, 0., 1.); o.rgb = min(o.rgb, vec3(o.a));
}`;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  const phone = matchMedia('(max-width: 800px)'), small = phone.matches, d = img.dataset;
  Promise.all([load(img.currentSrc || img.src), load(small ? d.waterPhone : d.water)]).then(([art, mask]) => {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    [art, mask].forEach((src, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(pr, i ? 'water' : 'art'), i);
    });
    const ut = gl.getUniformLocation(pr, 't'), ua = gl.getUniformLocation(pr, 'amp'), ratio = art.naturalHeight / art.naturalWidth;
    gl.uniform1f(gl.getUniformLocation(pr, 'HZ'), small ? d.hzPhone : d.hz); gl.uniform1f(gl.getUniformLocation(pr, 'R'), 1 / ratio);
    cv.width = 1200; cv.height = Math.round(1200 * ratio);
    cv.className = img.className; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', img.alt);
    const fit = () => {
      const w = Math.min(2400, Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)));
      if (w && w !== cv.width) { cv.width = w; cv.height = Math.round(w * ratio); }
    };
    let seen = true, raf = 0, last = 0, clock = 0;
    const draw = () => { gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(ut, clock); gl.uniform1f(ua, Math.min(1.9, Math.max(1, 900 / (cv.clientWidth || 900))));  // a small print needs a slightly bigger ripple
       gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const tick = now => {
      raf = requestAnimationFrame(tick);
      const dt = now - last; if (dt < 30) return;        // about 30 frames a second is plenty for still water
      clock += Math.min(dt, 100) / 1000; last = now; draw();
    };
    const run = () => { const on = seen && !document.hidden; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } };

    const swap = () => {
      cv.classList.add('held'); draw(); img.after(cv); img.style.display = 'none'; fit(); draw();
      new ResizeObserver(() => { fit(); draw(); }).observe(cv);
      new IntersectionObserver(e => { seen = e[0].isIntersecting; run(); }).observe(cv);
      document.addEventListener('visibilitychange', run);
      cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); raf = 0; seen = false; cv.remove(); img.classList.add('held'); img.style.display = ''; });
      phone.addEventListener('change', () => { cancelAnimationFrame(raf); raf = 0; seen = false; cv.remove(); img.classList.add('held'); img.style.display = ''; }, { once: true });
      run();
    };
    // let the print finish settling before the current starts
    const a = img.getAnimations()[0]; (a ? a.finished : Promise.resolve()).then(swap, swap);
  }).catch(() => {});   // no WebGL, or opened as a file: the still print stays
})();
