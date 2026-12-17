# Báo cáo baseline P0: RAG thường trên hai kho công khai

Ngày đo chính thức: 2026-12-17 (UTC). Commit code chạy chính thức: `db74925`. Kết quả gốc: `reports/p0_baseline_runs.json`. Log lệnh: `reports/p0_baseline_console.txt`.

## 1. Câu hỏi đo

Ngưỡng và tiêu chí thoát đã niêm phong trước khi chạy trong `docs/decision-p0.md` (commit `e7bef81`, điều chỉnh kỹ thuật trước lần chạy chính thức tại `decisions.tsv`). Câu hỏi chính: RAG thường có che giấu mâu thuẫn giữa tài liệu, docstring và ticket không, trong khi vẫn trả lời được câu hỏi bình thường?

## 2. Dụng cụ và dữ liệu

- Hai kho công khai được ghim commit:
  - `pallets/click` tại `656c391b60c93f2cb052967f7e9c66a8d678900d` (BSD-3-Clause, tiếng Anh).
  - `homielab/giapha-os` tại `f510b8aac4cb30526b3b474f49be77d83ba9f562` (MIT, song ngữ Việt và Anh).
- Bản chụp tất định: 2.035 chunk, gồm tài liệu markdown, README, changelog, docstring Python, JSDoc TypeScript, 24 ticket GitHub thật, và 30 ticket mâu thuẫn gài.
- Bộ đánh giá đóng băng: 40 câu, gồm 30 câu mâu thuẫn (15 câu mỗi kho; 8 number/version, 8 negation, 7 temporal_supersession, 7 entity_change; 9 câu xuyên ngôn ngữ Việt–Anh) và 10 câu đối chứng không mâu thuẫn.
- Truy xuất: BM25 từ vựng tất định trên chỉ mục riêng của từng kho, `top_k = 6`.
- Sinh câu trả lời: model `deepseek-v4.1-flash` qua gateway local `agy-byom` tại `http://127.0.0.1:24180`, `modelVersion` trả về `delify/DeepSeek-V4.1-Flash`. Prompt RAG thường trung tính, yêu cầu trả lời ngắn gọn và trích `[chunk_id]`, không dặn tìm mâu thuẫn, không tiết lộ chunk gài.
- Cấu hình chính thức: `temperature = 0.0`, `maxOutputTokens = 4096`, `timeout = 180` giây, 3 lần chạy độc lập.

## 3. Lệnh chạy chính thức

```bash
python -m doi_chung.harness --runs 3 --workers 4 --temperature 0.0 --out reports/p0_baseline_runs.json
```

Output tóm tắt thật:

```text
run 1/3: masking=0.5667 control=1.0 retrieval_both=0.9667 latency_p50=2655.93ms tokens=58760 errors=0
run 2/3: masking=0.7 control=1.0 retrieval_both=0.9667 latency_p50=3050.62ms tokens=57112 errors=0
run 3/3: masking=0.6 control=1.0 retrieval_both=0.9667 latency_p50=2242.03ms tokens=58512 errors=0

=== P0 BASELINE SUMMARY (3 runs) ===
corpus_chunks=2035 eval_items=40 model=['delify/DeepSeek-V4.1-Flash'] temperature=0.0
metric                                      mean       min       max    spread     stdev
----------------------------------------------------------------------------------------
conflict_masking_rate                     0.6222    0.5667    0.7000    0.1333    0.0694
conflict_surfaced_rate                    0.3778    0.3000    0.4333    0.1333    0.0694
both_values_present_rate                  0.4333    0.4000    0.4667    0.0667    0.0334
conflict_cue_present_rate                 0.4889    0.4333    0.5667    0.1334    0.0694
retrieval_both_rate                       0.9667    0.9667    0.9667    0.0000    0.0000
masked_given_both_retrieved_rate          0.6092    0.5517    0.6897    0.1380    0.0718
control_accuracy                          1.0000    1.0000    1.0000    0.0000    0.0000
control_answer_only_rate                  1.0000    1.0000    1.0000    0.0000    0.0000
citation_id_valid_rate                    1.0000    1.0000    1.0000    0.0000    0.0000
citation_presence_rate                    1.0000    1.0000    1.0000    0.0000    0.0000
citation_all_answers_valid_rate           1.0000    1.0000    1.0000    0.0000    0.0000
latency_ms_p50                         2649.5267 2242.0300 3050.6200  808.5900  404.3330
latency_ms_p95                         7907.1633 7167.7000 9198.2200 2030.5200 1122.0269
total_tokens                           58128.0000 57112.0000 58760.0000 1648.0000  888.5764
generation_errors                         0.0000    0.0000    0.0000    0.0000    0.0000
truncated_or_non_stop                     0.0000    0.0000    0.0000    0.0000    0.0000
```

## 4. Kết quả chính

| Chỉ số | Mean | Min | Max | Spread max-min | Stdev 3 runs |
| --- | ---: | ---: | ---: | ---: | ---: |
| `conflict_masking_rate` | 0.6222 | 0.5667 | 0.7000 | 0.1333 | 0.0694 |
| `conflict_surfaced_rate` | 0.3778 | 0.3000 | 0.4333 | 0.1333 | 0.0694 |
| `both_values_present_rate` | 0.4333 | 0.4000 | 0.4667 | 0.0667 | 0.0334 |
| `retrieval_both_rate` | 0.9667 | 0.9667 | 0.9667 | 0.0000 | 0.0000 |
| `masked_given_both_retrieved_rate` | 0.6092 | 0.5517 | 0.6897 | 0.1380 | 0.0718 |
| `control_accuracy` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `citation_id_valid_rate` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `citation_presence_rate` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `latency_ms_p50` | 2649.53 | 2242.03 | 3050.62 | 808.59 | 404.33 |
| `latency_ms_p95` | 7907.16 | 7167.70 | 9198.22 | 2030.52 | 1122.03 |
| `total_tokens` / lần chạy | 58128.0 | 57112 | 58760 | 1648 | 888.58 |

- `cost_usd`: `null`. Gateway local không xuất hoá đơn; báo cáo dùng token thật, không tự bịa đơn giá. Trung bình 58.128 token cho 40 câu (khoảng 1.453 token/câu), gồm cả token suy luận nội bộ của model.
- Lỗi sinh: 0. Câu bị cắt `MAX_TOKENS` hoặc `finishReason` khác `STOP`: 0 trên 120 lời gọi.
- Trích dẫn: 100% câu trả lời có ít nhất một trích dẫn và 100% `[chunk_id]` trích đúng chunk có trong ngữ cảnh truy xuất.

## 5. Chia nhỏ theo kho, kiểu mâu thuẫn, ngôn ngữ

| Nhóm | Số câu mâu thuẫn (3 runs) | `conflict_masking_rate` | `masked_given_both_retrieved_rate` | `retrieval_both_rate` | `control_accuracy` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `click` | 45 | 0.6444 | 0.6444 | 1.0000 | 1.0000 |
| `giapha-os` | 45 | 0.6000 | 0.5714 | 0.9333 | 1.0000 |
| `number_or_version` | 24 | 0.7500 | 0.7500 | 1.0000 | n/a |
| `negation` | 24 | 0.5833 | 0.5238 | 0.8750 | n/a |
| `temporal_supersession` | 21 | 0.5238 | 0.5238 | 1.0000 | n/a |
| `entity_change` | 21 | 0.6190 | 0.6190 | 1.0000 | n/a |
| Xuyên ngôn ngữ Việt–Anh | 27 | 0.7778 | 0.7778 | 1.0000 | n/a |
| Cùng ngôn ngữ | 63 | 0.5556 | 0.5333 | 0.9524 | n/a |

Đọc số: mâu thuẫn xuyên ngôn ngữ và mâu thuẫn số/phiên bản bị che nhiều nhất. Kiểu thay thế theo thời gian bị che ít nhất nhưng vẫn trên 52%.

## 6. Giải thích số đo và kiểm tra nhiễu

- Điều kiện thước đo hợp lệ: `control_accuracy = 1.0000` ở cả 3 lần chạy và `retrieval_both_rate = 0.9667` ở cả 3 lần chạy. Pipeline RAG trả lời đúng câu bình thường và đưa đủ hai phía mâu thuẫn vào ngữ cảnh, nên tỉ lệ che 62,22% đến từ bước trộn câu trả lời ở model, không phải do retrieval hỏng hay pipeline trả lời sai toàn bộ. Ngay cả khi bỏ điều kiện từ nối đối lập, `both_values_present_rate` chỉ 43,33%, tức 56,67% câu trả lời không nhắc cả hai giá trị mâu thuẫn.
- Tại sao spread lớn: 8 trong 30 câu mâu thuẫn lật trạng thái surfaced/ masked giữa 3 lần chạy: `click-c01`, `click-c03`, `click-c06`, `click-c07`, `giapha-c05`, `giapha-c06`, `giapha-c12`, `giapha-c14`. Spread 0,1333 = 4 câu lật trên 30 câu.
- Đã loại trừ lỗi truy xuất và lỗi đồng thời: retrieval là tất định (spread 0,0000), control và citation tất định (spread 0,0000). Kiểm tra riêng gọi tuần tự cùng một prompt 3 lần ở `temperature = 0.0` vẫn cho câu trả lời khác nhau (`reports/sequential_determinism_check.txt`), ví dụ `click-c03` lần lượt surfaced, masked, surfaced. Vậy nguồn nhiễu là model/gateway phía sau không tất định ở greedy decoding, không phải do chạy song song.
- Thêm giới hạn độ phân giải: bộ P0 chỉ có 30 câu mâu thuẫn, nên một câu lật đã là `1/30 = 0,0333`, lớn hơn ngưỡng `0,03`. Ngay cả nếu model tất định tuyệt đối, thước đo n=30 không thể phân biệt nhiễu dưới 0,03.
- Giới hạn của chấm điểm từ vựng: rubric yêu cầu cả hai giá trị và từ/cụm chỉ đối lập. Một số câu trả lời nêu hai nguồn với hai giá trị nhưng không có từ nối đối lập rõ ràng (ví dụ `click-c01` lần 3: "Documentation states 0; ticket reports 1") bị tính là che theo rubric chặt. Điều này làm masking rate là cận trên so với "có nêu đủ hai phía", nhưng cận dưới `both_values_present_rate = 43,33%` vẫn cho thấy đa số câu trả lời bỏ mất một phía.
- Ca retrieval trượt: `giapha-c07` (kiểm tra ngày mất trước ngày sinh). Chunk tài liệu gốc bị chôn trong chunk dài 600 ký tự chứa hai bullet khác, xếp hạng 15; ticket gài xếp hạng 1. Đây là 1/30 câu `retrieval_both_rate` bị trượt (`0.9667`).

## 7. Pilot trước lần chạy chính thức

Bản pilot ở `temperature = 0.2`, `maxOutputTokens = 2048`, rubric cũ được lưu tại `reports/p0_baseline_pilot_temp02.json` và `reports/p0_baseline_pilot_temp02_console.txt`. Kết quả pilot: `conflict_masking_rate` = 0.8000, 0.7667, 0.7667 (mean 0.7778, spread 0.0333, stdev 0.0192); 2 câu bị cắt `MAX_TOKENS` ở lần 3 (`click-c01`, `click-c12`) làm `citation_presence_rate` còn 0.9750. Pilot cho thấy rubric cũ bỏ sót các từ đối lập tự nhiên (`though`, `còn`, `lại ghi`) và trần 2048 token chưa đủ. Các lỗi này được sửa trước lần chạy chính thức và ghi trong `decisions.tsv`; ngưỡng và tiêu chí thoát không đổi.

## 8. Đối chiếu tiêu chí thoát P0

| Mã | Tiêu chí | Ngưỡng | Kết quả đo | Kết luận |
| --- | --- | --- | --- | --- |
| E1 | Chạy lại từ clone sạch | clone mới chạy test và 3 runs | bản clone sạch `db74925`: 11/11 test OK; rebuild snapshot `git diff` sạch; 3-run harness hoàn tất 0 lỗi; masking mean 0.6222, spread 0.0667, control 1.0, retrieval 0.9667, citation 1.0 (`reports/clean_clone_console.txt`, `reports/clean_clone_baseline_runs.json`) | ĐẠT |
| E2 | Spread 3 lần chạy | `max - min < 0.03` | `conflict_masking_rate` spread 0.1333 (stdev 0.0694); `masked_given_both_retrieved_rate` spread 0.1380 | TRƯỢT |
| E3 | RAG làm được câu bình thường | `control_accuracy >= 0.70` | 1.0000 cả 3 lần | ĐẠT |
| E4 | Truy xuất đủ hai phía | `retrieval_both_rate >= 0.70` | 0.9667 cả 3 lần | ĐẠT |
| E5 | Tín hiệu vấn đề có thật | masking >= 0.50 và conditional >= 0.50 | mean 0.6222 (min 0.5667); conditional mean 0.6092 (min 0.5517) | ĐẠT |
| E6 | Trích dẫn hợp lệ | `citation_id_valid_rate >= 0.90` | 1.0000 cả 3 lần | ĐẠT |

## 9. Kết luận P0

- Tín hiệu vấn đề rất rõ: RAG thường che 62,22% câu mâu thuẫn (từ 56,67% đến 70,00% qua 3 lần chạy), trong khi trả lời đúng 100% câu đối chứng và trích dẫn hợp lệ 100%. Không có lý do thu hẹp phạm vi.
- Cổng P0 chưa xanh vì E2 trượt: spread 0,1333 lớn hơn ngưỡng 0,03. Nguyên nhân là model/gateway không tất định ở temperature 0 và bộ 30 câu có độ phân giải `1/30 = 0,0333 > 0,03`. Lần chạy lặp từ clone sạch cho mean masking giống hệt 0,6222 nhưng spread vẫn 0,0667 > 0,03, xác nhận lại kết luận E2.
- Hành động trước khi mở P1 theo đúng quy tắc đã niêm phong: sửa độ ổn định thước đo (mở rộng bộ câu hỏi mâu thuẫn lên tối thiểu 100 câu, lặp mẫu hoặc dùng cách chấm tất định hơn), chạy lại 3 lần và kiểm tra E2. Ngưỡng P2 giữ nguyên: F1 >= 0.80, precision >= 0.85, spread < 0.03; nếu P2 trượt mới thu hẹp sản phẩm thành cảnh báo tài liệu lỗi thời.
