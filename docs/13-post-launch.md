# 13 — Post-launch backlog (do not build in v1)

These are recorded on the design canvas page «بعد الإطلاق». Keep the data model ready for them; don't build their UI.

| # | Item | What it needs from v1 |
|---|---|---|
| 1 | **الرحلة العائدة**: automatic discount for orders matching an empty carrier's return direction | route geometry + driver end-of-task location + time windows stored |
| 2 | **كشف الأضرار بالذكاء الاصطناعي**: AI comparison of pickup vs delivery photos to suggest a claim outcome | photos tagged by `angle` and `stage`; feature key `claims.ai_compare` already seeded (disabled) |
| 3 | **رابط تتبّع للمستلم**: web page without the app showing the carrier location and the handover code | signed public tracking tokens; tracking stream already per order |
| 4 | **الطلب عبر واتساب**: bot taking transport/storage orders and sending a payment link | gateway capability slot `whatsapp`; templates have a WhatsApp column |
| 5 | **تقييم المزوّدين والشارات**: rating after each order, quality badges, quality-based ranking of offers | order completion event; quote ranking is pluggable |
| 6 | **خريطة الطلب الحرارية** for carriers | orders with geo + timestamps |
| 7 | **جواز المركبة**: shareable digital record of all services and reports, raising resale value | complete `vehicle_event` + documents + certificates |
