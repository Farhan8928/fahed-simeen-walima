/* Chikankari stitch engine — shared by index.html and card.html
   Everything is drawn as SVG "thread": a soft shadow-work halo (bakhiya),
   a dashed running stitch, a raised-thread shadow and a sheen highlight.
   Animated pieces are revealed by a per-path mask, so the needle really
   travels along each stroke. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0;
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const THREADS = {
    rose:  { color: "#a63f5b", hi: "#f7c9d3", halo: "rgba(226,128,152,.2)", fill: "rgba(226,128,152,.16)" },
    blush: { color: "#d98799", hi: "#fde3e8", halo: "rgba(240,168,184,.16)", fill: "rgba(240,168,184,.28)" },
    sage:  { color: "#6f977f", hi: "#d9ecdf", halo: "rgba(130,176,150,.14)", fill: "rgba(150,192,168,.26)" },
    white: { color: "#ffffff", hi: "#ffffff", halo: "rgba(255,255,255,.22)", fill: "rgba(255,255,255,.34)" },
    gold:  { color: "#b8964f", hi: "#f3e2b4", halo: "rgba(200,168,96,.12)", fill: "rgba(200,168,96,.2)" },
    lav:   { color: "#8a76a6", hi: "#e9e0f5", halo: "rgba(160,140,196,.14)", fill: "rgba(170,150,206,.24)" },
  };

  /* one stitched path. o: {thread, w, fill(bool), halo(bool), animate(bool), defs} */
  function stitch(parent, d, o) {
    const t = typeof o.thread === "string" ? THREADS[o.thread] : o.thread;
    const w = o.w || 1.5, dash = `${(w * 2.1).toFixed(2)} ${(w * .62).toFixed(2)}`;
    const wrap = el("g", o.transform ? { transform: o.transform } : {}, parent);
    const inner = el("g", {}, wrap);
    let fillEl = null;
    if (o.fill) fillEl = el("path", { d, fill: t.fill, stroke: "none" }, inner);
    if (o.halo !== false) el("path", { d, fill: "none", stroke: t.halo, "stroke-width": w * 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, inner);
    el("path", { d, fill: "none", stroke: "rgba(70,30,40,.16)", "stroke-width": w, "stroke-dasharray": dash, "stroke-linecap": "round", transform: `translate(${w * .25} ${w * .32})` }, inner);
    const thread = el("path", { d, fill: "none", stroke: t.color, "stroke-width": w, "stroke-dasharray": dash, "stroke-linecap": "round" }, inner);
    el("path", { d, fill: "none", stroke: t.hi, "stroke-width": w * .34, "stroke-dasharray": dash, "stroke-linecap": "round", transform: `translate(${-w * .2} ${-w * .24})`, opacity: .9 }, inner);
    const item = { wrap, inner, thread, fillEl, d, w };
    if (o.animate) {
      const id = "mk" + (++uid);
      const m = el("mask", { id, maskUnits: "userSpaceOnUse", x: -5000, y: -5000, width: 10000, height: 10000 }, o.defs);
      item.mpath = el("path", { d, fill: "none", stroke: "#fff", "stroke-width": w * 4.4, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, style: "visibility:hidden" }, m);
      inner.setAttribute("mask", `url(#${id})`);
      if (fillEl) fillEl.style.opacity = 0;
    }
    return item;
  }

  /* ---------- chikan motifs (local coords, ~unit size 30) ---------- */
  const leafD = (L = 26, W = 9) => `M0 0C${W} ${-L * .22} ${W * .85} ${-L * .72} 0 ${-L}C${-W * .85} ${-L * .72} ${-W} ${-L * .22} 0 0Z`;
  const veinD = (L = 26) => `M0 -2Q1.4 ${-L * .45} 0 ${-L * .8}`;
  const petalD = (r = 14, w = 8) => `M0 -1.5C${w} ${-r * .35} ${w * .95} ${-r} 0 ${-r}C${-w * .95} ${-r} ${-w} ${-r * .35} 0 -1.5Z`;
  const keriD = "M0 16C-13 16 -17 2 -10 -8C-4 -16 9 -19 11 -30C15 -18 17 -4 11 8C7 14 4 16 0 16Z";
  const keriInD = "M0 9C-7 9 -9 1 -5 -5C-1 -10 6 -12 7 -19";
  const circ = (r) => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;

  function knots(parent, pts, r, thread) {
    const t = THREADS[thread];
    pts.forEach(([x, y]) => {
      el("circle", { cx: x + r * .25, cy: y + r * .3, r, fill: "rgba(70,30,40,.15)" }, parent);
      el("circle", { cx: x, cy: y, r, fill: t.color }, parent);
      el("circle", { cx: x - r * .3, cy: y - r * .35, r: r * .38, fill: t.hi }, parent);
    });
  }

  // returns list of stitched items; motif drawn in a <g transform>
  function motif(parent, kind, x, y, s, rot, o = {}) {
    const g = el("g", { transform: `translate(${x} ${y}) rotate(${rot || 0}) scale(${s})`, class: "motif" }, parent);
    const A = (d, thread, extra = {}) => items.push(stitch(g, d, Object.assign({ thread, w: o.w || 1.1, fill: true, animate: o.animate, defs: o.defs }, extra)));
    const items = [];
    const petals = (n, r, w, thread, off = 0) => { for (let i = 0; i < n; i++) A(petalD(r, w), thread, { transform: `rotate(${off + i * 360 / n})` }); };
    if (kind === "phool") {          // five-petal flower + french knots
      petals(5, 14, 8, o.petal || "blush");
      g._knots = () => knots(g, [[0, 0], ...[0, 1, 2, 3, 4].map(i => { const a = (i * 72 + 36) * Math.PI / 180; return [Math.sin(a) * 5.2, -Math.cos(a) * 5.2]; })], 1.25, o.knot || "gold");
    } else if (kind === "gul") {     // six-petal with inner ring
      petals(6, 15, 7, o.petal || "lav");
      A(circ(4.2), o.knot2 || "rose", { fill: true });
      g._knots = () => knots(g, [[0, 0]], 1.4, o.knot || "gold");
    } else if (kind === "patti") {   // leaf pair
      A(leafD(26, 9), o.leaf || "sage", { transform: "rotate(-38)" });
      A(veinD(26), o.leaf || "sage", { transform: "rotate(-38)", fill: false, halo: false });
      A(leafD(26, 9), o.leaf || "sage", { transform: "rotate(38)" });
      A(veinD(26), o.leaf || "sage", { transform: "rotate(38)", fill: false, halo: false });
    } else if (kind === "keri") {    // paisley
      A(keriD, o.petal || "rose");
      A(keriInD, o.petal || "rose", { fill: false, halo: false });
      g._knots = () => knots(g, [[-3, 4], [1, -1], [5, -7]], 1.05, o.knot || "gold");
    } else if (kind === "murri") {   // rice-grain cluster
      for (let i = 0; i < 6; i++) A("M0 -4C2.6 -6 2.6 -12 0 -14C-2.6 -12 -2.6 -6 0 -4Z", o.petal || "rose", { transform: `rotate(${i * 60})` });
      g._knots = () => knots(g, [[0, 0]], 1.5, o.knot || "gold");
    } else if (kind === "leaf") {
      A(leafD(o.L || 22, o.W || 8), o.leaf || "sage");
      A(veinD(o.L || 22), o.leaf || "sage", { fill: false, halo: false });
    }
    if (!o.animate && g._knots) g._knots();
    items.motif = g;
    return items;
  }

  /* bel (vine) along an arc: stem + alternating leaves + a flower in the middle */
  function bel(parent, cx, cy, r, a0, a1, o = {}) {
    const items = [], rad = a => a * Math.PI / 180;
    const P = a => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    const [x0, y0] = P(a0), [x1, y1] = P(a1);
    items.push(stitch(parent, `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 ${a1 > a0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`, { thread: "sage", w: 1.1, halo: false, animate: o.animate, defs: o.defs }));
    const n = o.n || 6, mid = (a0 + a1) / 2;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      if (Math.abs(a - mid) < (a1 - a0) / n * .6) continue;
      const [x, y] = P(a), dir = a1 > a0 ? 1 : -1, side = i % 2 ? 1 : -1;
      const ang = a + 90 * dir + side * 52;               // along the vine, tilted out/in
      items.push(...motif(parent, "leaf", x, y, .72, ang + 90, { animate: o.animate, defs: o.defs, L: 22, W: 8 }));
    }
    const [mx, my] = P(mid);
    items.push(...motif(parent, o.flower || "phool", mx, my, o.fs || .95, 0, { animate: o.animate, defs: o.defs }));
    return items;
  }

  /* ---------- sequencing: reveal items one after another ---------- */
  function sequence(items, root) {
    items.forEach(it => { it.len = it.thread.getTotalLength(); });
    const total = items.reduce((s, it) => s + it.len, 0);
    let mats = null;
    const toRoot = it => {
      if (!mats) mats = new Map();
      if (!mats.has(it)) mats.set(it, root.getCTM().inverse().multiply(it.thread.getCTM()));
      return mats.get(it);
    };
    function set(p) {
      let dist = p * total, cur = null, curD = 0;
      for (const it of items) {
        const f = Math.max(0, Math.min(1, dist / it.len));
        if (it.mpath) { it.mpath.setAttribute("stroke-dashoffset", (1 - f).toFixed(4)); it.mpath.style.visibility = f > 0 ? "visible" : "hidden"; }
        if (it.fillEl) it.fillEl.style.opacity = f >= 1 ? 1 : f > .9 ? (f - .9) * 10 : 0;
        if (!cur && f < 1 && f > 0) { cur = it; curD = dist; }
        dist -= it.len;
      }
      return cur ? { it: cur, d: curD } : null;
    }
    function point(at) {
      const it = at.it, L = it.len, d = Math.max(.5, Math.min(L - .5, at.d));
      const m = toRoot(it), a = it.thread.getPointAtLength(d), b = it.thread.getPointAtLength(Math.min(L, d + 1.5));
      const A = new DOMPoint(a.x, a.y).matrixTransform(m), B = new DOMPoint(b.x, b.y).matrixTransform(m);
      return { x: A.x, y: A.y, ang: Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI };
    }
    return { set, point, total, items };
  }

  /* the needle: tip at (0,0), points along +x, thread trailing from the eye */
  function needle(root, scale = 1) {
    const g = el("g", { class: "needle", style: "pointer-events:none" }, root);
    const s = el("g", { transform: `scale(${scale})` }, g);
    const defs = el("defs", {}, s);
    const lg = el("linearGradient", { id: "ndl" + (++uid), x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#ffffff" }, lg); el("stop", { offset: .45, "stop-color": "#c9ccd3" }, lg); el("stop", { offset: 1, "stop-color": "#7e828c" }, lg);
    g._thread = el("path", { d: "M-58 0C-80 4 -96 26 -92 52", fill: "none", stroke: "#b04f66", "stroke-width": 1.3, "stroke-linecap": "round" }, s);
    el("path", { d: "M2 0L-10 -1.5L-60 -2.2C-64 -2.2 -65 2.2 -60 2.2L-10 1.5Z", fill: "rgba(60,30,40,.18)", transform: "translate(3 5)" }, s);
    el("path", { d: "M2 0L-10 -1.5L-60 -2.2C-64 -2.2 -65 2.2 -60 2.2L-10 1.5Z", fill: `url(#${lg.id})`, stroke: "#6d717a", "stroke-width": .25 }, s);
    el("ellipse", { cx: -56, cy: 0, rx: 3.2, ry: .8, fill: "#f8f1ea" }, s);
    g.style.opacity = 0;
    return g;
  }

  function play(seq, dur, needleEl, onDone, delay = 0) {
    const t0 = performance.now() + delay;
    return new Promise(res => {
      function fr(now) {
        const p = Math.max(0, Math.min(1, (now - t0) / dur));
        const at = seq.set(p);
        if (needleEl) {
          if (at && p < 1) {
            const q = seq.point(at), bob = Math.sin(at.d * 1.9) * 1.6;
            needleEl.style.opacity = 1;
            needleEl.setAttribute("transform", `translate(${q.x.toFixed(1)} ${(q.y + bob).toFixed(1)}) rotate(${(q.ang + 18).toFixed(1)})`);
          } else if (p >= 1) needleEl.style.opacity = 0;
        }
        if (p < 1) requestAnimationFrame(fr); else { onDone && onDone(); res(); }
      }
      requestAnimationFrame(fr);
    });
  }

  /* ---------- the embroidery hoop with the names ---------- */
  // viewBox: -102 -248 490 526 ; fabric centre (143, 32)
  function hoop(svg, o = {}) {
    const P = window.STITCH_PATHS, animate = !!o.animate;
    svg.setAttribute("viewBox", "-102 -248 490 526");
    const defs = el("defs", {}, svg);
    const id = "h" + (++uid);
    const cx = 143, cy = 32, R = 214;
    // gradients
    const fab = el("radialGradient", { id: id + "f", cx: .46, cy: .42, r: .62 }, defs);
    [[0, "#fffcf7"], [.7, "#fbf3ea"], [.93, "#f1e2d6"], [1, "#e6d1c3"]].forEach(([a, c]) => el("stop", { offset: a, "stop-color": c }, fab));
    const wood = el("linearGradient", { id: id + "w", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    [[0, "#f1dcb8"], [.35, "#d9b386"], [.65, "#c49564"], [1, "#a57446"]].forEach(([a, c]) => el("stop", { offset: a, "stop-color": c }, wood));
    const brass = el("linearGradient", { id: id + "b", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [[0, "#8c6a36"], [.45, "#f2dca0"], [1, "#9b7840"]].forEach(([a, c]) => el("stop", { offset: a, "stop-color": c }, brass));
    const weave = el("pattern", { id: id + "p", width: 3, height: 3, patternUnits: "userSpaceOnUse" }, defs);
    el("path", { d: "M0 .5H3M.5 0V3", stroke: "rgba(150,110,95,.09)", "stroke-width": .6 }, weave);
    const clip = el("clipPath", { id: id + "c" }, defs);
    el("circle", { cx, cy, r: R }, clip);

    // shadow + fabric
    const bl = el("filter", { id: id + "s", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
    el("feGaussianBlur", { stdDeviation: 10 }, bl);
    el("ellipse", { cx: cx + 6, cy: cy + 16, rx: R + 16, ry: R + 12, fill: "rgba(90,50,50,.14)", filter: `url(#${id}s)` }, svg);
    el("circle", { cx, cy, r: R, fill: `url(#${id}f)` }, svg);
    el("rect", { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: `url(#${id}p)`, "clip-path": `url(#${id}c)` }, svg);
    // pull lines (fabric under tension)
    const pull = el("g", { "clip-path": `url(#${id}c)`, opacity: .5 }, svg);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; el("path", { d: `M${cx + Math.cos(a) * (R - 3)} ${cy + Math.sin(a) * (R - 3)}L${cx + Math.cos(a) * (R - 22)} ${cy + Math.sin(a) * (R - 22)}`, stroke: "rgba(170,120,110,.12)", "stroke-width": 1.2 }, pull); }

    const art = el("g", {}, svg);
    // decorative bel, already embroidered
    const belItems = [
      ...bel(art, cx, cy, 190, -126, -54, { n: 6, flower: "phool", fs: .9 }),
      ...bel(art, cx, cy, 190, 54, 126, { n: 6, flower: "gul", fs: .82 }),
    ];
    motif(art, "keri", cx - 191, cy + 4, .62, -90);
    motif(art, "keri", cx + 191, cy + 4, .62, 90);

    // names
    const names = el("g", { transform: "translate(0 0)" }, art);
    const items = [];
    const word = (w, tx, ty, s) => {
      const g = el("g", { transform: `translate(${tx} ${ty}) scale(${s})` }, names);
      w.d.forEach(d => items.push(stitch(g, d, { thread: o.thread || "rose", w: 1.9, animate, defs })));
    };
    word(P.simeen, 0, -20, 1);
    word(P.amp, 113, 37, .72);
    word(P.fahed, 6, 128, 1);

    // the hoop rings (drawn over the fabric edge)
    el("circle", { cx, cy, r: R + 4, fill: "none", stroke: `url(#${id}w)`, "stroke-width": 9 }, svg);
    el("circle", { cx, cy, r: R + 13, fill: "none", stroke: `url(#${id}w)`, "stroke-width": 10 }, svg);
    el("circle", { cx, cy, r: R + 8.6, fill: "none", stroke: "rgba(90,55,30,.35)", "stroke-width": .8 }, svg);
    el("circle", { cx, cy, r: R + 17, fill: "none", stroke: "rgba(255,245,225,.55)", "stroke-width": .8 }, svg);
    el("circle", { cx, cy, r: R - .5, fill: "none", stroke: "rgba(90,55,30,.25)", "stroke-width": 1 }, svg);
    // screw at the top
    const sy = cy - R - 18;
    el("rect", { x: cx - 13, y: sy - 15, width: 26, height: 16, rx: 3, fill: `url(#${id}w)`, stroke: "rgba(90,55,30,.35)", "stroke-width": .8 }, svg);
    el("rect", { x: cx - 3.2, y: sy - 34, width: 6.4, height: 22, rx: 1.5, fill: `url(#${id}b)` }, svg);
    el("rect", { x: cx - 9, y: sy - 40, width: 18, height: 9, rx: 2.5, fill: `url(#${id}b)`, stroke: "rgba(90,60,20,.4)", "stroke-width": .6 }, svg);

    const api = { svg, art, names, items, defs };
    if (animate) {
      api.seq = sequence(items, art);
      api.needle = needle(art, 1);
      api.play = (dur = 6200) => play(api.seq, dur, api.needle);
      api.done = () => api.seq.set(1);
    }
    return api;
  }

  /* a single word (or "17") stitched into any svg; returns sequence when animate */
  function word(svg, key, o = {}) {
    const P = window.STITCH_PATHS[key], [x, y, w, h] = P.box, pad = o.pad || 0;
    svg.setAttribute("viewBox", `${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}`);
    const defs = el("defs", {}, svg), root = el("g", {}, svg), items = [];
    P.d.forEach(d => items.push(stitch(root, d, { thread: o.thread || "rose", w: o.w || 1.5, animate: o.animate, defs })));
    const api = { root, items };
    if (o.animate) { api.seq = sequence(items, root); if (o.needle) api.needle = needle(root, o.needleScale || 1); api.play = dur => play(api.seq, dur || 2600, api.needle); }
    return api;
  }

  window.Stitch = { el, stitch, motif, bel, knots, sequence, needle, play, hoop, word, THREADS };
})();
