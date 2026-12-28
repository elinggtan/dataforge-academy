**From:** Aisha Rahman, CRM Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** RFM segments

Hi,

Please score customers on Recency, Frequency and Monetary value as at 2026-09-30, using rfm_thresholds.csv (scores 1-4). R: days since
last purchase <= cut_2 gives 4, <= cut_3 gives 3, <= cut_4 gives 2, else 1. F and M: >= cut_4 gives 4, >= cut_3 gives 3, >= cut_2 gives 2,
else 1. Frequency counts purchases only (positive amounts); monetary = net spend after refunds. Segments: "Champions" R=4 and F>=3;
"At risk" R<=2 and F>=3; "Lost" R=1 and F<=2; everyone else "Others". Leave test accounts out.

Thanks,
Aisha
