/* Addresses (#...) and start-up. Old V2 links keep working. */
(function () {
"use strict";
const D = window.DF, { $, $$, esc } = D, V = D.views, pos = {}; let fresh = true, cur = "";
const nav = n => $$(".nav a").forEach(a => { if (a.dataset.nav === n) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
const PAGE = { home: "home", map: "map", find: "find", glossary: "glossary", review: "review", me: "me", progress: "me", profiles: "me", settings: "me", about: "me", fav: "me", projects: "me" }, TITLE = { home: "首页", map: "全部课程", find: "找方法", glossary: "词典", review: "复习", me: "我的", progress: "进度", profiles: "档案和备份", settings: "显示", about: "这个网站", fav: "收藏", projects: "项目" };
let CI = null; const fix = h => { if (/^route-/.test(h) || D.L[h] || D.T[h] || D.P[h] || PAGE[h] || /^cafe-[1-8]$/.test(h)) return h; if (!CI) { CI = {}; [D.L, D.T, D.P, PAGE].forEach(o => Object.keys(o).forEach(k => { CI[k.toLowerCase()] = k; })); for (let i = 1; i < 9; i++) CI["cafe-" + i] = "cafe-" + i; } return CI[h.toLowerCase().replace(/\/+$/, "")] || h; };
D.route = () => {
  if (!D.IDX) return; let raw = location.hash.slice(1); try { raw = decodeURIComponent(raw); } catch (e) { /* use as typed */ } if (raw === "app") return; const cut = raw.indexOf("?"), h = fix((cut < 0 ? raw : raw.slice(0, cut)) || "home"), qs = cut < 0 ? "" : location.hash.slice(location.hash.indexOf("?") >= 0 ? location.hash.indexOf("?") + 1 : 1 + cut + 1), q = new URLSearchParams(qs);
  cur = location.hash; let title = "";
  if (/^cafe-[1-8]$/.test(h)) { nav(""); title = D.cafeNames[+h.slice(5) - 1]; D.visit(h); window.cafe(+h.slice(5)); } else if (D.L[h]) { nav("map"); title = D.lname(D.L[h], true); V.lesson(h, null, q); } else if (D.T[h]) { nav("map"); title = D.lname(D.L[D.T[h].l], true); V.lesson(D.T[h].l, h, q); } else if (D.P[h]) { nav("me"); title = D.P[h].titleEn; V.project(h); }
  else if (/^route-/.test(h) && Object.keys(D.R).some(k => D.R[k].slug === h)) { nav("map"); const k = Object.keys(D.R).find(x => D.R[x].slug === h); title = D.R[k].en; V.route(k); } else if (PAGE[h]) { nav(PAGE[h]); title = TITLE[h]; V[h](q); } else { nav(""); title = "找不到这一页"; $("#app").innerHTML = `<h1>找不到这一页</h1><p>这个地址打错了，或那一课换了位置。</p><p class="row"><a class="go" href="#home">回首页</a><a class="soft" href="#map">看全部课程</a></p>`; }
  document.title = (h === "home" ? "" : title + " · ") + "DataForge Academy"; if (!D.T[h]) window.scrollTo(0, fresh ? 0 : pos[cur] || 0); fresh = false;
};
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; if (a.id === "skip") { e.preventDefault(); $("#app").focus(); return; } pos[cur] = window.scrollY; fresh = true; if (a.getAttribute("href") === location.hash) { e.preventDefault(); D.route(); } });
window.addEventListener("hashchange", D.route); window.addEventListener("scroll", () => { if (location.hash === cur) pos[cur] = window.scrollY; }, { passive: true });
window.addEventListener("storage", e => { if (e.key) D.X.external(e.key); }); D.X.onOther = () => { D.applyPrefs(); D.toast("另一个窗口也在用，进度已经合在一起"); if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) { fresh = false; D.route(); } };
["pagehide", "beforeunload"].forEach(n => window.addEventListener(n, () => D.X.flush())); document.addEventListener("visibilitychange", () => { if (document.hidden) D.X.flush(); });
async function boot() {
  D.applyPrefs(); D.warn();
  try { D.IDX = await D.json("data/index.json"); } catch (e) { $("#app").innerHTML = `<h1>课程没有打开</h1><p>${esc(e.message)}</p><button type="button" class="go" id="rb">再试一次</button>`; $("#rb").onclick = boot; return; }
  D.IDX.lessons.forEach(l => { D.L[l.id] = l; }); D.IDX.tasks.forEach(t => { D.T[t.k] = t; }); D.IDX.projects.forEach(p => { D.P[p.id] = p; }); D.route();
}
boot();
})();
