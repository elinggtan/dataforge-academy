# DF-D-L013 练习文件（全部虚构）

咖啡店连锁每周营业额对账：导出的销售明细（previous = 上周、current = 本周）对照总部 confirmed（已确认营业额）。
标准名说明：recon_config.json 里的 employee_id、pay_code、approved 是代码内部的「标准名」，沿用 P001 的写法；
在咖啡店资料里它们分别指 outlet_id（分店编号，3 位）、item_type（SALES / DELIVERY / REFUND / TIPS）和 confirmed。

| 文件夹 | 用在哪里 | 说明 |
|---|---|---|
| cafe_demo/ | 课文 s1–s4 示范 | W01→W02；含 ' 2 '（空格、没补零）、一行完全重复、一组同 line_id 不同金额 |
| cafe_demo_alt/ | 课文 s3 | 同样的数字，换了表头（Outlet No、Txn Ref…）；recon_config.json 故意写错一处，课文里要修 |
| cafe_week/ | 日常练习 T01 / T02 / R01（daily） | 7 间分店，W01→W02 |
| cafe_var/ | 日常练习 T03（daily） | 表头不同、W14→W15、金额有千分位；没有附 recon_config.json，要自己写 |

- recon_pandas.py：可重复使用的对账脚本，只改 recon_config.json。输出写到 out_<文件夹名>/，先写临时文件再替换，失败时保留上次结果。
- recon_check.sql：同一套规则的 SQLite 写法（DB Browser for SQLite），用来和 Python 结果交叉核对。
