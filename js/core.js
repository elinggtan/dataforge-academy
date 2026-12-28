/* Shared parts: data loading, learner state, status rules, text rendering, downloads. */
(function () {
"use strict";
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const VER = (($('meta[name="df-version"]') || {}).content) || "", D = window.DF = { $, $$, esc, VER, IDX: null, L: {}, T: {}, P: {}, views: {}, cafeNames: CAFE_NAMES };
const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })(), ss = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
const none = { getItem() { throw new Error("no storage"); }, setItem() { throw new Error("no storage"); }, removeItem() {} };
const X = D.X = DFStore.open(ls || none, ss || none); Object.defineProperty(D, "S", { get: () => X.S });
D.save = () => { X.S.u = X.S.u || 0; X.save(); D.warn(); };
D.warn = () => { const a = $("#alert"); if (!X.ok) { a.hidden = false; a.innerHTML = '这个浏览器现在存不了进度。关掉前请先 <button type="button" id="expnow">下载进度文件</button>'; $("#expnow").onclick = D.exportFile; } else if (X.broken) { a.hidden = false; a.innerHTML = '这个档案的记录读不出来，原来的内容已经另外留着。<a href="#profiles">去看怎么处理</a>'; } else a.hidden = true; };
X.onSave = () => D.warn();

D.toast = msg => { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(D.toast.h); D.toast.h = setTimeout(() => { t.hidden = true; }, 3600); };
// second press confirms; the button itself says so
D.twice = (btn, ask) => { if (btn.dataset.armed) { btn.textContent = btn.dataset.was; delete btn.dataset.armed; return true; } btn.dataset.armed = 1; btn.dataset.was = btn.textContent; btn.textContent = ask; setTimeout(() => { if (btn.dataset.armed) { btn.textContent = btn.dataset.was; delete btn.dataset.armed; } }, 6000); return false; };
D.fold = (sum, body, open) => `<details${open ? " open" : ""}><summary>${sum}</summary><div class="fb">${body}</div></details>`;

const cache = {}, get = (p, how, ver) => { const k = how + p; if (!cache[k]) { cache[k] = fetch(p + (ver ? "?v=" + VER : "")).then(r => { if (!r.ok) throw new Error("没有载入 " + p.split("/").pop() + "（" + r.status + "）"); return r[how](); }, () => { throw new Error("网络断了，请再试一次"); }); cache[k].catch(() => delete cache[k]); } return cache[k]; };
D.json = p => get(p, "json", 1); D.text = p => get(p, "text", 1); D.bytes = p => get(p, "arrayBuffer"); // answers are stored scrambled so nobody reads them by accident or finds them with a search; this is not a lock
D.hidden = async p => { const b = new Uint8Array(await D.bytes(p + ".bin?v=" + VER)).slice(), k = p.split("/").pop(); for (let i = 0; i < b.length; i++) b[i] ^= (i * 31 + k.charCodeAt(i % k.length) + 91) & 255; return JSON.parse(new TextDecoder().decode(b)); }; D.answers = async lid => D.hidden("ans/" + lid);
const zips = {}; D.zip = p => { if (!zips[p]) { zips[p] = D.bytes(p).then(b => JSZip.loadAsync(b)); zips[p].catch(() => delete zips[p]); } return zips[p]; };
D.saveBlob = (name, data, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || "text/plain" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); };
D.day = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); };
D.exportFile = () => D.saveBlob("dataforge-progress-" + D.day() + ".json", X.exportText(), "application/json");
D.copy = txt => { const old = () => { const t = document.createElement("textarea"); t.value = txt; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { /* told below */ } t.remove(); D.toast(ok ? "复制好了" : "没有复制到，请手动选取文字"); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => D.toast("复制好了"), old); else old(); };

// ---- names: English first, plain Chinese in brackets ----
const lang = () => X.S.prefs.words === "en";
D.name = (en, zh, plainText) => plainText ? en + (lang() || !zh ? "" : `（${zh}）`) : esc(en) + (lang() || !zh ? "" : `<i class="zh">（${esc(zh)}）</i>`);
D.lname = (l, p) => D.name(l.en, l.zh, p); D.short = k => k.replace(/^DF-/, "").replace("@", " · ");
D.group = tr => DFTopics.GROUPS.find(g => g[0] === tr) || [tr, tr, ""];

// ---- status ----
D.STATUS = { none: ["还没做", ""], fail: ["再看看", "again"], values: ["数字对了，写一句做法", "half"], text: ["交了，待人工核对", "half"], followed: ["跟着做完", "half"], full: ["做对了", "ok"], indep: ["自己做对了", "ok"] };
const PASSED = new Set(["values", "text", "followed", "full", "indep"]); D.passed = t => PASSED.has(D.status(t));
D.peek = k => X.S.tasks[k] || { att: [] }; D.rec = k => { const t = X.S.tasks[k] = X.S.tasks[k] || { att: [] }; t.att = t.att || []; t.u = Date.now(); return t; };
D.status = t => {
  const s = D.peek(t.k), att = s.att || []; if (!att.length) return "none"; if (att[att.length - 1].auto === "fail") return "fail";
  if (t.man && !s.selfOk) return "text"; if (t.ev && !(s.evidence || "").trim()) return "values";
  const before = x => x && (!s.passAt || x < s.passAt), strict = t.re || t.stage != null;
  if ((s.hint || 0) >= 3 || before(s.revealedAt) || strict && (s.hint || 0) > 0 && before(s.hintAt)) return "followed";
  return strict ? "indep" : "full";
};
// a warm-up lesson carries the small practice of its blind test
D.labKey = id => { const l = D.L[id]; return l && l.prep || id; };
D.labOf = id => { const x = X.S.labs[D.labKey(id)], lab = D.lab(id); return { lab, s: x || {}, n: lab ? lab.stages.length : 0, ok: x && x.ok ? Object.keys(x.ok).length : 0 }; };
D.lab = id => { const l = D.L[id]; if (!l) return null; if (D.extraLab && D.extraLab[id]) return D.extraLab[id]; return l.warm ? null : DFLabs.data[D.labKey(id)] || null; };
// one question with two sets of data counts once
D.byId = l => { const m = new Map(); l.n.forEach(k => { const t = D.T[k]; if (!m.has(t.id)) m.set(t.id, []); m.get(t.id).push(t); }); return [...m.values()]; };
D.lessonState = l => { const b = D.labOf(l.id), ts = D.byId(l), p = ts.filter(g => g.some(D.passed)).length, tried = l.n.some(k => D.status(D.T[k]) !== "none") || !!(window.DFSteps && DFSteps.count(l.id)); const labDone = !!b.s.done; const all = ts.length && p === ts.length; return { p, n: ts.length, labDone, all, mark: (labDone || !b.lab) && (all || !ts.length) && (labDone || all) ? "done" : labDone ? "half" : tried || b.ok || p ? "on" : "" }; };
D.MARK = { done: "全部做完", half: "小练习做完了", on: "做到一半", "": "还没开始" };

// ---- course text ----
const slug = t => "h-" + t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-");
D.md = (md, el, seen) => {
  el.innerHTML = DOMPurify.sanitize(marked.parse(md || "", { gfm: true }), { FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe"], FORBID_ATTR: ["style", "id", "name"] });
  $$("table", el).forEach(t => { const w = document.createElement("div"); w.className = "scroll"; w.tabIndex = 0; w.setAttribute("role", "region"); w.setAttribute("aria-label", "表格，可以左右滑动"); t.replaceWith(w); w.appendChild(t); });
  if (seen !== false) DFTerms.annotate(el, seen || new Set());
  $$("pre", el).forEach(p => { const txt = p.innerText.replace(/\n$/, ""), b = document.createElement("button"); b.className = "copy"; b.type = "button"; b.textContent = "复制"; b.onclick = () => D.copy(txt); const w = document.createElement("div"); w.className = "prew"; p.replaceWith(w); w.append(p, b); p.tabIndex = 0; });
  $$("a[href]", el).forEach(a => { const h = a.getAttribute("href"); if (/^https?:/i.test(h)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } else if (!/^#(DF-|PRJ-|cafe-)/.test(h)) { const s = document.createElement("span"); s.append(...a.childNodes); a.replaceWith(s); } });
  $$("p,li,td", el).forEach(n => { if (n.closest("pre")) return; [...n.childNodes].forEach(c => { if (c.nodeType !== 3 || !/DF-[A-Z]+-L\d+/.test(c.data)) return; const f = document.createElement("span"); f.innerHTML = esc(c.data).replace(/DF-[A-Z]+-L\d+[a-z]?(?![\w-])/g, m => D.L[m] ? `<a href="#${m}">${D.name(D.L[m].en, D.L[m].zh)}</a>` : m); c.replaceWith(...f.childNodes); }); });
  return el;
};
D.fmt = (s, seen) => DFTerms.fmt(s, seen); D.slug = slug;
D.csvRows = txt => { const r = DFChecker.parseCsv(String(txt).replace(/^\ufeff/, "")); return [r[0] || [], r.slice(1)]; };
D.csvCell = v => { v = v == null ? "" : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
D.head = c => { const z = lang() ? "" : DFTopics.colZh(c); return `<code>${esc(c)}</code>${z ? `<small class="zh">${esc(z)}</small>` : ""}`; };
D.table = (cols, rows, max) => { max = max || 200; return `<table class="data"><thead><tr>${cols.map(c => `<th scope="col">${D.head(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(0, max).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>${rows.length > max ? `<p class="small">先看前 ${max} 行，一共有 ${rows.length} 行。</p>` : ""}`; };

// ---- files a learner can open or download ----
D.zipBlock = (z, only) => `<div class="zipb" data-zip="${esc(z)}" data-only="${esc((only || []).filter(Boolean).join("|"))}"><div class="file"><b>${esc(z.split("/").pop())}</b><span class="row"><button type="button" data-act="open">看里面的文件</button><button type="button" data-act="zip">下载 ZIP</button></span></div><div class="zl"></div></div>`;
D.fileBlock = f => `<div class="zipb" data-url="${esc(f.url)}"><div class="file"><b>${esc(f.name)}</b><span class="row">${/\.(csv|txt|md|sql|py|bas|json)$/i.test(f.name) ? '<button type="button" data-act="peek">看一看</button>' : ""}<button type="button" data-act="one">下载</button></span></div><div class="zl"></div></div>`;
const show = (name, txt, box) => { if (/\.csv$/i.test(name)) { const cut = txt.length > 400000; const [h, r] = D.csvRows(cut ? txt.slice(0, 400000).replace(/[^\n]*$/, "") : txt); box.innerHTML = `<div class="preview" tabindex="0">${D.table(h, r)}</div>${cut ? '<p class="small">文件比较大，只看开头。</p>' : ""}`; } else if (/\.md$/i.test(name)) { box.innerHTML = '<div class="preview md"></div>'; D.md(txt, box.firstElementChild); } else box.innerHTML = `<div class="preview" tabindex="0"><pre>${esc(txt.slice(0, 60000))}</pre></div>`; };
D.bindFiles = root => $$(".zipb", root).forEach(b => {
  if (b.dataset.bound) return; b.dataset.bound = 1; const z = b.dataset.zip, url = b.dataset.url, zl = $(".zl", b), fail = e => { zl.innerHTML = `<p class="bad">没有打开：${esc(e.message)}。请再按一次，或先下载。</p>`; };
  $$("[data-act]", b).forEach(btn => btn.onclick = async () => { const act = btn.dataset.act; try {
    if (act === "zip") return D.saveBlob(z.split("/").pop(), await D.bytes(z), "application/zip"); if (act === "one") return D.saveBlob(url.split("/").pop(), await D.bytes(url), "application/octet-stream");
    if (zl.innerHTML) { zl.innerHTML = ""; return; } zl.innerHTML = '<p class="small">正在打开…</p>'; if (act === "peek") return show(url, new TextDecoder().decode(await D.bytes(url)), zl);
    const zip = await D.zip(z), only = b.dataset.only ? b.dataset.only.split("|") : null, names = Object.keys(zip.files).filter(n => !zip.files[n].dir).sort(), base = n => n.split("/").slice(1).join("/"); let main = names, rest = []; if (only) { main = names.filter(n => only.includes(n) || only.includes(base(n))); if (main.length) rest = names.filter(n => !main.includes(n)); else main = names; }
    const row = n => `<div class="file"><span>${esc(base(n) || n)}</span><span class="row">${/\.(csv|txt|md|py|sql|bas|json|m|pq|log)$/i.test(n) ? `<button type="button" data-pv="${esc(n)}">看一看</button>` : ""}<button type="button" data-dl="${esc(n)}">下载</button></span></div><div class="pv" data-for="${esc(n)}"></div>`;
    zl.innerHTML = main.map(row).join("") + (rest.length ? D.fold(`同一包里的其他文件（${rest.length}）`, rest.map(row).join("")) : "");
    $$("[data-dl]", zl).forEach(x => x.onclick = async () => D.saveBlob(x.dataset.dl.split("/").pop(), await zip.files[x.dataset.dl].async("blob")));
    $$("[data-pv]", zl).forEach(x => x.onclick = async () => { const box = $$(".pv", zl).find(p => p.dataset.for === x.dataset.pv); if (box.innerHTML) { box.innerHTML = ""; return; } show(x.dataset.pv, await zip.files[x.dataset.pv].async("string"), box); });
  } catch (e) { fail(e); } });
});

// ---- V3 files: single files and whole folders, zipped here in the browser ----
const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1000)) + " KB"; D.flat = list => (list || []).flatMap(f => f.dir ? f.files.map(x => ({ u: x.u, n: f.dir + "/" + x.n, b: x.b })) : [f]);
D.makeZip = async list => { const z = new JSZip(), seen = {}; await Promise.all(D.flat(list).map(f => { const k = f.n.toLowerCase(); seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? { u: f.u, n: f.u.split("/").slice(-2, -1)[0] + "/" + f.n } : f; }).map(async f => z.file(f.n, await D.bytes(encodeURI(f.u))))); return z.generateAsync({ type: "arraybuffer", compression: "DEFLATE" }); };
const frow = f => `<div class="file"><span>${esc(f.n)} <small>${kb(f.b)}</small></span><span class="row">${/\.(csv|txt|md|sql|py|bas|pq|m|json|log)$/i.test(f.n) ? `<button type="button" data-fp="${esc(f.u)}">看一看</button>` : ""}<button type="button" data-fd="${esc(f.u)}" data-n="${esc(f.n.split("/").pop())}">下载</button></span></div><div class="pv"></div>`;
D.files = (list, name) => { if (!list || !list.length) return ""; const n = D.flat(list).length, key = D.fileSets.push([list, name || "dataforge-files"]) - 1; return `<div class="fset">${list.map(f => f.dir ? `<div class="fdir"><p><b>📁 ${esc(f.dir)}</b> <small>${f.files.length} 个文件，要放在同一个文件夹里</small></p><button type="button" class="soft" data-fz="${key},${esc(f.dir)}">下载整个文件夹（ZIP）</button>${D.fold("看里面有什么", f.files.map(frow).join(""), f.files.length < 4)}</div>` : frow(f)).join("")}${n > 1 ? `<button type="button" class="soft" data-fz="${key}">${n} 个文件一起下载（ZIP）</button>` : ""}</div>`; };
D.fileSets = []; D.bindSet = root => $$(".fset", root).forEach(b => { if (b.dataset.on) return; b.dataset.on = 1; b.addEventListener("click", async e => { const x = e.target.closest("button"); if (!x) return; try { if (x.dataset.fd) { const w = x.textContent; x.textContent = "正在下载…"; const put = () => { x.textContent = w; }; return D.saveBlob(x.dataset.n, await D.bytes(encodeURI(x.dataset.fd)).finally(put), "application/octet-stream"); } if (x.dataset.fz) { const [k, dir] = x.dataset.fz.split(","), [list, name] = D.fileSets[+k]; x.disabled = true; const z = await D.makeZip(dir ? list.filter(f => f.dir === dir) : list).finally(() => { x.disabled = false; }); return D.saveBlob((dir || name) + ".zip", z, "application/zip"); } if (x.dataset.fp) { const p = x.closest(".file").nextElementSibling; if (p.innerHTML) { p.innerHTML = ""; return; } p.innerHTML = '<p class="small">正在打开…</p>'; show(x.dataset.fp, new TextDecoder().decode(await D.bytes(encodeURI(x.dataset.fp))), p); } } catch (err) { D.toast("没有打开：" + err.message); } }); });

// ---- search: English, short forms, Chinese and everyday words ----
const norm = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim(), tight = s => norm(s).replace(/[\s_-]+/g, "");
D.expand = q => { const n = tight(q), out = new Set([n]); if (n.length < 1) return []; DFTermData.forEach(t => { const all = [t.en, ...t.zh].map(tight); if (all.some(a => a === n || n.length > 1 && a.startsWith(n))) all.forEach(a => a.length > 1 && out.add(a)); }); return [...out]; };
const hay = {}; D.hay = l => hay[l.id] = hay[l.id] || { name: tight(l.en + "|" + l.zh), rest: tight([l.id, l.q, l.t, l.te, l.s].join("|")) };
D.findLessons = q => { const qs = D.expand(q); if (!qs.length) return []; const words = norm(q).split(" ").map(tight).filter(Boolean); return D.IDX.lessons.filter(l => !l.prep).map(l => { const h = D.hay(l); let s = 0; qs.forEach((x, i) => { const w = i ? 0.6 : 1; if (h.name.startsWith(x)) s = Math.max(s, 5 * w); else if (h.name.includes(x)) s = Math.max(s, 4 * w); else if (h.rest.includes(x)) s = Math.max(s, 2 * w); }); if (!s && words.length > 1 && words.every(x => h.name.includes(x) || h.rest.includes(x))) s = 1; return [s, l]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
D.findGoals = q => { const qs = D.expand(q), words = norm(q).split(" ").map(tight).filter(Boolean); return DFTopics.GOALS.filter(g => { const h = tight([g.q, g.tool, g.k].join("|")); return qs.some(x => h.includes(x)) || words.length > 1 && words.some(x => x.length > 1 && h.includes(x)); }); };
D.findTerms = (G, q) => { const n = tight(q), qs = D.expand(q); if (!n) return []; return G.map(g => { g._n = g._n || [g.en, g.zh, ...(g.a || [])].map(tight); g._d = g._d || tight([g.p, g.d, g.de, g.eg].join("|")); let s = 0; g._n.forEach((a, i) => { const c = i < 2 ? .5 : 0; if (a === n) s = Math.max(s, 10 + c); else if (a.startsWith(n)) s = Math.max(s, 7 + c); else if (a.includes(n)) s = Math.max(s, 5 + c); else if (qs.includes(a)) s = Math.max(s, 6); }); if (!s && n.length > 1 && g._d.includes(n)) s = 1; return [s, g]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].en.length - b[1].en.length).map(x => x[1]); };

D.applyPrefs = () => { const p = X.S.prefs, h = document.documentElement; h.dataset.size = p.size || "m"; h.dataset.contrast = p.contrast || "n"; h.dataset.motion = p.motion || "auto"; DFTerms.lang = lang() ? "en" : "both"; const m = X.me(); $("#menav").textContent = m && m.name !== "我" ? m.icon + " " + m.name : "我的"; };
})();
