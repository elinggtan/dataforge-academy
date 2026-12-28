/* Course names in English with a plain Chinese note, routes, goal finder, and plain names for data columns. */
(function (root) {
"use strict";
const plain = {}, add = (p, s) => s.trim().split("\n").forEach(x => { const [n, z] = x.split("="); plain[p + n.trim()] = z.trim(); });
add("DF-A-", `
L001=横的一行，直的一栏
L002=这一格存的是数字还是文字
L003=用来核对的合计
L004=写出是哪一个格子
L005=排顺序，再挑出要看的
L004a=往下拉，自动填满
L006=清掉多余的空格
L006a=把乱掉的文字整理好
L007=日期怎么读才不会错
L007a=从哪天到哪天
L008=符合就这样，不符合就那样
L009=数一数符合条件的有几行
L010=把符合条件的金额加起来
L010p=同一个编号有好几笔
L010a=是 0，还是根本没有资料
L011=拿编号去另一张表找资料
L011a=找到名字，带回同一行的资料
L011b=先找第几个，再取出来
L011c=从哪天开始才算
L012=挑出符合的行，另外列出来
L013=公式出错时怎么看
L012a=一条公式，自动填满好几格
L014=两边逐笔核对
L015=差多少，差在哪里
L015a=几张表放在一起比
L016=按类别整理和统计
L016a=表头要拖去哪一区
L016b=加金额，还是数有几笔
L016c=同一个人只数一次
L016d=资料改了，重新读一次
L017=一页看完重点的报表
L018=把整理资料的步骤存下来
L019=整个文件夹一次读进来
L020=左右配对，还是上下接起来
L021=Power Query 背后写的步骤
L022=检查查询结果对不对
L022a=换新文件，再跑一次看看
L023=退货怎么算进销售
L024=供应商寄来的账单
L025=计划花的和真正花的
L026=自己完成一次 Excel 任务`);
add("DF-B-", `
L001=平均数，和排在正中间的数
L002=特别大或特别小的数
L003=只抽一部分来看
L004=真正的数大概落在哪里
L005=两件事是不是一起变
L006=告诉电脑要看哪几栏
L007=只留下符合条件的行
L008=按类别分组来算
L009=用共同编号把两张表接起来
L010=先做好一张临时的小表
L011=每行都留着，旁边多一个排名或累计
L012=用 SQL 处理日期
L013=用 SQL 再核对一次
L014=资料有没有漏、错、重复
L015=编号重复了，会多算
L016=找出数字背后的问题
L017=自己完成一次 SQL 任务`);
add("DF-C-", `
L001=做可以点来点去的报表
L002=中间放明细，旁边放名单
L003=两张表靠哪个编号连起来
L004=每一天都有一行的日历
L005=会跟着筛选重新算的数
L006=这个数字现在只算哪些行
L007=换一个条件再算
L008=今年和去年同期比
L009=最底下那行总数怎么来的
L010=让人一眼看懂报表
L011=把成本拆开来看
L012=自己完成一次 Power BI 任务`);
add("DF-D-", `
L001=能帮你批量处理文件的编程语言
L001a=算钱不会差一分的数字
L002=一串文字
L003=一个一个重复做
L004=把一串步骤包起来，随时再用
L005=找出程序错在哪里
L006=逗号隔开的纯文字表格
L007=Python 里的一张表
L008=只留下要看的行
L009=按类别分组来算
L010=用共同编号配对两张表
L011=没有填的格子
L012=一次算完一整串数字
L013=换个方法再算一次
L014=把数字画成图
L015=一次处理很多文件
L016=先检查资料合不合规矩
L017=再跑一次，结果也不会多出来
L018=把结果存成 Excel 文件
L019=自己完成一次 Python 任务`);
add("DF-E-", `
L001=让 Excel 自动重复一串操作
L001a=代码里怎么指到文件、页和格子
L002=从第几行做到第几行
L002a=用表头名字找，不怕栏位移动
L002b=一个名字对应一个值的小本子
L003=出错时怎么停下来说清楚
L003a=记下每次跑了什么
L004=请负责人点头
L005=先写好，不寄出
L006=软件之间传资料的格式
L007=跟别的系统要资料的窗口
L008=检查 AI 说的对不对
L009=自己完成一次自动化任务`);
add("DF-F-", `
L001=开工前先问清楚
L002=现在有几个人
L003=发薪前再核对一次
L004=老顾客还在不在
L005=这件事用哪个工具
L006=给主管看的几句话
L007=从头到尾自己做一次`);
add("DF-P-", `
L001=工资项目的代码
L002=两次试算比一比
L003=每天上班几小时的记录
L004=还剩几天假
L005=扣下来的钱，转给收款方
L006=公司的总账本
L007=没见过的表，也能读懂
L008=批准前最后检查一次`);
const NEW = [], nl = (track, s) => s.trim().split("\n").forEach(x => { const [n, en, zh, q] = x.split("|"); const id = `DF-${track}-L${n}`; plain[id] = zh; NEW.push({ id, track, en, q }); });
nl("START", `
001|File & Folder|文件，和放文件的地方|刚下载的报表去了哪里？
002|Save As|另存一份，原件不动|怕改坏同事给的原表怎么办？
003|File Type|文件是哪一种|双击后为什么编号少了 0？
004|Excel Window|认识 Excel 的画面|主管说看 C5，在哪里？
005|Copy & Paste|复制，再贴上|为什么复制过去的数字变了？
006|Find & Filter|找出要看的几行|怎样从 300 行找到今天还没跟进的订单？
007|Read a Report|读懂一张报表|每笔、每人、每单一样吗？
008|Percentage|每 100 里面占多少|从 20 到 25，多了多少？
009|Date & Time|哪一天，几点|周日 11:58pm 算哪天的？
010|Data Check|交出去之前核对|报表合计一样，可以直接交吗？
011|Share Safely|分享前先遮好|怎样给同事看一个错误，又不露出整张表？
012|Work Handover|把工作交给下一个人|主管说帮我拉一下数字，要先问什么？`);
nl("CS", `
001|Ticket|客服单|一张单有很多次回复，怎么算工作量？
002|Queue|排队等着处理的单|哪一张先回？
003|First Response|第一次真人回复|自动确认邮件算正式回复吗？
004|SLA|答应几小时内处理好|本周哪些单超时？
005|Backlog|积压着还没结的单|明明结了很多单，为什么还积压？
006|Refund|退款|批准了等于已到账吗？
007|CSAT|顾客满不满意的分数|高评分代表大家都满意吗？
008|Service Review|客服周报|投诉增加，是订单变多还是服务变差？`);
nl("MK", `
001|Campaign|推广活动|同一个活动为什么分成四组？
002|Reach & Impressions|几个人看到，一共看了几次|一个人看三次算几个人？
003|CTR & CPC|看了有没有点，点一次花多少|点击最多就是表现最好吗？
004|Conversion|看了的人有没有买|有点击却没订单，问题在哪？
005|Budget Pacing|花得太快还是太慢|照这个速度月底会超预算吗？
006|ROAS|每花 RM1 带来多少销售额|广告花掉的钱，赚回来了吗？
007|A/B Test|两个版本比一比|B 多卖两单就要换广告吗？
008|Campaign Review|推广做完，回头看看|下周该保留哪项推广？`);
NEW.push({ id: "DF-P-L008", track: "P", en: "Sign-off Review", q: "时间很紧时先检查什么？" });
const ROUTES = {
  all: { icon: "☕", en: "Everyday", zh: "大家都用得到", say: "从文件和 Excel 开始，不需要任何行业经验。", list: ["DF-START-L001", "DF-START-L004", "DF-A-L001", "DF-A-L002", "DF-START-L006", "DF-A-L003", "DF-A-L010", "DF-A-L011a", "DF-A-L016", "DF-START-L012"] },
  CS: { icon: "💬", en: "Customer Service", zh: "客服", say: "客服单、等候时间、退款和周报。", list: Array.from({ length: 8 }, (_, i) => `DF-CS-L00${i + 1}`) },
  MK: { icon: "📣", en: "Marketing", zh: "推广", say: "活动名称、点击、预算和广告回报。", list: Array.from({ length: 8 }, (_, i) => `DF-MK-L00${i + 1}`) },
  P: { icon: "🧾", en: "Payroll", zh: "算薪水", say: "工资项目、工时、假期和总账核对。", list: Array.from({ length: 8 }, (_, i) => `DF-P-L00${i + 1}`) }
};
const GROUPS = [["START", "Computer Basics", "电脑基础"], ["A", "Excel", "最常用的表格软件"], ["CS", "Customer Service", "客服"], ["MK", "Marketing", "推广"], ["P", "Payroll", "算薪水"], ["B", "SQL & Data Quality", "向资料库查资料，检查资料"], ["C", "Power BI", "做可以点来点去的报表"], ["D", "Python", "能批量处理文件的编程语言"], ["E", "Automation", "让电脑重复做"], ["F", "Portfolio", "放作品给人看"]];
const MODULE = { "DF-A-M0": ["Data Basics", "看懂一张表"], "DF-A-M1": ["Excel Basics", "格子、公式和整理"], "DF-A-M2": ["SUMIFS & Lookup", "加总和找资料"], "DF-A-M3": ["First Project", "第一次完整对账"], "DF-A-M4": ["PivotTable & Chart", "分类统计和画图"], "DF-A-M5": ["Power Query", "把整理步骤存下来"], "DF-A-M6": ["Excel at Work", "退货、账单和预算"], "DF-B-M1": ["Statistics", "看懂数字的习惯"], "DF-B-M2": ["SQL", "向资料库查资料"], "DF-B-M3": ["Data Quality", "资料有没有漏、错、重复"], "DF-C-M1": ["Data Model", "把几张表连起来"], "DF-C-M2": ["DAX", "写报表的计算规则"], "DF-D-M1": ["Python Basics", "从第一行代码开始"], "DF-D-M2": ["pandas & NumPy", "用 Python 处理表格"], "DF-D-M3": ["Files & Charts", "批量处理文件和画图"], "DF-E-M1": ["VBA & Power Automate", "Excel 自动操作和自动流程"], "DF-E-M2": ["API, JSON & AI", "跟别的系统要资料"], "DF-F-M1": ["Projects", "从头到尾做一次"], "DF-P-M1": ["Payroll Practice", "模拟工资资料"] };
// what I want to get done -> where to go. `k` holds common ways of saying it.
const GOALS = [
  { q: "找一个编号，带回它的资料", tool: "XLOOKUP", k: "查找 找价钱 找名字 vlookup index match 对应 编号 部门", go: ["cafe-5", "DF-A-L011a", "DF-A-L011b"] },
  { q: "只加我要的那几笔", tool: "SUMIFS", k: "加总 条件 sumif 合计 金额", go: ["cafe-4", "DF-A-L010", "DF-A-L010p"] },
  { q: "合并每周报表", tool: "Append", k: "合并 每周 每月 很多文件 文件夹 append folder 接起来", go: ["DF-A-L019", "DF-A-L020", "DF-D-L015"] },
  { q: "明明一样，却对不上", tool: "TRIM", k: "空格 对不上 文字 数字 格式 text number 找不到 #N/A", go: ["DF-A-L006", "DF-A-L002", "DF-A-L013"] },
  { q: "怎样做周报", tool: "PivotTable", k: "周报 月报 报表 透视表 统计 weekly report", go: ["cafe-6", "DF-A-L016", "DF-CS-L008", "DF-MK-L008"] },
  { q: "编号开头的 0 不见了", tool: "Text", k: "前导零 007 csv 导入 打开", go: ["DF-START-L003", "DF-A-L002"] },
  { q: "两张表差多少，差在哪里", tool: "Reconciliation", k: "对账 核对 比较 差异 variance trial", go: ["DF-A-L014", "DF-A-L015", "DF-P-L002"] },
  { q: "公式出现错误", tool: "Formula Errors", k: "#N/A #VALUE! #REF! #DIV/0! #NAME? 报错 错误", go: ["DF-A-L013", "DF-A-L008"] },
  { q: "往下拉，公式就错了", tool: "Cell Reference", k: "$ 锁定 绝对引用 复制公式 拉下来 f4", go: ["DF-A-L004", "DF-A-L004a"] },
  { q: "同一件事每天重做", tool: "Macro", k: "自动 宏 vba 重复 录制 automation", go: ["cafe-7", "DF-E-L001", "DF-A-L018"] },
  { q: "一共有几个人，不重复", tool: "Distinct Count", k: "人数 去重 重复 unique 不同", go: ["DF-A-L016c", "DF-A-L009", "DF-CS-L001"] },
  { q: "把乱掉的资料整理好", tool: "Power Query", k: "清洗 整理 空格 大小写 清理 cleanup", go: ["DF-A-L006a", "DF-A-L018"] },
  { q: "怕改坏同事的原表", tool: "Save As", k: "备份 副本 原件 另存 改错", go: ["DF-START-L002", "DF-START-L001"] },
  { q: "给主管写几句重点", tool: "Summary", k: "英文 邮件 摘要 email 汇报 summary", go: ["DF-F-L006", "DF-START-L012"] },
  { q: "图表要怎么选", tool: "Chart", k: "图表 dashboard 画图 仪表板", go: ["DF-A-L017", "DF-C-L010"] },
  { q: "日期怪怪的", tool: "Date", k: "日期 日月 格式 跨夜 时间 时区", go: ["DF-A-L007", "DF-START-L009"] }
];
// extra words people type
const ALSO = { "DF-E-L001": "宏 macro 录制宏 record macro", "DF-A-L016": "数据透视表 透视表 pivot table 枢纽分析表", "DF-A-L016a": "数据透视表 透视表 pivot table 字段 field", "DF-A-L001": "字段 field 表头 header 记录 record 粒度 grain 行 列", "DF-A-L011": "vlookup 查找", "DF-A-L011a": "vlookup 查找", "DF-A-L011b": "vlookup 查找", "DF-A-L018": "pq 清洗", "DF-B-L006": "sql 数据库 database 字段 field", "DF-CS-L004": "超时 时限", "DF-MK-L006": "广告回报 roi", "DF-P-L003": "工时 加班 ot", "DF-E-L002": "vba 循环", "DF-E-L001a": "vba 对象", "DF-START-L010": "核对 检查", "DF-A-L005": "筛选 排序 filter sort" };
// ---- plain names for data column headers ----
const W = {}; `id=编号|usd=美元|aud=澳元|pct=百分比|rows=行数|row=行|total=合计|amount=金额|value=数值|approved=已批准|sales=销售额|avg=平均|orders=订单|order=订单|hours=小时|code=代码|month=月份|rate=费率|local=当地|clean=整理后|net=净额|pay=工资|date=日期|minor=最小单位|line=明细行|lines=明细行|gross=总额|no=号码|cost=成本|name=名称|actual=实际|type=类型|per=每|current=本期|previous=上期|prev=上期|prior=上期|change=变化|after=之后|before=之前|basic=底薪|ot=加班|period=期间|periods=期间|distinct=不重复|count=数量|customers=顾客|customer=顾客|invoice=账单|invoices=账单|band=分段|mean=平均|median=中位数|days=天数|day=哪天|list=名单|price=价格|dept=部门|department=部门|paid=已付|hc=人数|headcount=人数|file=文件|files=文件|key=识别编号|cleaned=整理后|difference=差异|diff=差异|variance=差异|rank=排名|units=件数|unit=单位|leave=假期|payroll=工资|share=占比|au=澳洲|employee=员工|employees=员工|emp=员工|status=状态|numeric=数字|text=文字|sku=商品编号|product=商品|products=商品|online=网上|return=退货|returns=退货|returned=已退|refund=退款|received=收到|receipt=收货|country=国家|population=人数|running=累计|fiscal=财年|margin=毛利|sum=加总|round=四舍五入|feb=二月|jan=一月|mar=三月|nov=十一月|dec=十二月|same=相同|week=周|vendor=供应商|vendors=供应商|email=邮箱|number=号码|flag=标记|centre=中心|commission=提成|cause=原因|reason=原因|step=步骤|store=门店|po=采购单|sold=卖出|duplicate=重复|duplicates=重复|account=科目|budget=预算|posted=入账|zero=零|n=数量|sample=样本|pair=配对|changes=变动|table=表|currency=币种|orphan=配不到的|version=版本|ratio=比率|issue=问题|active=在职|role=职位|quarter=季度|average=平均|quantity=数量|qty=数量|ytd=今年累计|group=组|freight=运费|shipping=运费|error=错误|payment=付款|min=最小|max=最大|discount=折扣|sheet=工作页|start=开始|end=结束|takings=营业额|final=最后|item=项目|approval=批准|state=状态|leavers=离职者|scenario=情境|tool=工具|source=来源|event=事件|first=第一次|last=最后|affected=受影响|workdays=工作日|best=最好|wage=工资|delta=差额|effect=影响|voucher=凭单|effective=生效|grain=每行代表什么|primary=主要|occurrences=出现次数|identical=完全相同|valid=有效|problem=问题|postcode=邮编|balance=余额|measure=计算项|allowance=津贴|department=部门|family=家庭|doc=文件|due=到期|ageing=账龄|raw=原始|kept=保留|case=情况|symptom=现象|corrected=改正后|region=地区|category=类别|kind=种类|result=结果|channel=渠道|invoiced=已开单|claim=报销单|claims=报销单|metric=指标|z=z|score=分数|segment=分组|levels=级别|hire=入职|hires=入职|grade=级别|job=职位|tenure=司龄|keys=编号|relationship=关系|rule=规则|copies=份数|hour=小时|spent=已花|spend=花费|plan=计划|subscriptions=订阅|year=年|terminations=离职|totals=合计|unrounded=未舍入|all=全部|channels=渠道|yoy=同比|largest=最大|kpi=重点指标|fee=费用|rep=业务员|bug=程序错误|terms=条款|columns=栏位|column=栏位|partner=伙伴|top=最高|purchase=购买|lapsed=流失|missing=缺少|terminated=已离职|question=问题|chart=图表|used=已用|processed=已处理|added=新增|level=级别|cell=格子|content=内容|daily=每日|variable=变量|checked=已检查|answer=答案|approvals=批准|requested=申请|requests=申请|approver=批准人|reminders=提醒|escalated=已上报|action=动作|subject=主题|page=页|wait=等待|seconds=秒|records=记录|verdict=结论|note=备注|priority=优先级|tickets=客服单|ticket=客服单|closed=已结|resolution=处理完|missed=错过|target=目标|turnover=流失率|employment=雇佣|component=部分|register=工资册|journal=分录|cohort=同期顾客|forecast=预测|bias=偏差|site=地点|mode=方式|needs=需要|method=方法|formula=公式|rounded=舍入后|branch=分店|output=输出|expected=预期|read=读到|exceptions=异常|origin=来源|trial1=第一次试算|trial2=第二次试算|explained=已解释|shift=班次|closing=期末|opening=期初|hourly=每小时|quote=报价|fund=收款方|payslip=工资单|detail=明细|remitted=已汇出|deducted=已扣|gl=总账|debit=借方|credit=贷方|computed=算出|accrual=预提|reversal=冲回|retro=追补|grand=全部|matches=符合|latest=最新|contractor=外包|ref=参考号|agency=中介|tax=税|cutoff=截止|division=分部|range=范围|subtotal=小计|related=相关|fields=栏位|operation=操作|trading=营业|statement=说明|correct=正确|quoted=报价|invoiced=已开单|lower=下限|upper=上限|spearman=排名相关|pearson=相关系数|reclass=重分类|sub=子|drink=饮料|size=大小|cups=杯数|minutes=分钟|minute=分钟|ordered=订了|billed=开票|phone=电话|promise=答应的时间|waited=等了多久|limit=上限|campaign=推广活动|people=人数|person=人|reply=回复|replies=回复|member=会员|team=小组|staff=店员|clicks=点击|click=点击|impressions=展示次数|reach=看到的人数|small=小|large=大|sent=寄出|time=时间|hr=人事|city=城市|shop=店|food=食物|agent=客服人员|open=还没结|opened=开单|minus=减|export=汇出|shown=显示|run=次数|utc=世界时间|month=月份|loaded=载入|outlier=特别大或小的数`.split("|").forEach(x => { const i = x.indexOf("="); W[x.slice(0, i)] = x.slice(i + 1); });
const PH = { "employee id": "员工编号", "order id": "单号", "row count": "行数", "customer id": "顾客编号", "gross pay": "总工资", "net pay": "实发工资", "basic pay": "底薪", "ot pay": "加班费", "ot hours": "加班小时", "cost centre": "成本中心", "pay date": "发薪日", "wage type": "工资项目", "primary key": "认出每一行的编号", "order date": "下单日期", "invoice no": "账单号码", "invoice number": "账单号码", "net sales": "净销售额", "line id": "明细编号", "z score": "离平均多远", "root cause": "根本原因", "due date": "到期日", "period id": "期间编号", "case id": "情况编号", "distinct count": "不重复的数量", "store id": "门店编号" };
const colZh = c => { const w = String(c).toLowerCase().split(/[_ .\/]+/).filter(Boolean), out = []; let known = 0, real = 0; for (let i = 0; i < w.length; i++) { const two = w[i] + " " + w[i + 1]; if (PH[two]) { out.push(PH[two]); i++; known += 2; real += 2; continue; } if (/^(is|of|to|in|at|the|by|and|on|a|as|or|for|with)$/.test(w[i])) continue; real++; if (W[w[i]]) { out.push(W[w[i]]); known++; } else if (/^(p\d\d|\d+|v\d|q\d|fy\d+|x\d|m\d)$/.test(w[i])) { out.push(w[i].toUpperCase()); known++; } else return ""; } return real && known >= real ? out.join("").replace(/([A-Z0-9]+)([\u4e00-\u9fff])/g, "$1 $2") : ""; };
root.DFTopics = { plain, NEW, ROUTES, GROUPS, MODULE, GOALS, ALSO, colZh };
})(typeof window !== "undefined" ? window : globalThis);
