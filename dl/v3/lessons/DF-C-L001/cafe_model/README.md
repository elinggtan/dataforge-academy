# cafe_model：咖啡店 App 订单练习模型（全部虚构）

| 文件 | Role（角色） | Grain（每一行代表什么） | Key（认出一行的栏） |
|---|---|---|---|
| fact_orders.csv | Fact Table（记录发生的事和数字） | 每张单的每一项一行 | line_id（也可用 order_id + line_no） |
| dim_member.csv | Dimension Table（描述对象的表） | 每位会员一行，current_tier 是**现在**的等级 | member_id（四位文字，有前导零） |
| dim_branch.csv | Dimension Table | 每间分店一行 | branch_id |
| dim_drink.csv | Dimension Table | 每样饮品/食物一行 | drink_id |
| dim_date.csv | Dimension Table（日期表） | 每天一行，2025-01-01 至 2026-12-31，连续 | date |

- amount_local 是分店当地货币（MYR / SGD / THB），不同货币不能直接相加。
- amount_rm 已经换成马币：MYR 不变；SGD × 3.40；THB × 0.13；逐行四舍五入到 2 位小数。跨国家只加 amount_rm。
- fact_orders.tier_at_order 是**下单当时**的会员等级；dim_member.current_tier 是**现在**的等级，两者可能不同。
- 只收录会员用 App 下的单，每一行都有 member_id。
