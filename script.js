/* =========================================================
   FOCA FERRE · script.js (vanilla, sin dependencias)
   Cada módulo corre aislado (safe): si uno falla, el resto sigue
   y el contenido siempre queda visible.
   ========================================================= */
"use strict";

/* Número de WhatsApp del negocio (10 dígitos, sin +52). Vacío = se ocultan CTA y envío. */
const WHATSAPP_NUMBER = "5641959130";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mqDesk = window.matchMedia("(min-width:1024px)");
const finePointer = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease3 = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
const safe = (fn, name) => { try { fn(); } catch (e) { if (window.console) console.warn("[foca] " + (name || fn.name), e); } };
const waURL = (msg) => `https://wa.me/52${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

/* ---------- WhatsApp: enlaces reales o degradación elegante ---------- */
function setupWA() {
  const has = !!WHATSAPP_NUMBER;
  if (!has) {
    $$(".wa-only").forEach((el) => (el.hidden = true));
    const s = $("#qSubmit"); if (s) s.hidden = true;
    const n = $("#qNote"); if (n) n.textContent = "Por ahora escríbenos o visítanos en la sucursal.";
    return;
  }
  $$("[data-wa]").forEach((a) => {
    a.href = waURL(a.dataset.wa);
    a.target = "_blank";
    a.rel = "noopener";
  });
}

/* ---------- Cargador ---------- */
function loader() {
  const L = $("#loader");
  if (!L) { root.classList.add("is-ready"); return; }
  const pct = $("#ldPct"), bar = $("#ldBar");
  const t0 = performance.now();
  const DUR = 1400, MAX = 1600;
  let closed = false, loaded = document.readyState === "complete";
  window.addEventListener("load", () => { loaded = true; });
  function close() {
    if (closed) return; closed = true;
    pct.textContent = "100"; bar.style.transform = "scaleX(1)";
    L.classList.add("is-out");
    root.classList.add("is-ready");
    setTimeout(() => L.classList.add("is-done"), 900);
  }
  function tick(now) {
    if (closed) return;
    const e = now - t0, p = clamp(e / DUR);
    pct.textContent = String(Math.round(p * 100)).padStart(3, "0");
    bar.style.transform = `scaleX(${p})`;
    if ((p >= 1 && loaded) || e >= MAX) close(); else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setTimeout(close, MAX + 200); // respaldo si rAF se pausa
}

/* ---------- Sparks (canvas 2D) ---------- */
const STOPS = [[0, [255, 255, 255]], [.25, [255, 228, 0]], [.6, [255, 122, 0]], [1, [227, 38, 46]]];
function sparkColor(t) {
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1], [t1, c1] = STOPS[i], k = (t - t0) / (t1 - t0);
      return [lerp(c0[0], c1[0], k) | 0, lerp(c0[1], c1[1], k) | 0, lerp(c0[2], c1[2], k) | 0];
    }
  }
  return STOPS[STOPS.length - 1][1];
}
class Sparks {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.ctx = canvas.getContext("2d");
    this.max = opts.max || 110; this.g = opts.gravity || .12; this.gf = opts.groundFrac || .92;
    this.groundY = null; this.P = []; this.vis = false; this.run = false; this.onTick = null;
    this.loop = this.loop.bind(this);
    this.resize();
    window.addEventListener("resize", () => this.resize());
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => { this.vis = es[0].isIntersecting; this.sync(); }).observe(canvas);
    } else { this.vis = true; }
    document.addEventListener("visibilitychange", () => this.sync());
    if (reduce) this.staticFrame(); else this.sync();
  }
  resize() {
    const d = Math.min(window.devicePixelRatio || 1, 1.75);
    this.w = this.c.clientWidth; this.h = this.c.clientHeight;
    this.c.width = Math.max(1, this.w * d); this.c.height = Math.max(1, this.h * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  emit(x, y, n = 1, spread = 1) {
    for (let i = 0; i < n; i++) {
      if (this.P.length >= this.max) this.P.shift();
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.6 * spread, s = 2 + Math.random() * 6;
      this.P.push({ x, y, px: x, py: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 50 + Math.random() * 50, sz: 1 + Math.random() * 2 });
    }
  }
  burst(x, y) { this.emit(x, y, 28, 1.4); }
  step() {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const ground = this.groundY != null ? this.groundY : h * this.gf;
    for (let i = this.P.length - 1; i >= 0; i--) {
      const p = this.P[i];
      p.px = p.x; p.py = p.y; p.vy += this.g; p.x += p.vx; p.y += p.vy; p.life++;
      if (p.y > ground && p.vy > 0) { p.y = ground; p.vy *= -.4; p.vx *= .8; }
      const t = p.life / p.max;
      if (t >= 1) { this.P.splice(i, 1); continue; }
      const c = sparkColor(t);
      ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${(1 - t * t).toFixed(3)})`;
      ctx.lineWidth = Math.min(3, p.sz) * (1 - t * .5);
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
  }
  sync() {
    const should = this.vis && !document.hidden && !reduce;
    if (should && !this.run) { this.run = true; requestAnimationFrame(this.loop); }
    else if (!should) this.run = false;
  }
  loop() {
    if (!this.run) return;
    if (this.w > 0) { if (this.onTick) this.onTick(); this.step(); }
    requestAnimationFrame(this.loop);
  }
  staticFrame() {
    if (this.onTick) this.onTick();
    this.emit(this.w * .5, this.h * .5, 40, 1.2);
    for (let i = 0; i < 10; i++) this.step();
  }
}

/* ---------- Hero: sparks, tilt, parallax ---------- */
let heroVisual = null, heroCanvas = null;
function hero() {
  const canvas = $("#sparks"), diamond = $("#diamond"), sec = $("#inicio");
  if (!canvas || !diamond) return;
  heroCanvas = canvas; heroVisual = $("#heroVisual");
  const small = window.innerWidth < 640;
  const sp = new Sparks(canvas, { max: small ? 55 : 110 });
  let frames = 0, pointer = null;
  sp.onTick = () => {
    const dr = diamond.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const x = dr.left - cr.left + dr.width * .45, y = dr.top - cr.top + dr.height * .56;
    sp.groundY = dr.bottom - cr.top + dr.height * .06;
    sp.emit(x, y, 3 + (Math.random() < .5 ? 1 : 0));
    if (++frames % 240 === 0) sp.burst(x, y);
    if (pointer && performance.now() - pointer.t < 120) {
      sp.emit(pointer.x - cr.left, pointer.y - cr.top, 2, .8);
    }
  };
  if (reduce) sp.staticFrame();
  if (finePointer && !reduce) {
    sec.addEventListener("pointermove", (e) => {
      pointer = { x: e.clientX, y: e.clientY, t: performance.now() };
      const r = diamond.getBoundingClientRect();
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1);
      diamond.style.setProperty("--ty", (nx * 6).toFixed(2) + "deg");
      diamond.style.setProperty("--tx", (-ny * 6).toFixed(2) + "deg");
    });
    sec.addEventListener("pointerleave", () => { diamond.style.setProperty("--ty", "0deg"); diamond.style.setProperty("--tx", "0deg"); });
  } else if (!reduce && "DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null) return;
      diamond.style.setProperty("--ty", (clamp(e.gamma / 45, -1, 1) * 5).toFixed(2) + "deg");
      diamond.style.setProperty("--tx", (-clamp(((e.beta || 45) - 45) / 45, -1, 1) * 5).toFixed(2) + "deg");
    }, { passive: true });
  }
}

/* ---------- Cabecera, menú, progreso, riel, cursor, magnéticos ---------- */
function chrome() {
  const burger = $("#burger"), menu = $("#menu");
  const closeMenu = () => {
    if (!menu) return;
    menu.classList.remove("is-open"); menu.setAttribute("aria-hidden", "true");
    burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Abrir menú");
    document.body.classList.remove("no-scroll");
  };
  if (burger && menu) {
    burger.addEventListener("click", () => {
      const open = !menu.classList.contains("is-open");
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      document.body.classList.toggle("no-scroll", open);
    });
    $$("a", menu).forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
    mqDesk.addEventListener && mqDesk.addEventListener("change", closeMenu);
  }

  if (finePointer) {
    const cur = $(".cursor");
    if (cur) {
      document.body.classList.add("has-cursor");
      let tx = -100, ty = -100, cx = -100, cy = -100;
      window.addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
      document.addEventListener("pointerover", (e) => { cur.classList.toggle("is-hover", !!e.target.closest("a,button,[data-cursor]")); });
      (function loop() {
        cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2);
        cur.style.transform = `translate3d(${cx}px,${cy}px,0) rotate(45deg)`;
        requestAnimationFrame(loop);
      })();
    }
    $$(".btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
        b.style.translate = `${dx}px ${dy}px`;
      });
      b.addEventListener("pointerleave", () => { b.style.translate = ""; });
    });
  }
}

/* ---------- Revelados con respaldo por geometría ---------- */
const pending = new Set();
let io = null;
function reveal(el) {
  if (el.classList.contains("is-in")) return;
  el.classList.add("is-in");
  pending.delete(el);
  if (io) io.unobserve(el);
}
function revealInView() {
  const vh = window.innerHeight, vw = window.innerWidth;
  pending.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * .94 && r.bottom > 0 && r.left < vw && r.right > 0) reveal(el);
  });
  counters.forEach((c) => {
    if (c.done) return;
    const r = c.el.getBoundingClientRect();
    if (r.top < vh * .95 && r.bottom > 0) startCount(c);
  });
}
function revealSetup() {
  $$(".rv,.rv-img,.rv-stagger,.rv-line,.rv-draw").forEach((el) => pending.add(el));
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) reveal(e.target); }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    pending.forEach((el) => io.observe(el));
  }
}

/* ---------- Contadores ---------- */
const counters = [];
function fmt(c, v) {
  const s = c.comma ? Math.round(v).toLocaleString("en-US") : v.toFixed(c.dec);
  return c.prefix + s + c.suffix;
}
function startCount(c) {
  if (c.done) return; c.done = true;
  if (reduce) { c.el.textContent = fmt(c, c.end); return; }
  const t0 = performance.now(), D = 1600;
  (function step(now) {
    const k = clamp((now - t0) / D);
    c.el.textContent = fmt(c, c.end * ease3(k));
    if (k < 1) requestAnimationFrame(step); else c.el.textContent = fmt(c, c.end);
  })(t0);
}
function countersSetup() {
  $$("[data-count]").forEach((el) => {
    const d = el.dataset;
    counters.push({ el, end: parseFloat(d.count), dec: +(d.dec || 0), prefix: d.prefix || "", suffix: d.suffix || "", comma: !!d.comma, done: false });
  });
  if ("IntersectionObserver" in window) {
    const o = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { const c = counters.find((x) => x.el === e.target); if (c) startCount(c); o.unobserve(e.target); }
    }), { threshold: .4 });
    counters.forEach((c) => o.observe(c.el));
  }
}

/* ---------- Manifiesto por palabras ---------- */
let words = [];
function manifestoSetup() {
  const h = $("[data-words]");
  if (!h) return;
  const wrapText = (node) => {
    $$(":scope > *", node).forEach(() => {});
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(" "));
          else { const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); }
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) wrapText(n);
    });
  };
  wrapText(h);
  words = $$(".w", h);
}
function updateManifesto(p, pinned) {
  if (!words.length) return;
  const pp = pinned ? clamp(p * 1.12) : clamp((p - .2) / .35);
  const N = words.length;
  words.forEach((w, i) => {
    const k = clamp((pp - (i / N) * .85) / .15);
    w.style.setProperty("--k", k.toFixed(3));
  });
}

/* ---------- Catálogo horizontal ---------- */
const cat = { sec: null, track: null, max: 0, cards: [] };
function catSetup() {
  cat.sec = $("#acero"); cat.track = $("#catTrack");
  if (!cat.sec) return;
  cat.cards = $$(".card", cat.track);
  const dots = $$("#catDots i");
  cat.track.addEventListener("scroll", () => {
    if (mqDesk.matches) return;
    const mid = cat.track.getBoundingClientRect().left + cat.track.clientWidth / 2;
    let best = 0, bd = 1e9;
    cat.cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
    dots.forEach((d, i) => d.classList.toggle("on", i === best));
  }, { passive: true });
}
function catLayout() {
  if (!cat.sec) return;
  const on = root.classList.contains("js") && mqDesk.matches;
  if (on) {
    cat.max = Math.max(0, cat.track.scrollWidth - window.innerWidth);
    cat.sec.style.height = (cat.max + window.innerHeight * 1.4) + "px";
  } else { cat.sec.style.height = ""; cat.track.style.transform = ""; }
}
function updateCat(p) {
  if (!(root.classList.contains("js") && mqDesk.matches)) return;
  cat.track.style.transform = `translate3d(${(-p * cat.max).toFixed(1)}px,0,0)`;
  const ticks = $(".cat__ticks", cat.sec);
  if (ticks) ticks.style.setProperty("--mk", (p * (ticks.clientWidth - 3)).toFixed(1));
  const n = Math.min(6, Math.floor(p * 6) + 1);
  const el = $("#catCount"); if (el) el.textContent = String(n).padStart(2, "0") + "/06";
}

/* ---------- Corte (scrollytelling) ---------- */
const corte = { ph: [], steps: [], sp: null, em: { x: .28, y: .51 }, active: 0, targets: [[.28, .51], [.71, .64], [.43, .42]] };
function corteSetup() {
  const frame = $("#frame");
  if (!frame) return;
  corte.frame = frame;
  corte.ph = $$(".frame__ph", frame);
  corte.steps = $$(".step");
  corte.hud = $("#hudCut");
  const cv = $("#sparks2");
  if (cv) {
    corte.sp = new Sparks(cv, { max: 90, groundFrac: .98 });
    corte.sp.onTick = () => {
      if (!corte.sp.w) return;
      const t = corte.targets[corte.active];
      corte.em.x = lerp(corte.em.x, t[0], .06); corte.em.y = lerp(corte.em.y, t[1], .06);
      corte.sp.emit(corte.em.x * corte.sp.w, corte.em.y * corte.sp.h, 2);
    };
  }
}
function updateCorte(p) {
  if (!(root.classList.contains("js") && mqDesk.matches) || !corte.ph.length) return;
  const a = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
  [1, 2].forEach((i) => {
    const cx = 100 * (1 - clamp((p - (i / 3 - .06)) / .12));
    corte.ph[i].style.setProperty("--cx", cx.toFixed(2) + "%");
    const beam = $(".beam", corte.ph[i]);
    if (beam) beam.style.opacity = cx > 0.5 && cx < 99.5 ? 1 : 0;
  });
  if (a !== corte.active) {
    corte.active = a;
    corte.steps.forEach((s, i) => s.classList.toggle("is-active", i === a));
    if (corte.hud) corte.hud.textContent = `CORTE 0${a + 1}/03`;
    if (corte.sp && corte.sp.w) { const t = corte.targets[a]; corte.sp.burst(t[0] * corte.sp.w, t[1] * corte.sp.h); }
  }
}

/* ---------- Entrega: la imagen que se abre ---------- */
let route = null;
function openSetup() {
  const path = $("#routePath"), truck = $("#truck");
  if (path && truck) route = { path, truck, len: path.getTotalLength(), draw: $("#routeDraw") };
}
function updateOpen(p, sec) {
  const img = $("#openImg"); if (!img) return;
  const im = img.firstElementChild;
  if (reduce) { img.style.clipPath = "none"; sec.classList.add("is-text", "is-open"); return; }
  const k = .1 + .9 * ease3(clamp(p / .7));
  img.style.clipPath = k >= .999 ? "none" :
    `polygon(50% ${50 - 100 * k}%, ${50 + 100 * k}% 50%, 50% ${50 + 100 * k}%, ${50 - 100 * k}% 50%)`;
  img.style.setProperty("--os", (1.3 - .3 * clamp(p / .8)).toFixed(3));
  sec.classList.toggle("is-text", p > .55);
  sec.classList.toggle("is-open", p > .2);
  const shade = $(".open__shade", img);
  if (shade) shade.style.opacity = clamp(p * 1.6).toFixed(2);
  if (route) {
    const f = clamp(p / .9);
    route.draw.style.strokeDashoffset = (1 - f).toFixed(3);
    const pt = route.path.getPointAtLength(route.len * f);
    route.truck.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${(pt.y - 3).toFixed(1)})`);
  }
}

/* ---------- Proceso: línea láser ---------- */
function updateProc(vh) {
  const list = $("#procList"); if (!list) return;
  const r = list.getBoundingClientRect();
  const p = clamp((vh * .6 - r.top) / r.height);
  const d = $("#procDraw"), sp = $("#procSpark");
  if (d) d.style.strokeDashoffset = (1 - p).toFixed(3);
  if (sp) { sp.style.top = (p * 100).toFixed(2) + "%"; sp.style.opacity = p > 0 && p < 1 ? 1 : 0; }
  $$(".pstep", list).forEach((s) => s.classList.toggle("on", s.getBoundingClientRect().top < vh * .6));
}

/* ---------- Galería + lightbox ---------- */
function gallerySetup() {
  const wrap = $("#gallery"); if (!wrap) return;
  const items = $$(".g[data-idx]", wrap);
  $$(".gal__row", wrap).forEach((row) => {
    const track = row.firstElementChild;
    if (reduce) return;
    Array.from(track.children).forEach((c) => {
      const k = c.cloneNode(true);
      k.setAttribute("aria-hidden", "true"); k.tabIndex = -1;
      track.appendChild(k);
    });
    row.classList.add("is-loop");
  });
  const dlg = $("#lightbox"), img = $("#lbImg"), cap = $("#lbCap");
  if (!dlg || typeof dlg.showModal !== "function") return;
  let cur = 0;
  const show = (i) => {
    cur = (i + items.length) % items.length;
    const it = items[cur], im = $("img", it);
    img.src = im.currentSrc || im.src; img.alt = im.alt;
    img.style.clipPath = it.hasAttribute("data-hide-bottom") ? "inset(0 0 12% 0)" : "";
    cap.textContent = it.dataset.cap || "";
  };
  wrap.addEventListener("click", (e) => {
    const g = e.target.closest(".g"); if (!g) return;
    show(+g.dataset.idx); dlg.showModal();
  });
  $("#lbClose").addEventListener("click", () => dlg.close());
  $("#lbPrev").addEventListener("click", () => show(cur - 1));
  $("#lbNext").addEventListener("click", () => show(cur + 1));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });
}

/* ---------- Tarjetas "para quién" con inclinación 3D ---------- */
function tiltSetup() {
  if (!finePointer || reduce) return;
  $$(".tcard").forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transition = "opacity .9s var(--ease), transform .1s linear";
      c.style.setProperty("--rx", ((.5 - y) * 16).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - .5) * 16).toFixed(2) + "deg");
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    });
    c.addEventListener("pointerleave", () => {
      c.style.transition = ""; c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg");
    });
  });
}

/* ---------- Estado vivo del horario (hora de CDMX) ---------- */
function openStatus() {
  const badge = $("#openBadge"), txt = $("#openTxt");
  if (!badge) return;
  let wd = 0, mins = 0;
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const g = (t) => (parts.find((p) => p.type === t) || {}).value;
    wd = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[g("weekday")] || 0;
    mins = (parseInt(g("hour"), 10) % 24) * 60 + parseInt(g("minute"), 10);
  } catch (e) { return; }
  const open = (wd >= 1 && wd <= 5 && mins >= 480 && mins < 1050) || (wd === 6 && mins >= 480 && mins < 810);
  badge.classList.toggle("is-open", open);
  txt.textContent = open ? "Abierto ahora" : "Fuera de horario: escríbenos y te respondemos al abrir";
  $$("#hours li").forEach((li) => { if (li.dataset.days.split(",").includes(String(wd))) li.classList.add("today"); });
}

/* ---------- Cotizador → WhatsApp ---------- */
function quoteSetup() {
  const form = $("#qform"); if (!form) return;
  const T = { n: $("#tNombre"), m: $("#tMaterial"), c: $("#tCorte"), me: $("#tMedidas"), e: $("#tEntrega") };
  const addr = $("#addrField");
  const vals = () => {
    const fd = new FormData(form);
    return {
      nombre: (fd.get("nombre") || "").toString().trim(),
      material: fd.getAll("material"),
      corte: (fd.get("corte") || "").toString(),
      medidas: (fd.get("medidas") || "").toString().trim(),
      entrega: (fd.get("entrega") || "").toString(),
      dir: (fd.get("direccion") || "").toString().trim()
    };
  };
  const ticket = () => {
    const v = vals();
    T.n.textContent = v.nombre || "—";
    T.m.textContent = v.material.length ? v.material.join(", ") : "—";
    T.c.textContent = v.corte || "—";
    T.me.textContent = v.medidas || "—";
    T.e.textContent = (v.entrega || "—") + (v.entrega && v.dir ? " · " + v.dir : "");
    if (addr) addr.hidden = v.entrega !== "Envío a domicilio CDMX";
  };
  form.addEventListener("input", ticket);
  form.addEventListener("change", ticket);
  ticket();
  const err = (id, msg) => { const el = $(id); if (el) el.textContent = msg; };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = vals();
    err("#eNombre", ""); err("#eMaterial", ""); err("#eMedidas", "");
    let bad = null;
    if (!v.nombre) { err("#eNombre", "Dinos tu nombre para saber con quién hablamos."); bad = bad || $("#qNombre"); }
    if (!v.material.length) { err("#eMaterial", "Elige al menos un material."); bad = bad || $("input[name=material]"); }
    if (!v.medidas) { err("#eMedidas", "Cuéntanos medidas y cantidades, aunque sea aproximado."); bad = bad || $("#qMedidas"); }
    if (bad) { bad.focus(); return; }
    if (!WHATSAPP_NUMBER) { const t = $("#visitanos"); if (t) t.scrollIntoView({ behavior: "smooth" }); return; }
    const msg = `Hola Foca Ferre 👋 Quiero cotizar acero.\n\n• Nombre: ${v.nombre}\n• Material: ${v.material.join(", ")}\n• Corte: ${v.corte || "Por definir"}\n• Medidas y cantidades: ${v.medidas}\n• Entrega: ${v.entrega || "Por definir"}${v.dir ? "\n• Dirección: " + v.dir : ""}\n\nGracias.`;
    const stamp = $("#stamp"), note = $("#qNote");
    if (stamp) { stamp.classList.remove("on"); void stamp.offsetWidth; stamp.classList.add("on"); setTimeout(() => stamp.classList.remove("on"), 5000); }
    if (note) note.textContent = "Abriendo WhatsApp con tu pedido…";
    const w = window.open(waURL(msg), "_blank", "noopener");
    if (!w) window.location.href = waURL(msg);
  });
}

/* ---------- FAQ acordeón animado ---------- */
function faqSetup() {
  const list = $$("#faqList details");
  list.forEach((d) => {
    d.open = true; // el contenido se anima con grid-rows, no con el atributo open
    const s = $("summary", d); s.setAttribute("aria-expanded", "false");
    s.addEventListener("click", (e) => {
      e.preventDefault();
      const was = d.classList.contains("is-open");
      list.forEach((o) => { o.classList.remove("is-open"); $("summary", o).setAttribute("aria-expanded", "false"); });
      if (!was) { d.classList.add("is-open"); s.setAttribute("aria-expanded", "true"); }
    });
  });
}

/* ---------- Burbuja de WhatsApp ---------- */
function waBubble() {
  const b = $("#waBubble"), x = $("#waBubbleX");
  if (!b || !WHATSAPP_NUMBER) return;
  let closed = false;
  try { closed = sessionStorage.getItem("focaWaBubble") === "1"; } catch (e) {}
  if (!closed) setTimeout(() => b.classList.add("show"), 6000);
  x.addEventListener("click", () => {
    b.classList.remove("show");
    try { sessionStorage.setItem("focaWaBubble", "1"); } catch (e) {}
  });
}

/* ---------- Bucle de scroll (un solo rAF) ---------- */
let ticking = false;
const scrubs = [];
const handlers = {
  manifiesto: (p, s) => updateManifesto(p, s.pinned()),
  acero: (p) => updateCat(p),
  corte: (p) => updateCorte(p),
  entrega: (p, s) => updateOpen(p, s.el)
};
function scrubSetup() {
  $$("[data-scrub]").forEach((el) => {
    scrubs.push({ el, id: el.id, pin: el.dataset.pin || "", mode: el.dataset.mode || "", pinned() { return this.pin === "always" || (this.pin === "desk" && mqDesk.matches); } });
  });
}
function frame() {
  ticking = false;
  const y = window.scrollY || window.pageYOffset, vh = window.innerHeight;
  const docH = document.documentElement.scrollHeight - vh;
  safe(() => {
    const prog = docH > 0 ? clamp(y / docH) : 0;
    $("#progressBar").style.transform = `scaleX(${prog})`;
    const rf = $("#railFill"); if (rf) rf.style.transform = `scaleY(${prog})`;
  }, "progress");
  safe(() => {
    const h = $("#hdr");
    h.classList.toggle("is-scrolled", y > 40);
    const menuOpen = document.body.classList.contains("no-scroll");
    h.classList.toggle("is-hidden", !menuOpen && y > 200 && y > frame.lastY);
    frame.lastY = y;
  }, "header");
  safe(() => {
    let cur = null;
    $$("[data-sec]").forEach((s) => { if (s.getBoundingClientRect().top <= vh * .5) cur = s; });
    const l = $("#railLabel"); if (l && cur) l.textContent = cur.dataset.sec;
  }, "rail");
  safe(() => {
    if (y < vh * 1.4 && !reduce) {
      if (heroVisual) heroVisual.style.transform = `translate3d(0,${(y * .2).toFixed(1)}px,0)`;
      if (heroCanvas) heroCanvas.style.transform = `translate3d(0,${(y * .5).toFixed(1)}px,0)`;
    }
  }, "parallax");
  scrubs.forEach((s) => safe(() => {
    const r = s.el.getBoundingClientRect();
    let p;
    if (s.mode === "end") p = clamp((vh - r.top) / r.height);
    else if (s.pinned()) { const d = r.height - vh; p = d > 1 ? clamp(-r.top / d) : 0; }
    else p = clamp((vh - r.top) / (vh + r.height));
    s.el.style.setProperty("--p", p.toFixed(4));
    if (handlers[s.id]) handlers[s.id](p, s);
  }, "scrub " + s.id));
  safe(() => updateProc(vh), "proc");
  safe(revealInView, "reveal");
}
frame.lastY = 0;
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

/* ---------- Arranque ---------- */
safe(setupWA, "wa");
safe(loader, "loader");
safe(chrome, "chrome");
safe(revealSetup, "reveal-setup");
safe(countersSetup, "counters");
safe(manifestoSetup, "manifesto");
safe(catSetup, "cat");
safe(corteSetup, "corte");
safe(openSetup, "open");
safe(scrubSetup, "scrub");
safe(gallerySetup, "gallery");
safe(tiltSetup, "tilt");
safe(openStatus, "status");
safe(quoteSetup, "quote");
safe(faqSetup, "faq");
safe(waBubble, "bubble");
safe(hero, "hero");

safe(() => { $("#toTop") && $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })); }, "totop");

function layout() { safe(catLayout, "catLayout"); onScroll(); }
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", layout);
window.addEventListener("load", () => { layout(); setTimeout(() => { layout(); revealInView(); }, 2000); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
layout();
setTimeout(revealInView, 600);
