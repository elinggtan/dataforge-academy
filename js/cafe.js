/* The eight café stages. Each stage keeps its own place, so a refresh or another day carries on from the same cup. */
window.DF=window.DF||{};
const CAFE_NAMES=['Order ID（单号）','Cell（格子）','Filter（筛选）','SUMIF（按条件加总）','XLOOKUP（查价格）','PivotTable（分组统计）','Macro（自动重复操作）','Work（工作练习）'];
window.catCafe=`<svg viewBox="0 0 310 190" aria-hidden="true" class="mascot"><g stroke="#52384b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="151" cy="169" rx="133" ry="11" stroke="none" fill="#dfbbac" opacity=".45"/><path fill="#ffdc89" d="M44 42q2 13 14 15-12 3-14 16-3-13-14-16 11-2 14-15M262 25q2 10 12 12-10 2-12 12-2-10-12-12 10-2 12-12"/><path fill="#fff9ee" d="M76 110Q60 85 82 60L88 23Q91 14 120 36Q150 27 177 36Q206 10 210 23L218 59Q244 94 220 115Z"/><path d="M94 46l3-15 14 10M188 41l13-11 2 17" stroke="none" fill="#ffb1a2"/><path d="M139 33l2 12m12-12v10m12-8-2 8" stroke="#eab37c" stroke-width="6"/><path d="M115 71v6m69-6v6" stroke-width="7"/><path d="M140 81q4 9 10 1 6 8 10-1M150 82v-5m-3 0h6" fill="none"/><path d="M99 85h9m83 0h9" stroke="#ffb1a2" stroke-width="8"/><path fill="#91cebb" d="M218 119q60-26 42 14-7 14-49 18l3-12q37-3 33-13l-29 7Z"/><path fill="#bce5d3" d="M63 106h171q-4 54-41 59h-83q-40-5-47-59Z"/><path d="M97 112q-11-19 5-20 15-1 14 17-1 13-19 3M179 109q-1-17 14-17 16 1 5 20-19 10-19-3" fill="#fff9ee"/><path fill="#ff9f99" d="M150 150q-28-16-13-23 7-4 13 4 9-11 16-1 5 8-16 20Z"/><path fill="#ffda8e" d="M20 161q-3-20 20-24 9-20 25-5 17-3 24 26-2 9-12 4-26-13-46 1-10 4-11-2Z"/><path d="M40 137l6 17m19-22-3 21" fill="none"/></g></svg>`;
function cafe(n){
const target=document.querySelector('#app'),names=DF.cafeNames,D=DF
const data=[['A01','Latte',8],['A01','Matcha',10],['A02','Matcha',10]]
const old=D.S.cafe[n]||{},top=[0,2,2,2,2,2,2,7,0][n]
let count=Math.min(old.count||0,top),active=Array.isArray(old.active)?old.active.slice():[],mode=old.mode||0,job=old.job||0,auto=false,serial=0,opened=1
if(n===7&&count===4&&mode<3)mode=0
const keep=done=>{const v=D.S.cafe[n]||{};D.S.cafe[n]={count,active:active.slice(),mode,job,done:done?(v.done||Date.now()):v.done,u:Date.now()};D.S.last='cafe-'+n;D.save()}
const drawCup=(tea)=>`<svg viewBox="0 0 100 105" aria-hidden="true"><g stroke="#473c42" stroke-width="3" stroke-linejoin="round"><ellipse cx="50" cy="94" rx="32" ry="5" fill="#eadcd3" stroke="none"/><path d="M54 21L67 4h17v6H70L59 27" fill="#ec9f9f"/><path d="M19 28H81L73 87Q72 94 50 94T27 87Z" fill="${tea?'#a3cc89':'#dfa276'}"/><path d="M21 37Q35 44 50 37T79 37L80 27H20Z" fill="#fffefa"/><rect x="14" y="20" width="72" height="10" rx="5" fill="#fffdf9"/><path d="M36 53v4m27-4v4m-18 5q5 7 10 0" stroke-linecap="round" fill="none"/><path d="M30 64h5m29 0h5" stroke="#ffcebf" stroke-width="5" stroke-linecap="round"/><path d="M41 79h18" stroke-width="4" stroke="#fff6e2" stroke-linecap="round"/></g></svg>`
function cups(chosen=[],next=-1,show=true){return '<div class="beanCups">'+data.map(([id,d,p],i)=>`<button data-x="${i}" class="${chosen.includes(i)?'paid':next===i?'next':''}" ${next!==-1&&i!==next?'disabled':''}><small>${chosen.includes(i)?'✓ '+(n===7?'已收':'选好了'):i===next?'点这杯':'第 '+(i+1)+' 杯'}</small>${drawCup(i>0)}<b>${d}</b><span>${show?'RM'+p:''}</span><small>${id}</small></button>`).join('')+'</div>'}
function table(show=[]){return '<div class="sheet"><div></div><div>A</div><div>B</div><div>C</div>'+[['Order ID（单号）','Drink（饮料）','Amount（金额）'],...data].map((r,i)=>'<div class="num">'+(i+1)+'</div>'+r.map((v,j)=>{let cell='ABC'[j]+(i+1);return '<button data-cell="'+cell+'" aria-label="'+cell+' '+v+'" class="'+(show.includes(cell)?'light':'')+'" '+(n===2&&count===1?'':'disabled')+'>'+v+'</button>'}).join('')).join('')+'</div>'}
const go=(s,id='go')=>'<button type="button" class="green" data-do="'+id+'">'+s+'</button>'
const term=(k,s)=>'<details class="hint"><summary>'+k+'</summary><div>'+s+'</div></details>'
const cash=(i)=>{let total=data.slice(0,i).reduce((v,r)=>v+r[2],0)
return `<div class="drawer"><div><small>收银盒里现在有</small><b>RM${total}</b></div><div class="notes">${data.slice(0,i).map(r=>'<span>+ RM'+r[2]+'</span>').join('')||'<small>还没收钱</small>'}</div></div>`}
const jobs=[['Customer Service（客服）','两位顾客一共发了三条消息。把同一张客服单的消息选出来。','取餐时间？','改成五点可以吗？','少了一杯','T01','T01','T02','T01 有两条消息，T02 有一条。一共 2 张 Ticket（客服单），3 条回复或提问。'],['Marketing（营销）','今天发了两条广告。点出 IG 带来的两张订单。','RM8','RM10','RM10','IG','IG','Facebook','IG 带来 2 张订单，销售额是 RM8 + RM10 = RM18。订单数和销售额回答的是两个问题。'],['Payroll（薪资）','两名店员有加班费。点出属于 Ana 的两笔。','周一 RM8','周二 RM10','周三 RM10','Ana','Ana','Mei','Ana 在不同日期有两笔 OT Pay（加班费）。合起来 RM18，不能只拿第一笔。']]
function reset(){count=0;active=[];mode=0;auto=false;serial++;draw()}
function say(t){target.querySelector('#whisper').textContent=t}
function draw(){
if(n===7)data[0][2]=count>=6?12:8
let title='',help='',view='',action='',after='',finish=false,feedback=''
if(n===7){
const i=count,prev=[0,0,8,18],amount=[0,8,10,10],sum=[0,8,18,28]
if(i<=3){
title=['先收第一杯的钱','再收第二杯的钱','现在，已经收了 RM18','三杯都收好了'][i]
help=['客人买了一杯拿铁。点下方的 Latte，把 RM8 放进收银盒。','同一张单还有一杯抹茶。点第一杯绿色的 Matcha，看看收银盒怎么变。','第一张单的两杯都收好了。还有另一张单，点最后一杯，再收 RM10。','刚才你做了三次同样的事。每收一杯，都把这杯的钱加到之前的钱里面。'][i]
view=cups(Array.from({length:i},(_,x)=>x),i)+cash(i)
feedback=i?'<div class="math"><div>之前有<b>RM'+prev[i]+'</b></div>＋<div>刚收到<b>RM'+amount[i]+'</b></div>＝<div>现在有<b>RM'+sum[i]+'</b></div></div>':''
if(i===0) action='<button type="button" data-do="retry22">直接试 RM12 这题 →</button>'
if(i===3) action=go('看看电脑怎么帮我收三杯 →')
}else if(i===4){
title='交给电脑，再做一次';help='现在从 RM0 重新算。电脑会按顺序帮你加三次。看着亮起来的饮料和收银盒就好。'
view=cups(Array.from({length:mode},(_,x)=>x),4)+cash(mode)
feedback=mode?'<p class="sumline">RM'+prev[mode]+' + RM'+amount[mode]+' = RM'+sum[mode]+'</p>':''
action=mode===3?go('对照 Excel 的行号 →'):auto?'<span>正在收第 '+(mode+1)+' 杯…</span>':go('让电脑算一次','auto')
}else if(i===5){
title='为什么第 3 行只算了两杯？';help='第一行写的是 Order ID（单号）、Drink（饮料）、Amount（金额）。它是 Header（表头），没有收钱。从第 2 行才开始算。'
view=table(['C2','C3'])+cash(2);feedback='第 2 行的 RM8 ＋ 第 3 行的 RM10 ＝ RM18。第 4 行还没算。'
action=go('换个价钱，自己试一次 →')
}else{
title='如果第一杯变成 RM12 呢？';help='第二杯还是 RM10。只算前两杯，收银盒该有多少钱？';
view=table(['C2','C3']);action='<div id="amountForm" role="group"><label>RM <input aria-label="前两杯合计" inputmode="decimal" autocomplete="off" placeholder="输入金额"></label>'+go('看看结果','check')+'</div>'
if(i===7){title='你算出来了，RM22！';help='同一套动作，换了价格也一样能用。把它存起来，下次按一次就能重复做，这就是 Macro（让 Excel 自动重复一串操作）的一种用法。';view=cash(2);action='';finish=true
after=term('VBA（写 Excel 自动操作的语言） · 看这一步的代码','<p>如果用 VBA（用来写 Excel 自动操作的编程语言）来记账，收第二杯时可以这样读。</p><code>total = total + amount</code><p>先看等号右边。total 是盒里已有的 RM12，amount 是刚收到的 RM10。加起来是 RM22。</p><p>再看左边。把 RM22 存回 total，替换先前的 RM12。这里的等号表示把新结果存进去。</p><p>刚才是网页模拟。以后在 VBA 编辑器里按 F8（逐步执行），可以让程序每次只走一步。</p>')}}
}
if(n===1){
title=['先把第一张单的饮料放在一起','一张收据，可以有两杯','两张收据，三杯饮料'][count]
help=['每杯下面都有单号。点两杯写着 A01 的饮料。','你选的两杯一起结账。还剩一杯 A02，点它印出第二张收据。','数饮料有三杯，数收据只有两张。看资料时先问自己要数的是哪一样。'][count]
view=cups(active,count===1?2:count===2?4:-1)
feedback=count?'<div class="bills"><div>A01　拿铁 ＋ 抹茶<b>RM18</b></div>'+(count===2?'<div>A02　抹茶<b>RM10</b></div>':'')+'</div>':''
if(count===2){finish=true;after=term('Order ID（单号）有什么用？','Order ID 就是订单号。它能告诉你哪些商品属于同一张订单。两行同号不一定是重复数据。')}
}
if(n===2){
title=['找到第一杯拿铁','它的价钱写在哪里？','你找到 C2 了'][count]
help=['亮起来的这一横行就是第一杯。点下方按钮，看看金额写在哪一列。','顺着 C 这一列往下看。点拿铁那一行的数字 8。','C 是金额这一列，2 是拿铁这一行。两者相遇的格子叫 C2。'][count]
view=table(count===0?['A2','B2','C2']:count===1?['C1','C2','C3','C4']:['C2'])
if(!count)action=go('把金额那一列亮起来')
if(count===2){finish=true;after=term('英文版 Excel 里会看到什么？','Row（横着的一行）和 Column（竖着的一栏）交会的地方叫 Cell（格子）。Amount（金额）是一个 Field（要填的项目）。8 是这格的 Value（格子里的内容）。')+term('Grain（每行代表什么）与 Key（用来认出某一笔的资料）','Grain 问的是一行在写什么。这里每行写一杯饮料。Key 是用来认出某一笔的资料。A01 能认出一张单，要分辨单里的两杯，还要加上明细号。')}
}
if(n===3){
title=count?'现在只看得到两杯抹茶':'把拿铁先藏起来';help=count?'两杯绿色的留下来了。点一下「Select All（全选）」，拿铁就会回来。':'你只想看 Matcha 的订单。点绿色饮料，看看表格有什么变化。'
view=count?'<div class="filterResult"><p>第 2 行 Latte 暂时藏起来了</p><b>第 3 行　Matcha　RM10</b><b>第 4 行　Matcha　RM10</b></div>':cups([])
if(count===1)action=go('Select All（全选）')
if(count===2){title='拿铁又回来了';help='Filter（筛选）会暂时藏起不需要看的资料。原来的三行都还在。';view=table();finish=true;after=term('英文 Excel 里怎样做？','点表格里的一格 → Data（数据）→ Filter（筛选）。点 Drink（饮料）旁的小箭头，取消 Select All（全选），只勾 Matcha，按 OK（确认）。再勾 Select All 就能恢复。')}
}
if(n===4){
title=['只算抹茶卖了多少钱','把第二杯抹茶也加进去','两杯抹茶卖了 RM20'][count]
help=count===2?'你先找饮料名，再把相同行的金额相加。这个动作在 Excel 里可以用 SUMIF。':'点一杯还没选过的 Matcha。拿铁的钱先不算。'
view=cups(active)+ '<div class="drawer"><span>已选 '+count+' 杯 Matcha</span><b>RM'+count*10+'</b></div>'
if(count===2){finish=true;after=term('SUMIF（只加符合条件的金额） · 点开逐段试','<p>点下面三个小按钮，看看每一步用到哪几格。</p>'+table()+['找饮料名','只选 Matcha','加金额'].map((v,i)=>'<button data-part="'+i+'">'+v+'</button>').join('')+'<p id="bits" aria-live="polite"></p><code>=SUMIF(B2:B4,"Matcha",C2:C4)</code>')}
}
if(n===5){
title=['先找菜单里的 Matcha','同一行，往右找价钱','一杯抹茶 RM10'][count]
help=['这次只查一杯的价钱。先点下面的 Matcha。','手指从 Matcha 往右移，不要换行。点它的价格。','菜单上一个名字只有一个价格。上一步的订单里有两杯，所以要加两次。'][count]
view='<div class="littleMenu">'+['Latte','RM8','Matcha','RM10'].map((v,i)=>'<button data-menu="'+i+'" class="'+(i===2&&count>0||i===3&&count===2?'light':'')+'">'+v+'</button>').join('')+'</div>'
if(count===2){finish=true;after=term('XLOOKUP（找名字，拿回同一行的价格）','<p>假设 A2、A3 是两款饮料，B2、B3 是对应的价格。</p><code>=XLOOKUP("Matcha",A2:A3,B2:B3)</code><p>照顺序读。找 Matcha → 在 A2 到 A3 找名字 → 去同一行的 B 列拿价格。</p>')+term('INDEX（取出结果）＋ MATCH（找位置）','<p>先点第一步，再点第二步。</p>'+go('1　MATCH（找位置）','match')+go('2　INDEX（取单价）','index')+'<p id="idx"></p><code>=INDEX(B2:B3,MATCH("Matcha",A2:A3,0))</code>')}
}
if(n===6){
title=['同款饮料摆在一起','要看杯数还是收入？','换一个按钮，比较结果'][count];help=['点「按饮料分组」，看看三杯怎样变成两组。','两组已经排好了。先点「Count（数杯数）」，再试「Sum（加金额）」。','Matcha 一共两杯，合起来 RM20。点两个按钮切换看看。'][count]
view=!count?cups([],4):'<div class="bills">'+['Latte','Matcha'].map((v,i)=>'<div>'+v+' '+drawCup(i)+(i?drawCup(i):'')+'<b>'+(mode===1?(i+1)+' 杯':mode===2?'RM'+[8,20][i]:'')+'</b></div>').join('')+'</div>'
action=count?go('Count（数杯数）','qty')+go('Sum（加金额）','sum'):go('按饮料分组')
if(count===2){finish=true;after=term('PivotTable（按类别整理和统计）在 Excel 里怎么做？','在 Excel 选 A1:C4，按 Insert（插入）→ PivotTable（分组统计）→ OK（确认）。把 Drink（饮料）放进 Rows（按饮料分组），Amount（金额）放进 Values（要算的数）。在 Value Field Settings（选择计算方式）选 Sum（加总）看金额，选 Count（计数）数有填金额的行。这里每行一杯，因此可以当作杯数。')}
}
if(n===8){
let r=jobs[job];title='换到工作上，自己试一次';help=r[1]
view='<div class="jobpick">'+jobs.map((x,i)=>'<button data-job="'+i+'" aria-pressed="'+(job===i)+'">'+x[0]+'</button>').join('')+'</div><div class="tickets">'+[0,1,2].map(i=>'<button data-jobrow="'+i+'" class="'+(active.includes(i)?'light':'')+'"><b>'+r[5+i]+'</b>　'+r[2+i]+'</button>').join('')+'</div>'
if(active.length===2){finish=true;feedback=r[8];after='<p>你也可以切换上面的工作，看看同一件事还有什么用法。</p>'}}
const to=['DF-A-L001','DF-A-L004','DF-A-L005','DF-A-L010','DF-A-L011a','DF-A-L016','DF-E-L001',['DF-CS-L001','DF-MK-L001','DF-P-L001'][job]][n-1],next=[to,'换一张表再练 '+(D.L[to]?D.lname(D.L[to],true):'')]
target.innerHTML=`<section class="bean"><header><a href="#home">← 首页</a><strong>咖啡店　·　第 ${n} 关，共 8 关</strong><button data-do="again">重新试</button></header><nav>${names.map((x,i)=>'<a class="'+(i+1===n?'on':'')+'" '+(i+1===n?'aria-current="step" ':'')+'href="#cafe-'+(i+1)+'">'+((D.S.cafe[i+1]||{}).done?'✓':i+1)+' '+x+'</a>').join('')}</nav><section class="lesson"><div class="talk">${window.catCafe}<div><h1>${title}</h1><p>${help}</p></div></div>${view}<div class="receiptNote" role="status">${feedback}</div><div class="actions">${action}</div><div id="whisper" role="status"></div>${after}${finish?'<div class="finish"><a href="'+(n===8?'#home':'#cafe-'+(n+1))+'">'+(n===8?'回到首页':'下一关　'+names[n]+' →')+'</a><a class="plain" href="#'+next[0]+'">'+next[1]+'</a></div>':''}</section></section>`
keep(finish);if(!opened&&window.matchMedia&&target.querySelector('.talk h1')&&window.scrollY>target.offsetTop+160)target.querySelector('.lesson').scrollIntoView({block:'start'});opened=0
const bind=(s,fn)=>target.querySelectorAll(s).forEach(el=>el.onclick=()=>fn(el))
const advance=()=>{count++;draw()}
bind('[data-x]',el=>{let k=+el.dataset.x
if(n===7){if(k===count)advance();return}
if(n===1){if(count===1&&k===2){active.push(k);advance()}else if(!count){if(k===2)return say('这杯写着 A02。先找另外两杯写着 A01 的。');if(!active.includes(k))active.push(k);if(active.length===2)count=1;draw();if(!count)say('选到一杯了，再找一杯单号相同的。')}}
if(n===3&&!count){if(k===0)return say('咖啡色是 Latte。试试绿色的 Matcha。');advance()}
if(n===4&&count<2){if(k===0)return say('这杯是拿铁。只要选抹茶就好。');if(active.includes(k))return say('这杯已经算过了，找另一杯。');active.push(k);advance()}})
bind('[data-cell]',el=>el.dataset.cell==='C2'?advance():say('拿铁在第 2 行。沿着第 2 行找数字 8。'))
bind('[data-menu]',el=>{if(count<2)(+el.dataset.menu===2+count)?advance():say(count?'跟 Matcha 同一行的价钱才对。':'先找抹茶的英文名字 Matcha。')})
bind('[data-job]',el=>{job=+el.dataset.job;reset()})
bind('[data-jobrow]',el=>{let k=+el.dataset.jobrow;if(k===2)return say('看看左边的名字或编号。这笔属于 '+jobs[job][7]+'，我们要找 '+jobs[job][5]+'。');if(!active.includes(k))active.push(k);draw();if(active.length===1)say('再找一笔左边写着 '+jobs[job][5]+' 的。')})
bind('[data-part]',el=>{let i=+el.dataset.part;target.querySelectorAll('[data-cell]').forEach(c=>c.classList.toggle('light',[['B2','B3','B4'],['B3','B4'],['C3','C4']][i].includes(c.dataset.cell)));target.querySelector('#bits').textContent=['B2:B4 表示从 B2 到 B4，这里有三个饮料名。','"Matcha" 是要找的文字。第 3 和 4 行符合。','C2:C4 是金额范围，只加选中两行的 C3 和 C4。'][i]})
bind('[data-do]',el=>{let k=el.dataset.do
if(k==='retry22'){count=6;draw()}
if(k==='again'){data[0][2]=8;reset()}
if(k==='go')advance()
if(k==='qty'||k==='sum'){mode=k==='qty'?1:2;active[mode]=true;if(active[1]&&active[2])count=2;draw();if(count===1)say(mode===1?'现在看杯数，点「Sum（加金额）」看看收入。':'现在看收入，点「Count（数杯数）」看看数量。')}
if(k==='auto'){auto=true;let token=++serial;function tick(){if(token!==serial||!target.contains(marker))return;mode++;draw();marker=target.querySelector('.bean');if(mode<3)setTimeout(tick,1350)}let marker=target.querySelector('.bean');setTimeout(tick,550)}
if(k==='match'||k==='index')target.querySelector('#idx').textContent=k==='match'?'MATCH 找到第 2 个名字。最后的 0 表示要完全相同。':'INDEX 在两格价钱中拿第 2 个，得到 RM10。'})
const field=target.querySelector('#amountForm input')
if(field){
 const check=()=>{let v=field.value.normalize('NFKC').trim().replace(/^RM\s*/i,'');if(Number(v)===22)advance();else say(Number(v)===32?'你把第 4 行也算了。只看亮着的两格。':Number(v)===18?'这次第一杯从 RM8 换成 RM12 了。':'先看 C2 的 12，再加 C3 的 10。你可以再试。')}
 target.querySelector('[data-do="check"]').onclick=check
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();check()}}
 field.oninput=()=>say('')
}
}
draw()
}


window.cafe=cafe;
