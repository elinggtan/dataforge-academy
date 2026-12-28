/* English（白话华语）everywhere: {Term} markup for our own text, a careful annotator for course text, and a pop-up card. */
(function () {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = window.DFTermData, BY = new Map(T.map(t => [t.en, t]));
  const label = t => t.en.replace(/ \(code\)$/, "");
  const Terms = window.DFTerms = { all: T, by: BY, esc, scope: () => new Set(), lang: "both" };
  const plain = t => Terms.lang === "en" ? "" : `<i>（${esc(t.plain)}）</i>`;
  // chip = clickable word; bare = same words inside links and buttons
  const chip = (t, seen, shown) => { const first = !seen.has(t.en); seen.add(t.en); return `<button type="button" class="tm" data-term="${esc(t.en)}" aria-label="${esc(label(t))}，${esc(t.plain)}，点开看例子">${esc(shown || label(t))}${first ? plain(t) : ""}</button>`; };
  const bare = (t, seen, shown) => { const first = !seen.has(t.en); seen.add(t.en); return `<span class="tmb">${esc(shown || label(t))}${first ? plain(t) : ""}</span>`; };
  function inline(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>"); }
  const markup = fn => (s, seen) => { seen = seen || new Set(); return String(s == null ? "" : s).split(/(`[^`]+`|\{[^{}`]+\})/).map(p => { const m = /^\{([^{}|]+)(?:\|([^{}]+))?\}$/.exec(p); if (!m) return inline(p); const t = BY.get(m[1]); return t ? fn(t, seen, m[2]) : inline(m[2] || m[1]); }).join(""); };
  Terms.fmt = markup(chip); Terms.txt = markup(bare);
  Terms.str = s => String(s).replace(/\{([^{}|]+)(?:\|([^{}]+))?\}/g, (m, a, b) => { const t = BY.get(a); return t ? `${b || label(t)}（${t.plain}）` : b || a; });

  // ---- annotator for the course text. SWAP words become English every time, ONCE words only the first time ----
  const SWAP = "粒度,主键,外键,复合键,联合键,数据透视表,透视表,工作簿,工作表,单元格,编辑栏,名称框,相对引用,绝对引用,混合引用,填充柄,硬编码,前导零,控制总额,控制总数,动态数组,切片器,仪表板,逆透视,中位数,标准差,离群值,四分位距,置信区间,子查询,窗口函数,行数膨胀,星型模型,事实表,维度表,日期表,度量值,计算列,行上下文,筛选上下文,幂等,触发器,总账,预提,冲回,字段,空值,数据验证,冻结窗格,选择性粘贴,总薪资,基本工资,加班费,加班工时,工时表,同比,盲测,复测,数据集,表头,宏,命名区域,应用的步骤,有效载荷,众数".split(",");
  const ONCE = "变量,字符串,循环,函数,公式,追加查询,合并查询,对账,仪表盘,累计,幻觉,接口,缺失值,抽样,相关性,数据类型,总计行,触达,转化率,积压,参数".split(",");
  const zhMap = new Map(); T.forEach(t => t.zh.forEach(z => { if (!zhMap.has(z)) zhMap.set(z, t); })); zhMap.set("函数", BY.get("Function")); zhMap.set("公式", BY.get("Formula")); zhMap.set("参数", BY.get("Argument")); zhMap.set("总计行", BY.get("Grand Total"));
  const words = SWAP.concat(ONCE).filter(w => zhMap.has(w)).sort((a, b) => b.length - a.length), once = new Set(ONCE);
  const SKIPEN = new Set("Row,Column,Table,Text,Number,Run,Count,Sum,Key,Rows,Columns,Values,File,Folder,List,Mode,Log,Object Model,Function,Function (code),Range,Record,Field,Sample,Trial,Scope,Query,Sort,Filter,IF,SUM,COUNT,INDEX,Refresh,Reach,Budget,Invoice,Refund,Approval,Retry,Python,Undo,Downloads,Header,Null,Bias,Percentage,Duplicate,Queue,Loop,Dictionary,String,Formula,Chart,Cell".split(","));
  const ens = T.filter(t => !SKIPEN.has(t.en)).map(t => t.en).sort((a, b) => b.length - a.length), rx = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
  const zhAlt = words.map(rx).join("|"), enAlt = ens.map(rx).join("|");
  const mkRe = en => new RegExp(`(${zhAlt})(\\s*[（(]\\s*([A-Za-z][A-Za-z /&-]{1,30}?)\\s*[)）])?|(?<![A-Za-z0-9_.\\-/='"\\[])(${en})(?![A-Za-z0-9_\\-'"\\]!]|\\((?![\\u4e00-\\u9fff])|\\.\\w)(\\s*[（(]([^（）()]{1,24})[)）])?`, "g"); let RE = mkRe(enAlt), LEX = new Map(), CARD = new Map();
  // lesson words join the list while that lesson is open; the shared short wording wins
  Terms.use = list => { LEX = new Map(); CARD = new Map(); (list || []).forEach(t => { CARD.set(t.en, { en: t.en, plain: t.s || t.p, full: t.p, zh: [t.zh, ...(t.a || [])].filter(Boolean), eg: t.eg, mix: t.mix }); const o = BY.get(t.en); if (o) { if (!o.full) o.full = t.p; return; } if (t.en.length < 3 || !/^[A-Z]/.test(t.en)) return; LEX.set(t.en, { en: t.en, plain: t.s || t.p, full: t.p, zh: [t.zh, ...(t.a || [])].filter(Boolean), eg: t.eg, mix: t.mix }); }); const add = [...LEX.keys()]; RE = mkRe(add.length ? add.concat(ens).sort((a, b) => b.length - a.length).map(rx).join("|") : enAlt); };
  const get = en => BY.get(en) || LEX.get(en);
  Terms.annotate = function (root, seen) {
    seen = seen || new Set(); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      const p = n.parentElement; if (!p || p.closest("code,pre,a,button,textarea,script,th,.tm,.raw")) continue; const td = p.closest("td"); if (td && ((td.textContent.match(/[\u4e00-\u9fff]/g) || []).length < 9)) continue;
      const s = n.data; let i = 0, out = null; RE.lastIndex = 0;
      for (const m of s.matchAll(RE)) {
        let t, html; const head = !!p.closest("h1,h2,h3,h4,summary"), mk = head ? bare : chip;
        if (m[1]) { t = zhMap.get(m[1]); const fresh = !seen.has(t.en); if (/[A-Za-z]\s*[（(]?$/.test(s.slice(0, m.index)) && !/[，。；：、]\s*$/.test(s.slice(0, m.index)) && /[（(]$/.test(s.slice(0, m.index).trimEnd())) continue; if (once.has(m[1]) && !fresh) continue; if (m[1] === "宏" && /[宏观大]/.test(s[m.index + 1] || "")) continue; html = mk(t, seen); }
        else { t = get(m[4]); const inner = m[6]; if (inner) { const same = t.zh.some(z => inner.includes(z)); if (!same) { seen.add(t.en); continue; } } else if (seen.has(t.en)) continue; html = mk(t, seen); }
        out = out || document.createElement("span"); const pre = s.slice(i, m.index); out.insertAdjacentText("beforeend", pre + (/[\u4e00-\u9fff]$/.test(pre) ? " " : "")); out.insertAdjacentHTML("beforeend", html); i = m.index + m[0].length;
      }
      if (out) { out.insertAdjacentText("beforeend", s.slice(i)); n.replaceWith(...out.childNodes); }
    }
    return seen;
  };

  // ---- pop-up card ----
  let from = null;
  function card() { let c = document.getElementById("termcard"); if (!c) { c = document.createElement("div"); c.id = "termcard"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "false"); c.hidden = true; document.body.appendChild(c); } return c; }
  Terms.close = back => { const c = card(); if (c.hidden) return; c.hidden = true; if (back && from && from.isConnected) from.focus({ preventScroll: true }); };
  Terms.open = (en, el) => {
    const t = get(en) || CARD.get(en); if (!t) return; from = el || null; const c = card(); c.setAttribute("aria-label", label(t));
    c.innerHTML = `<button type="button" class="x" aria-label="关闭">×</button><b class="big">${esc(label(t))}</b><p class="pl">${esc(t.plain)}</p>${t.full && t.full !== t.plain ? `<p>${esc(t.full)}</p>` : ""}${t.eg ? `<p><small>例子</small>${inline(t.eg)}</p>` : ""}${t.mix ? `<p><small>容易搞混</small>${inline(t.mix)}</p>` : ""}${t.zh.length ? `<p class="mute"><small>别的叫法</small>${esc(t.zh.slice(0, 4).join("、"))}</p>` : ""}<div class="row"><button type="button" class="back">回到刚才</button><a href="#glossary?q=${encodeURIComponent(label(t))}">去词典看</a></div>`;
    c.hidden = false; const r = el ? el.getBoundingClientRect() : { left: 20, bottom: 80, top: 60 }, W = Math.min(330, innerWidth - 24); c.style.width = W + "px"; c.style.left = Math.max(12, Math.min(r.left, innerWidth - W - 12)) + "px"; const h = c.offsetHeight; c.style.top = (r.bottom + 8 + h < innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + "px";
    c.querySelector(".x").onclick = c.querySelector(".back").onclick = () => Terms.close(true); c.querySelector("a").onclick = () => Terms.close(); c.querySelector(".back").focus({ preventScroll: true });
  };
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".tm"); if (b) { e.preventDefault(); e.stopPropagation(); Terms.open(b.dataset.term, b); return; } if (!e.target.closest("#termcard")) Terms.close(); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") Terms.close(true); });
  window.addEventListener("scroll", () => Terms.close(), { passive: true }); window.addEventListener("hashchange", () => Terms.close());
})();
