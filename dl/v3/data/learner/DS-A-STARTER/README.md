# Maple Orbit Services ｜虚构差异调查
主管来信：Please explain the change in gross pay from P01 to P02. Can we reconcile the current export to the approved employee amounts? Flag exceptions before sign-off.

learner/ 下为四份 UTF-8 CSV。P01 与 P02 为教学双周。金额均为 AUD 整元。主表期间端点包含在职当期，空的 active_to 表示仍在职。员工号按四位文本读入，去掉两端空格。相同 line_id 且整行一致时只算一次，保留重复证据；同一 ID 内容冲突则隔离。多条不同薪资项、零额及有依据的负数允许存在。先按期间和员工汇总，再跟 approved 比较。没有对应期的员工先核对在职状态，再为跨期差异桥补零。不能从导出判断是否已实际付款。

交付原始与清洗前后差异、差异桥、员工异常及英文回复。instructor/ 为独立教师核对资料，勿随学员题目展示。