# DF-D-L011 练习文件（全部虚构）

- cafe_orders_messy.csv：咖啡店订单明细，每杯饮料一行（line_id 唯一）。故意混乱：
  - order_date 有 YYYY-MM-DD、05/01/2026、2026/01/06、0000-00-00 和空白。
  - branch 是分店代码：KL = Kuala Lumpur，PJ = Petaling Jaya，NA = Nilai。这里的 NA 是真实分店，不是「没填」。
  - amount_text（金额，RM）与 rating_text（顾客评分 1–5）里有空白、只有空格、N/A、n/a、NULL、-。评分 0 不在 1–5 范围内，多半是录入错误。
- cafe_members.csv：咖啡店会员卡，每位会员一行。cancel_date（退卡日期）空白 = 会员卡仍有效。branch 同上，另加 SA = Shah Alam。
- missing_check.py：可重复使用的缺失检查脚本（用法见文件开头）。
