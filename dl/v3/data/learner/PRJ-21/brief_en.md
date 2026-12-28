**From:** Ahmed Saleh, Logistics Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Carrier on-time performance

Hi,

Please calculate on-time delivery % by carrier: a shipment is on time if delivered at or before the promised time. Shipped and
promised times are UTC; delivered times are local with their UTC offset, so convert before comparing. Shipments not yet delivered
are excluded from the rate but counted. Records delivered before they were shipped are data errors - exclude and list them.

Thanks,
Ahmed
