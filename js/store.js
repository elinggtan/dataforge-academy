/* DataForge V3 learning profiles. Everything stays in this browser.
 * V2 key "dfa2:progress" is only ever read, never written or removed. */
(function (root, factory) { const m = factory(); if (typeof module === "object" && module.exports) module.exports = m; else root.DFStore = m; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const OLD = "dfa2:progress", IDX = "dfa3:index", P = id => "dfa3:p:" + id, PARTS = ["lessons", "tasks", "projects", "unlock", "drafts", "labs", "cafe", "fav", "notes", "done"];
  const obj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const blank = () => ({ v: 3, lessons: {}, tasks: {}, projects: {}, unlock: {}, drafts: {}, labs: {}, cafe: {}, fav: {}, notes: {}, done: {}, log: [], last: null, prefs: { track: "all" }, u: 0 });
  // accept V2 (v:1 or no version) and V3 files; throws with a reason on anything else, never half-reads
  function normalise(d) {
    if (typeof d === "string") { try { d = JSON.parse(d.replace(/^\ufeff/, "")); } catch (e) { throw new Error("这个文件不完整，或不是进度文件"); } }
    if (obj(d) && d.app === "dataforge" && obj(d.data)) d = d.data;
    if (!obj(d) || !obj(d.tasks)) throw new Error("这不是 DataForge 的进度文件");
    if (d.v != null && d.v !== 1 && d.v !== 3) throw new Error("这个文件来自更新的版本（v" + String(d.v).slice(0, 8) + "），请先刷新网站");
    const o = blank();
    PARTS.forEach(k => { if (obj(d[k])) for (const id in d[k]) if (id !== "__proto__" && d[k][id] != null) o[k][id] = d[k][id]; });
    for (const id in o.tasks) { const t = o.tasks[id]; if (!obj(t)) { delete o.tasks[id]; continue; } t.att = Array.isArray(t.att) ? t.att.filter(a => obj(a) && typeof a.ts === "number") : []; }
    for (const id in o.lessons) if (!obj(o.lessons[id])) delete o.lessons[id];
    for (const id in o.projects) if (!obj(o.projects[id])) delete o.projects[id];
    o.log = Array.isArray(d.log) ? d.log.filter(x => obj(x) && Array.isArray(x.items) && x.task) : []; o.last = typeof d.last === "string" ? d.last : null;
    if (obj(d.prefs)) o.prefs = Object.assign(o.prefs, d.prefs); o.u = +d.u || 0; return o;
  }
  const lastTs = t => Math.max(t.u || 0, t.resetAt || 0, ...(t.att || []).map(a => a.ts));
  function mergeTask(a, b) {
    const [o, n] = lastTs(a) > lastTs(b) ? [b, a] : [a, b], reset = Math.max(a.resetAt || 0, b.resetAt || 0), live = [a, b].filter(t => !reset || (t.resetAt || 0) === reset || lastTs(t) > reset);
    const r = Object.assign({}, (o.resetAt || 0) === (n.resetAt || 0) ? o : {}, n), seen = {};
    r.att = [].concat(...live.map(t => t.att || [])).filter(x => x.ts > reset && !seen[x.ts] && (seen[x.ts] = 1)).sort((x, y) => x.ts - y.ts).slice(-30);
    if ((o.resetAt || 0) === (n.resetAt || 0)) { const min = k => { const v = [a[k], b[k]].filter(Boolean); if (v.length) r[k] = Math.min(...v); }; min("passAt"); min("revealedAt"); r.hint = Math.max(a.hint || 0, b.hint || 0) || undefined; r.selfOk = a.selfOk || b.selfOk || undefined; }
    if (reset) r.resetAt = reset; return JSON.parse(JSON.stringify(r));
  }
  // merging the same file twice gives the same result as once
  function merge(a, b) {
    a = normalise(a); b = normalise(b); const newer = (b.u || 0) >= (a.u || 0) ? b : a, older = newer === b ? a : b, o = blank();
    PARTS.forEach(k => { new Set([...Object.keys(a[k]), ...Object.keys(b[k])]).forEach(id => { const x = a[k][id], y = b[k][id]; if (x === undefined || y === undefined) { o[k][id] = x === undefined ? y : x; return; }
      if (k === "tasks") o[k][id] = mergeTask(x, y); else if (k === "lessons") o[k][id] = Object.assign({}, older[k][id], newer[k][id], { viewed: Math.min(x.viewed || Infinity, y.viewed || Infinity) === Infinity ? undefined : Math.min(x.viewed || Infinity, y.viewed || Infinity) });
      else if (obj(x) && obj(y)) { const [p, q] = (x.u || 0) > (y.u || 0) ? [y, x] : (x.u || 0) < (y.u || 0) ? [x, y] : [older[k][id], newer[k][id]]; o[k][id] = Object.assign({}, p, q); if (x.done || y.done) o[k][id].done = Math.min(x.done || Infinity, y.done || Infinity); }
      else o[k][id] = newer[k][id]; }); });
    const seen = {}; o.log = a.log.concat(b.log).filter(x => { const k = x.ts + x.task; if (seen[k]) { if (x.note && !seen[k].note) seen[k].note = x.note; return false; } seen[k] = x; return true; }).sort((x, y) => y.ts - x.ts).slice(0, 200);
    o.last = newer.last || older.last; o.prefs = Object.assign({}, older.prefs, newer.prefs); o.u = Math.max(a.u, b.u); return JSON.parse(JSON.stringify(o));
  }
  const summary = d => { d = normalise(d); const t = Object.values(d.tasks); return { lessons: Object.keys(d.lessons).length, tasks: t.filter(x => x.att.length).length, attempts: t.reduce((s, x) => s + x.att.length, 0), projects: Object.keys(d.projects).length, labs: Object.values(d.labs).filter(x => x.done).length, cafe: Object.values(d.cafe).filter(x => x.done).length, notes: Object.keys(d.notes).length, log: d.log.length }; };

  function open(ls, ss, opt) {
    opt = opt || {}; const now = opt.now || Date.now, X = { ok: true, dirty: false, S: blank(), id: null, onSave: () => {}, onOther: () => {} }; let timer = null, stamp = 0;
    const read = k => { try { return ls.getItem(k); } catch (e) { X.ok = false; return null; } };
    const write = (k, v) => { try { ls.setItem(k, v); X.ok = true; return true; } catch (e) { X.ok = false; return false; } };
    const index = () => { try { const i = JSON.parse(read(IDX)); if (i && Array.isArray(i.profiles)) return i; } catch (e) { /* rebuilt below */ } return { v: 3, profiles: [], active: null }; };
    X.profiles = () => index().profiles; X.old = () => read(OLD); X.oldSeen = () => !!index().oldSeen; X.markOld = v => { const i = index(); i.oldSeen = v || now(); write(IDX, JSON.stringify(i)); };
    X.create = (name, icon, data) => { const i = index(), id = "p" + now().toString(36) + Math.random().toString(36).slice(2, 6); i.profiles.push({ id, name: String(name || "我").trim().slice(0, 20) || "我", icon: icon || "🐱", at: now() }); i.active = id; if (!write(P(id), JSON.stringify(data ? normalise(data) : blank())) || !write(IDX, JSON.stringify(i))) { X.S = data ? normalise(data) : blank(); return null; } X.use(id); return id; };
    X.rename = (id, name, icon) => { const i = index(), p = i.profiles.find(x => x.id === id); if (p) { p.name = String(name).trim().slice(0, 20) || p.name; if (icon) p.icon = icon; write(IDX, JSON.stringify(i)); } };
    X.use = id => { X.flush(); const raw = read(P(id)); let d = blank(); X.broken = null; if (raw) try { d = normalise(raw); } catch (e) { X.broken = raw; write(P(id) + ":damaged", raw); } X.S = d; X.id = id; stamp = d.u; try { ss.setItem("dfa3:active", id); } catch (e) { /* this tab only */ } const i = index(); if (i.active !== id) { i.active = id; write(IDX, JSON.stringify(i)); } };
    X.remove = id => { clearTimeout(timer); timer = null; X.dirty = false; try { ls.removeItem(P(id)); } catch (e) { X.ok = false; } const i = index(); i.profiles = i.profiles.filter(p => p.id !== id); if (i.active === id) i.active = i.profiles[0] ? i.profiles[0].id : null; write(IDX, JSON.stringify(i)); if (X.id === id) { X.id = null; X.S = blank(); stamp = 0; if (i.active) X.use(i.active); } };
    X.me = () => index().profiles.find(p => p.id === X.id) || null;
    X.flush = () => { clearTimeout(timer); timer = null; if (!X.dirty || !X.id) return; const raw = read(P(X.id)); if (raw === null && !index().profiles.some(p => p.id === X.id)) { X.dirty = false; return; }
      if (raw) try { const d = normalise(raw); if (d.u !== stamp) { const m = merge(d, X.S); Object.keys(m).forEach(k => { X.S[k] = m[k]; }); } } catch (e) { /* keep our copy */ }
      X.S.u = stamp = Math.max(now(), (X.S.u || 0) + 1); if (write(P(X.id), JSON.stringify(X.S))) X.dirty = false; X.onSave(X.ok); };
    X.save = () => { X.dirty = true; if (!X.id) { if (X.create("我", "🐱", X.S) === null) X.onSave(false); X.dirty = false; return; } clearTimeout(timer); timer = setTimeout(X.flush, 200); };
    X.replace = d => { X.S = normalise(d); X.S.u = now(); stamp = -1; if (X.id) { stamp = X.S.u; write(P(X.id), JSON.stringify(X.S)); X.dirty = false; } };
    X.external = key => { if (key === P(X.id)) { const raw = read(key); if (!raw) return; try { const d = normalise(raw); if (d.u === stamp) return; const m = X.dirty ? merge(d, X.S) : d; Object.keys(m).forEach(k => { X.S[k] = m[k]; }); stamp = d.u; X.onOther(); } catch (e) { /* ignore half-written data */ } } };
    X.exportText = () => { X.flush(); return JSON.stringify({ app: "dataforge", v: 3, exportedAt: new Date(now()).toISOString(), profile: (X.me() || {}).name || "", data: X.S }); };
    const i = index(); let want = null; try { want = ss.getItem("dfa3:active"); } catch (e) { /* fine */ }
    const pick = i.profiles.find(p => p.id === want) || i.profiles.find(p => p.id === i.active) || i.profiles[0]; if (pick) X.use(pick.id);
    try { ls.setItem("dfa3:probe", "1"); ls.removeItem("dfa3:probe"); } catch (e) { X.ok = false; }
    return X;
  }
  return { open, merge, normalise, blank, summary, KEYS: { OLD, IDX, P } };
});
