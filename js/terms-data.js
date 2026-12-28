/* English first, plain Chinese in brackets.  en | plain | Chinese names and search aliases | small example | easy to mix up with */
(function(root){const RAW=`
Workbook|整份 Excel 文件|工作簿,活页簿,xlsx|Sales.xlsx 就是一份 Workbook。|Worksheet 是里面的一页
Worksheet|文件里的一页|工作表,Sheet,分页|左下角的 Menu、Orders 是两张 Worksheet。|Workbook 是整份文件
Row|横着的一行|行,横行|第 2 行写着 Latte 的资料。|Column 是直着的
Column|直着的一栏|列,栏,直列|C 栏全是金额。|Row 是横着的
Cell|一个格子|单元格,储存格,格子|C 栏和第 2 行交会的格子叫 C2。|
Range|一片格子|区域,范围|B2:B4 是从 B2 到 B4 的三格。|
Field|一栏要填什么|字段,栏位|Amount 这一栏每格都填金额。|Record 是横着的一笔资料
Record|一行写的一笔资料|记录,一笔|Ana 买了一杯 Latte，占一行。|和 Record Macro（录制操作）不是同一件事
Grain|每行代表什么|粒度,颗粒度|订单明细每行是一杯饮料，收据汇总每行是一张单。|
Key|用来认出某一笔的资料|键,键值|用会员号认人，不用名字，因为名字会重复。|
Primary Key|每行都不同的编号|主键,PK,primary key|会员表里，一个会员号只出现一次。|Foreign Key 可以重复出现
Foreign Key|指向另一张表的编号|外键,FK|订单里的会员号，可以去会员表查名字。|Primary Key 在自己的表里不重复
Composite Key|几栏合起来才认得出一行|复合键,联合键,组合键|A01 有两杯，要用单号加明细号才分得开。|
Order ID|单号|订单号,订单编号,单号|A01 出现两次，是同一张单的两杯。|
Employee ID|员工号|员工编号,员工号|0001 要保留前面的 0。|
Header|写着栏名的第一行|表头,标题行,Header Row|第 1 行写 Drink、Amount，不是一笔买卖。|
Data Type|这栏是文字、数字还是日期|数据类型,资料类型,类型|编号存成文字，金额存成数字。|
Text|文字，不拿来算|文本,字符串|007 存成 Text 才留得住前面的 0。|
Number|可以拿来算的数字|数值,数字|8 加 10 等于 18。|看起来像数字的文字加不进去
Leading Zero|编号开头的 0|前导零,开头的零|007 变成 7，就少了两个 Leading Zero。|
Null|没有填|空值,NULL,缺失值,空白|没填金额，不等于免费。|0 是真的填了零
Dataset|放在一起用的几份资料|数据集,资料集|菜单和订单两份 CSV 合起来是一个 Dataset。|
Control Total|另外算好、拿来核对的总数|控制总数,控制总额,对账总数|收银结算单写 RM30，明细加起来也该是 RM30。|
Sort|排顺序|排序,升序,降序|金额大的排前面。|排序会换行的位置，Filter 只会藏起来
Filter|只显示符合条件的资料|筛选,过滤,自动筛选|只看 Matcha，其他先藏起来，没有删掉。|Delete 才会删掉
Slicer|可以点的筛选按钮|切片器|点一下 Sat，整页报表只看星期六。|
Excel Table|会自动变长的表格|Excel 表格,Ctrl+T,超级表|按 Ctrl+T，新加的行会自动算进去。|
Data Validation|限制格子能填什么|数据验证,数据有效性,下拉菜单|只能选 Paid 或 Unpaid。|
Formula|让格子自己算的式子|公式|=B2*C2 用杯数乘单价。|
Formula Bar|显示公式的长条|编辑栏,公式栏|格子里看到 24，这里看到 =B2*C2。|
Name Box|显示格子地址的小框|名称框,名称方块|点 C5，左上角会写 C5。|
Function|Excel 准备好的计算动作|函数|SUM 会帮你加总。|
Argument|放进括号里的资料|参数,引数|XLOOKUP 要知道找什么、去哪找、拿什么。|
Cell Reference|公式里写的格子地址|单元格引用,引用|公式写 B2，就会去拿 B2 的数字。|
Relative Reference|复制时会跟着移动的地址|相对引用|=B2 往下拉一格，变成 =B3。|
Absolute Reference|复制时不会动的地址|绝对引用,锁定,美元符号|$F$2 怎么拉都是 F2。|
Mixed Reference|只锁住一边的地址|混合引用|$A2 锁住 A 栏，行号还会动。|
Fill Handle|格子右下角的小方块|填充柄,填满控点,下拉|按住它往下拉，公式就跟着复制。|
Hard-coding|把数字直接写死在公式里|硬编码,写死|=C2*0.9 改折扣时要改每一格。|
Named Range|替一片格子取名字|命名区域,已定义名称|把 F2 取名 Discount。|
Array Formula|一次算好多格的公式|数组公式,阵列公式,动态数组,Dynamic Array|一个公式列出全部退款单。|
Spill|结果自动放满旁边几格|溢出,spill|FILTER 找到三笔，就占三行。|
SUM|把数字加起来|求和,加总,合计|=SUM(C2:C4)|
AVERAGE|平均数|平均值,平均,Mean|8、10、90 的平均是 36。|Median 是排中间的那个
COUNT|数有数字的格子|计数|三格有金额，就得到 3。|SUM 是把金额加起来
COUNTIFS|数符合多个条件的有几笔|COUNTIF,条件计数|外带的 Latte 有几笔？|SUMIFS 加金额
SUMIF|只加符合条件的金额|条件求和|只加 Matcha 的金额。|
SUMIFS|把符合多个条件的金额加起来|多条件求和,条件汇总|只加今天、已经付款的订单。|COUNTIFS 只数笔数
SUBTOTAL|只算看得见的行|分类汇总,小计函数|筛选以后，总数也跟着变。|SUM 会连藏起来的也加
SUMPRODUCT|逐行相乘再加总|乘积求和|每行杯数乘单价，再全部相加。|
IF|看条件，决定显示什么|条件判断,如果|满 RM20 显示 Gift。|
IFERROR|出错时改显示别的|错误处理函数|查不到时显示 Check。|不要用它把所有错误变成 0
IFNA|只在找不到时改显示别的|IFNA|菜单没有这款，显示 Not found。|
XLOOKUP|找到名字，带回同一行的资料|查找,查表|找 Matcha，带回 RM10。|只带回第一笔，不会加总
VLOOKUP|往右找第几栏的旧式查找|纵向查找|中间插入一栏，结果可能拿错。|
INDEX|拿出第几个位置的内容|索引函数|第 2 个价格是 RM10。|MATCH 先告诉你是第几个
MATCH|找到排在第几个|匹配函数|Matcha 在菜单排第 2。|INDEX 再按位置拿内容
FILTER|把符合条件的几行全列出来|筛选函数|一次列出今天所有退款。|XLOOKUP 只拿一笔
UNIQUE|重复的只留一个|唯一值函数,去重函数|三杯两款饮料，得到两个名字。|
TRIM|去掉多余的空格|去空格,修剪|"Latte " 变成 "Latte"。|
VALUE|把看起来像数字的文字变成数字|文本转数字|"12" 变成可以加的 12。|
Effective Date|从哪天开始算数|生效日期,生效日|新价钱 5 月 1 日开始。|
Remove Duplicates|删掉重复的行|删除重复项,去重|先弄清是不是真的重复，再删。|
Reconciliation|两边资料逐笔核对|对账,核对,勾稽|订单一份、收款一份，逐单对。|
Variance|两个数字差多少|差异,差额|实际 RM112，预算 RM100，多了 RM12。|
Net Amount|正负抵消后的数字|净额,净差|多 5、少 5，净差是 0。|
Absolute Amount|不看正负，差了多少就算多少|绝对额,绝对值|多 5、少 5，一共有 10 要查。|
PivotTable|按类别整理和统计|数据透视表,透视表,枢纽分析表,Pivot,Pivot Table|不用公式，点几下就看到每款饮料卖多少。|
Rows|按什么分组，一组一行|行区域|把 Drink 放这里，每款饮料一行。|
Columns|往右边展开分组|列区域|把 Day 放这里，每天一栏。|
Values|要算什么|值区域,数值区|把 Amount 放这里，看总金额。|
Count|数有几笔|计数项|两笔 RM8，Count 是 2。|Sum 是 16
Sum|把金额加起来|求和项|两笔 RM8，Sum 是 16。|Count 是 2
Distinct Count|不重复地数有几个|非重复计数,去重计数|Ana 买三杯，客人还是一位。|Count 会数成 3
Refresh|重新读取并更新|刷新,重新整理|加了新订单，按一下才会算进去。|
Calculated Field|在透视表里再算一栏|计算字段|用销售减成本得到毛利。|
Chart|把数字画成图|图表|两根柱子比较平日和周末。|
Dashboard|一页看完重点的报表|仪表板,仪表盘,看板|先写结论，再放两个图。|
KPI|平常会盯着看的重要数字|关键指标,绩效指标|每天的订单数。|
Power Query|把整理资料的步骤存下来|查询编辑器,Get & Transform|换成新一周的文件，按 Refresh 就重做一遍。|
Applied Steps|已经做过的整理步骤|应用的步骤|点前一步，看资料当时的样子。|
Query|一份写好的查资料要求|查询|“只要今天的外带单”。|
M Language|Power Query 背后的语言|M 语言,M|每按一个按钮，它就记下一行。|
Merge|按共同编号把两张表左右配对|合并查询,横向合并|订单和菜单用 Drink ID 配对。|Append 是上下接起来
Append|把几份表上下接起来|追加查询,纵向合并|星期一和星期二的订单接成一张。|Merge 是左右配对
Unpivot|把横排的栏位转成直排|逆透视,取消透视|一月、二月、三月三栏变成一栏 Month。|
From Folder|一次读取整个文件夹|从文件夹|每天一份 CSV，全部放进同一个文件夹。|
CSV|用逗号隔开的纯文字表格|逗号分隔,csv文件|双击打开，007 可能变成 7。|XLSX 才会保留公式和颜色
Mean|平均数|均值,算术平均|8、10、90 的 Mean 是 36。|Median 是 10
Median|排好顺序后站中间的数|中位数|8、10、90 站中间的是 10。|Mean 会被 90 拉高
Mode|出现最多次的数|众数|大多数人都点 RM8 的。|
Standard Deviation|数字有多分散|标准差|每天都卖 20 杯，分散程度是 0。|
Outlier|和其他差很远的数字|离群值,异常值|平常一单 2 杯，这张 80 杯。|不一定是错，先查原单
IQR|中间一半的数字有多宽|四分位距|用来判断哪一单大得不寻常。|
Sample|从全部里面抽出来看的一部分|样本,抽样|从 300 位客人里问 30 位。|
Bias|看资料时偏向一边|偏差,偏误|只问早上的客人，晚班的意见就没了。|
Confidence Interval|估计值可能落在哪个范围|置信区间,信赖区间|满意度大约 62% 到 78%。|
Correlation|两件事会不会一起变|相关性,相关|天越热，冰饮卖越多。|一起变不代表谁造成谁
Causation|一件事造成另一件事|因果,因果关系|停电，所以冰融了。|Correlation 只是一起变
SQL|向资料库查资料的语言|结构化查询语言,sql语言|SELECT drink FROM orders|
Database|放很多张表的地方|数据库,资料库|菜单、订单、会员都放在里面。|
Table|一张有行有栏的资料|数据表,资料表|orders 是一张 Table。|
SELECT|说出要看哪几栏|选择列|SELECT drink, amount|
FROM|说出去哪张表拿|来源表|FROM orders|
WHERE|只留下符合条件的行|行过滤|WHERE amount >= 20|HAVING 是分组以后才筛
ORDER BY|按什么排顺序|排序子句|ORDER BY amount DESC|
GROUP BY|一样的放一组|分组,分组汇总|按日期分组，每天一行。|
HAVING|分组以后再筛|分组过滤|只看卖出超过 10 杯的饮料。|WHERE 在分组之前
JOIN|按共同编号把两张表接在一起|连接,联接,表连接|订单接上菜单的价格。|
LEFT JOIN|左边全部留下，右边有才补|左连接|没有收款的订单也看得到。|INNER JOIN 会丢掉配不到的
INNER JOIN|两边都有的才留下|内连接|没付款的订单会不见。|
Subquery|放在查询里面的小查询|子查询|先算平均，再找高过平均的单。|
CTE|先取个名字的中间结果|公用表表达式,WITH|WITH daily AS (每天合计)|
Window Function|不合并行，也能算累计或排名|窗口函数,开窗函数|每笔旁边显示当天累计。|GROUP BY 会把行合起来
Row Explosion|配对后行数变多了|行数膨胀,行爆炸,扇出|菜单有两行 Latte，每张单就变两行。|
Data Quality|资料能不能放心用|数据质量,资料品质|漏填、重复、日期不合理都要查。|
Duplicate|同一笔出现了两次|重复项,重复记录,重复行|整行都一样才像是重复。|同一张单的两杯不是重复
Power BI|制作互动报表的工具|powerbi,商业智能|选一间分店，数字跟着变。|
Star Schema|一张交易表，旁边几张说明表|星型模型,星形模型|订单在中间，菜单和日期在旁边。|
Fact Table|记录每次发生什么的表|事实表|每卖一杯写一行。|Dimension Table 放说明资料
Dimension Table|放说明资料的表|维度表,维表|每款饮料一行，写名字和类别。|Fact Table 记每次买卖
Relationship|两张表靠哪一栏相连|关系,表关系|用 Drink ID 连起来。|
One-to-many|这边一行，对到那边很多行|一对多|一款 Latte，卖了很多次。|
Date Table|把每一天都列出来的表|日期表,日历表|没营业那天也有一行。|
DAX|写报表计算规则的语言|数据分析表达式|Sales = SUM(Orders[Amount])|
Measure|跟着筛选重算的数字|度量值,量值|点星期六，销售总额就变小。|Calculated Column 每行先算好
Calculated Column|每一行先算好的新栏|计算列|每行杯数乘单价。|Measure 会跟着筛选变
Row Context|现在算到哪一行|行上下文|算第 2 行时，只看第 2 行。|
Filter Context|现在留下了哪些行|筛选上下文|点了 Sat，只剩星期六的行。|
CALCULATE|换一个筛选条件再算|改变筛选上下文|不管现在点哪天，都算全周。|
Running Total|从头加到现在|累计,累计求和|8、18、28。|
Year over Year|和去年同一段时间比|同比,YoY|今年三月比去年三月。|
Grand Total|整张表的总计|总计,总计行|每天客人数相加，可能重复算同一个人。|
Python|可以帮你批量处理文件的编程语言|python语言|一次整理 30 份文件。|
Variable|给资料取的名字|变量|price = 8|
String|一段文字|字符串,字串|"8" 加 "8" 会变成 "88"。|
Decimal|算钱时不会有小误差的数字|十进制数,小数类型|0.1 加 0.2 刚好等于 0.3。|
List|按顺序排好的一串资料|列表|["Latte", "Matcha"]|
Dictionary|一个名字对一个内容|字典,dict|{"Latte": 8}|
Loop|同一件事一个一个做完|循环,迴圈|给每款饮料贴价签。|
Function (code)|取了名字、可以重复用的一段步骤|自定义函数|price_after(20) 得到折后价。|
Traceback|告诉你错在哪一行的讯息|错误回溯,报错信息|先看最后一行。|
Debugging|找出哪里写错|调试,除错,排错|一次只改一个地方。|
pandas|Python 里处理表格的工具|pandas库|读 CSV、分组、加总。|
DataFrame|Python 里的一张表|数据框|有行、有栏，像 Excel。|
NumPy|Python 里快速算很多数字的工具|numpy库|一次把 1000 个价格打九折。|
Idempotent|重复做几次，结果都一样|幂等,幂等性|同一份文件跑两次，不会变两倍。|
Log|做过什么的记录|日志,运行日志|09:00 读了 120 行。|
VBA|用来写 Excel 自动操作的编程语言|Visual Basic,vba语言|收银盒自己把三杯加完。|
Macro|让 Excel 自动重复一串操作|宏,巨集,宏录制|录一次“标题加粗”，下次按一下就好。|
Record Macro|把刚做的操作录下来|录制宏,录制|按下录制，再做一次操作，按停止。|Record（一笔资料）是另一个意思
Run|执行|运行,执行|按 Run，电脑就照着做一次。|
F8|一次只走一行|逐步执行,单步调试|看 total 从 0 变成 8。|
Object Model|Excel 里每样东西的叫法|对象模型|Workbook 里有 Worksheet，里面有 Range。|
Error Handling|出错时怎么停、怎么告诉人|错误处理,异常处理|文件打不开，就停下来写原因。|
Power Automate|帮你自动传文件、提醒和审批的工具|流程自动化,Flow|收到表单，自动写一份草稿。|
Trigger|什么事发生就开始|触发器,触发条件|文件夹来了新文件。|
Approval|要有人点同意才继续|审批,批准|主管按 Approve 才往下走。|
API|让两个程序交换资料的窗口|接口,应用程序接口|向系统要今天的订单。|
JSON|程序之间常用的资料格式|json格式|{"drink":"Latte","price":8}|
Pagination|资料太多，一页一页给|分页|100 笔分成 2 页，要拿完两页。|
Retry|等一下再试一次|重试|系统忙，等 2 秒再问。|
Hallucination|AI 说得很像真的，其实没有根据|幻觉,编造|AI 说涨了 30%，资料里根本没有。|
Stakeholder|会用到这份结果的人|利益相关者,业务方|主管、会计、门市。|
Scope|这次做什么、不做什么|范围界定|只看四月，不含退款。|
Handover|交给下一个人接着做|交接|写清楚文件在哪、步骤、还没做完的。|
Turnover|离职的人占多少|离职率,流失率|100 人走了 5 人，是 5%。|
Retention|留下来的人占多少|留存率,留存|上个月 20 位，这个月回来 12 位。|
Forecast|先估计以后会怎样|预测|下个月大概卖 300 杯。|
General Ledger|公司总账|总账,GL,总分类账|工资最后要记进这里。|
Accrual|已经发生、还没付款的钱|预提,计提,应计|4 月底做的工，5 月才付。|
Wage Type|工资项目|工资项,薪资项目,工资代码|Basic Pay 和 OT Pay 是两种。|
OT Pay|加班费|加班费,加班工资|RM100 加 RM50，两笔都要算。|OT Hours 是小时，不是钱
OT Hours|加班几个小时|加班时数,加班工时|星期一加班 2 小时。|OT Pay 是金额
Basic Pay|底薪|基本工资,底薪|每个月固定的那一笔。|
Gross Pay|扣款前的工资|总薪资,税前工资,应发工资|底薪加加班费。|Net Pay 是扣完以后
Trial|正式发薪前的试算|试算,Trial Run|第一版发现错，再出第二版。|
Pay Period|这次工资算哪几天|工资期间,薪资期间,发薪周期|4 月 1 日到 15 日。|Pay Date 是哪天发钱
Timesheet|每天做了几小时的记录|工时表|星期一 8 小时。|
RDO|排定的休息日|排定休息日,调休日|多做的时间存起来换一天假。|
Deduction|从工资里扣掉的钱|扣款,扣除项|会员费 RM20。|
Reversal|用一笔负数冲掉之前的|冲回,冲销,红字|多付 50，补一笔 -50。|不是重复，不能删
Ticket|客服单|工单,客诉单,Case|T01 是 Mei 的问题。|一张 Ticket 可以有很多条回复
SLA|答应客人的处理时限|服务时限,服务水平协议|4 小时内要回复。|
First Response|第一次由真人回复|首次回复,首次响应|自动确认邮件不算。|
Backlog|还没处理完的客服单|积压,未结工单|昨天剩 10 张，今天又来 5 张。|
CSAT|客人满意度|满意度|20 人回答，16 人满意，是 80%。|
Refund|退钱给客人|退款|客人退一杯 Latte，退 RM8。|
Queue|等着处理的清单|待处理清单,队列|先看紧急又快超时的。|
Campaign|推广活动|营销活动,广告活动|RAYA26 是一个 Campaign。|
Reach|有几个人看到|触达,触及人数|100 个人看到广告。|Impressions 是被看了几次
Impressions|一共被看了几次|曝光,展示次数|一个人看三次，算 3。|Reach 只算 1 人
CTR|看到的人里有多少点了|点击率|看 1000 次，点 20 次，是 2%。|
CPC|每点一次花多少钱|单次点击成本,点击成本|花 RM50，点 100 次，是 RM0.50。|
Conversion|看完真的下单|转化,转化率|100 人点进来，5 人下单。|
ROAS|每花 RM1 广告费带来多少销售|广告回报,广告支出回报率|花 RM100，卖 RM400，是 4。|销售额不是利润
A/B Test|两个版本分开试，看哪个好|AB测试,对照实验|一半人看 A，一半人看 B。|
File|一份文件|文件,档案|Orders_2026-04-03.xlsx|
Folder|放文件的地方|文件夹,资料夹,目录|Downloads 是刚下载的东西去的地方。|
Downloads|下载的东西会在这里|下载文件夹|按时间排序，最新的在最上面。|
Date modified|最后一次改动的时间|修改日期,修改时间|点一下栏名，最新的排上面。|
Save As|另外存一份|另存为,另存新档|原稿不动，改副本。|Save 会盖掉现在这份
File Type|文件是哪一种|文件类型,扩展名,后缀名|.xlsx 是 Excel，.csv 是纯文字表格。|
Extract All|把压缩包里的东西拿出来|解压,解压缩,ZIP|先 Extract All，再打开文件。|
Undo|退回上一步|撤销,复原,Ctrl+Z|按错了，按 Ctrl+Z。|
Paste Special|选择要贴什么|选择性粘贴,特殊粘贴|只贴结果，不贴公式。|
Freeze Panes|往下滑时，栏名不会跑掉|冻结窗格,冻结首行|滑到第 300 行还看得到栏名。|
Percentage|每一百里面占多少|百分比,百分数|20 变 25，多了 25%。|
Percentage Point|两个百分比直接相减|百分点|10% 变 12%，多了 2 个百分点。|
Blind Test|没有提示，自己做|盲测,独立挑战|交卷后才看讲解。|
Retest|换一份资料再做一次|复测|确认是真的会，不是记住答案。|
Budget|预先定好要花多少|预算|这个月广告费 RM1000。|
Invoice|要付款的单|发票|供应商送货后开给你。|
Purchase Order|跟供应商订货的单|采购订单,PO|订 10 包咖啡豆。|
Deliverable|要交出去的东西|交付物,交付|一份汇总表和三句说明。|`;
const T=RAW.trim().split("\n").map(l=>{const [en,plain,zh,eg,mix]=l.split("|");return{en,plain,zh:(zh||"").split(",").filter(Boolean),eg:eg||"",mix:mix||""}});
if(typeof module==="object"&&module.exports)module.exports=T;else root.DFTermData=T;})(typeof self!=="undefined"?self:this);
