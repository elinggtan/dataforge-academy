Three Sisters Cafe - Online Orders Help Desk (FICTIONAL PRACTICE DATA)
三姐妹咖啡店网店客服台（全部虚构，练习用）

Files / 文件
- cs_tickets.csv            one row = one Ticket（一行 = 一张客服单）. 26 tickets created Mon 2026-12-21 to Sun 2026-12-27.
- cs_replies.csv            one row = one message in a ticket（一行 = 客服单里的一条信息）. Sender Type = Customer / Auto / Agent.
- cs_business_calendar.csv  opening hours per date（每天几点开门、几点关门；空白 = 整天休息）. Time zone: MYT (UTC+8).
- cs_sla_rules.csv          fictional targets per Channel + Priority, in business minutes（按渠道+优先级的虚构时限，单位：营业分钟）.

Practice rules (fictional, for learning only) / 练习规则（虚构，只供练习）
1. Reporting week = tickets with Created At from 2026-12-21 00:00 to 2026-12-27 23:59.
   报告周 = Created At 落在 12 月 21 日 00:00 至 27 日 23:59 的单。
2. Report cutoff = 2026-12-28 12:00. Anything after this time is unknown.
   截止时间 2026-12-28 12:00，之后发生的事当作还不知道。
3. Business minutes only count while the desk is open (cs_business_calendar.csv). A ticket created
   before opening starts counting at opening time.
   只在营业时段计分钟；开门前进来的单，从开门那一刻开始算。
4. First Response = the first message with Sender Type = Agent. Auto messages never count.
   首次回复 = 第一条 Sender Type 为 Agent 的信息；Auto（系统自动确认）不算。
5. "Within target" means minutes <= target (equal is still within target).
   「在时限内」= 分钟数 <= 时限（刚好等于也算达标）。
6. Category = Spam or Status = Merged -> not applicable (n_a) for response and SLA measures.
   Spam（垃圾信息）或 Merged（并入另一张单）不计入时限统计。
7. These targets are invented for this course. They are not any company's contract or any law.
   Do not use them to judge real-world compliance.
   这些时限是本课程编的，不是任何公司的合同或法律，不能拿来判断现实中是否合规。
