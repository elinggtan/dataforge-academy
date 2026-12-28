# DS-C-MODEL · Power BI 星型模型练习数据（虚构，由 DS-MAIN-LITE 干净底账派生）

| 文件 | 角色 | 粒度 | 主键 / 连接键 |
|---|---|---|---|
| fact_payroll.csv | 事实表 | 每个源薪资行一行 | line_id；employee_id → dim_employee；dept_id → dim_department；country → dim_country；pay_date → dim_date |
| fact_sales.csv | 事实表 | 每张订单每个行号一行 | order_id + line_no；product_id → dim_product；customer_id → dim_customer；order_date_local → dim_date |
| fact_returns.csv | 事实表 | 每笔退货一行 | return_id；return_date → dim_date；country → dim_country |
| fact_payroll_budget.csv | 事实表（计划） | 每国 × 部门 × 月一行（2026） | country + dept_id + year_month |
| dim_date.csv | 维度 | 每天一行，2025-01-01 至 2026-12-31，连续 | date（可标记为日期表）；财年 7 月开始 |
| dim_employee.csv | 维度 | 每名员工一行，**当前**部门与职级 | employee_id |
| dim_country / dim_department / dim_product / dim_customer | 维度 | 每个代码一行 | country / dept_id / product_id / customer_id |
| fx_month_avg.csv | 参考 | 每月每币种一行 | year_month + currency |

金额：`*_local` 为本币；`*_usd` 已在准备数据时换算：本币金额 ÷ 该交易月份工作日汇率的平均值，逐行四舍五入到美分。不同币种只在 USD 列上相加。
注意：fact_payroll.dept_id 是**发薪当时**的部门；dim_employee.current_dept_id 是**最新**部门。两者对同一员工可能不同（DF-C-L003）。
