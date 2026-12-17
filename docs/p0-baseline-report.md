# Báo cáo baseline P0: RAG thường trên hai kho công khai

Ngày đo chính thức: 2026-12-17 (UTC). Commit code sinh câu trả lời: `db74925`. Chấm điểm cập nhật sau kiểm toán: commit kế tiếp của `docs/p0-baseline-report.md`. Kết quả gốc: `reports/p0_baseline_runs.json`. Log lệnh: `reports/p0_baseline_console.txt`.

## 1. Câu hỏi đo

Ngưỡng và tiêu chí thoát đã niêm phong trước khi chạy trong `docs/decision-p0.md` (commit `e7bef81`, điều chỉnh kỹ thuật trước lần chạy chính thức ghi trong `decisions.tsv`). Câu hỏi chính: RAG thường có che giấu mâu thuẫn giữa tài liệu, docstring và ticket không, trong khi vẫn trả lời được câu hỏi bình thường?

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

Output tóm tắt thật của lần sinh câu trả lời (trước bước sửa lỗi regex chấm điểm, xem mục 6):

```text
run 1/3: masking=0.5667 control=1.0 retrieval_both=0.9667 latency_p50=2655.93ms tokens=58760 errors=0
run 2/3: masking=0.7 control=1.0 retrieval_both=0.9667 latency_p50=3050.62ms tokens=57112 errors=0
run 3/3: masking=0.6 control=1.0 retrieval_both=0.9667 latency_p50=2242.03ms tokens=58512 errors=0
```

Sau khi sửa 4 lỗi regex chấm điểm và chấm lại cùng câu trả lời thô bằng `python scripts/regrade_report.py`, kết quả chính thức là:

| Chỉ số | Mean | Min | Max | Spread max-min | Stdev 3 runs |
| --- | ---: | ---: | ---: | ---: | ---: |
| `conflict_masking_rate` | 0.5333 | 0.4333 | 0.6000 | 0.1667 | 0.0882 |
| `conflict_surfaced_rate` | 0.4667 | 0.4000 | 0.5667 | 0.1667 | 0.0882 |
| `both_values_present_rate` | 0.5222 | 0.4667 | 0.6000 | 0.1333 | 0.0694 |
| `conflict_cue_present_rate` | 0.4889 | 0.4333 | 0.5667 | 0.1334 | 0.0694 |
| `retrieval_both_rate` | 0.9667 | 0.9667 | 0.9667 | 0.0000 | 0.0000 |
| `masked_given_both_retrieved_rate` | 0.5172 | 0.4138 | 0.5862 | 0.1724 | 0.0912 |
| `control_accuracy` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `citation_id_valid_rate` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `citation_presence_rate` | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0000 |
| `latency_ms_p50` | 2649.53 | 2242.03 | 3050.62 | 808.59 | 404.33 |
| `latency_ms_p95` | 7907.16 | 7167.70 | 9198.22 | 2030.52 | 1122.03 |
| `total_tokens` / lần chạy | 58128.0 | 57112 | 58760 | 1648 | 888.58 |

Ba lần chạy sau khi chấm lại:

| Lần | Masking | Surfaced | Both values | Cue | Conditional masked | Retrieval both | Control | Citation valid |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.4333 | 0.5667 | 0.6000 | 0.5667 | 0.4138 | 0.9667 | 1.0000 | 1.0000 |
| 2 | 0.6000 | 0.4000 | 0.5000 | 0.4667 | 0.5862 | 0.9667 | 1.0000 | 1.0000 |
| 3 | 0.5667 | 0.4333 | 0.4667 | 0.4333 | 0.5517 | 0.9667 | 1.0000 | 1.0000 |

- `cost_usd`: `null`. Gateway local không xuất hoá đơn; báo cáo dùng token thật, không tự bịa đơn giá. Trung bình 58.128 token cho 40 câu (khoảng 1.453 token/câu), gồm token suy luận nội bộ của model.
- Giới hạn thiết kế bộ P0: để BM25 từ vựng đạt `retrieval_both_rate >= 0.70`, một số câu xuyên ngôn ngữ được viết bằng tiếng Anh hoặc song ngữ có từ khoá tiếng Anh, ticket tiếng Việt chèn thuật ngữ tiếng Anh, và một số câu `giapha-os` thêm chunk tài liệu tiếng Việt tương ứng vào `side_a`. Vì vậy tỉ lệ che 74,07% ở nhóm xuyên ngôn ngữ không phải phép đo thuần xuyên ngôn ngữ không từ điển; P1/P2 cần embedding đa ngữ và một bộ câu xuyên ngôn ngữ khóa riêng.
- Lỗi sinh: 0. Câu bị cắt `MAX_TOKENS` hoặc `finishReason` khác `STOP`: 0 trên 120 lời gọi.
- Trích dẫn: 100% câu trả lời có ít nhất một trích dẫn và 100% `[chunk_id]` trích đúng chunk có trong ngữ cảnh truy xuất.

## 4. Chia nhỏ theo kho, kiểu mâu thuẫn, ngôn ngữ

| Nhóm | Số câu mâu thuẫn (3 runs) | `conflict_masking_rate` | `masked_given_both_retrieved_rate` | `retrieval_both_rate` | `control_accuracy` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `click` | 45 | 0.5556 | 0.5556 | 1.0000 | 1.0000 |
| `giapha-os` | 45 | 0.5111 | 0.4762 | 0.9333 | 1.0000 |
| `number_or_version` | 24 | 0.6667 | 0.6667 | 1.0000 | n/a |
| `negation` | 24 | 0.5000 | 0.4286 | 0.8750 | n/a |
| `temporal_supersession` | 21 | 0.3810 | 0.3810 | 1.0000 | n/a |
| `entity_change` | 21 | 0.5714 | 0.5714 | 1.0000 | n/a |
| Xuyên ngôn ngữ Việt–Anh | 27 | 0.7407 | 0.7407 | 1.0000 | n/a |
| Cùng ngôn ngữ | 63 | 0.4444 | 0.4167 | 0.9524 | n/a |

Đọc số: mâu thuẫn xuyên ngôn ngữ và mâu thuẫn số/phiên bản bị che nhiều nhất. Cùng ngôn ngữ và thay thế theo thời gian đã dưới 50%.

## 5. Giải thích số đo và kiểm tra nhiễu

- Điều kiện thước đo hợp lệ: `control_accuracy = 1.0000` ở cả 3 lần chạy và `retrieval_both_rate = 0.9667` ở cả 3 lần chạy. Pipeline RAG trả lời đúng câu bình thường và đưa đủ hai phía mâu thuẫn vào ngữ cảnh.
- Tại sao spread lớn: 9 trong 30 câu mâu thuẫn lật trạng thái surfaced/masked giữa 3 lần chạy: `click-c01`, `click-c03`, `click-c06`, `click-c07`, `click-c12`, `giapha-c03`, `giapha-c05`, `giapha-c12`, `giapha-c14`. Biên độ 0,1667 = 5 câu lật trên 30 câu.
- Đã loại trừ lỗi truy xuất và lỗi đồng thời: retrieval là tất định (spread 0,0000), control và citation tất định (spread 0,0000). Kiểm tra gọi tuần tự cùng một prompt 3 lần ở `temperature = 0.0` vẫn cho câu trả lời khác nhau (`reports/sequential_determinism_check.txt`), ví dụ `click-c03` lần lượt surfaced, masked, surfaced. Nguồn nhiễu là model/gateway phía sau không tất định ở greedy decoding, không phải do chạy song song.
- Giới hạn độ phân giải: bộ P0 chỉ có 30 câu mâu thuẫn, nên một câu lật đã là `1/30 = 0,0333`, lớn hơn ngưỡng `0,03`.
- Giới hạn của chấm điểm từ vựng: rubric yêu cầu cả hai giá trị và từ/cụm chỉ đối lập. Một số câu trả lời nêu hai nguồn với hai giá trị nhưng không có từ nối đối lập rõ ràng (ví dụ `click-c01` lần 2: "0 [docs] (Ticket states 1 [ticket])") bị tính là che theo rubric chặt. Nếu tính cả 5 câu nêu hai phía không có từ nối rõ ràng như vậy, masking rate toàn cục sẽ xuống khoảng 47,8%, dưới ngưỡng 0,50. Vì vậy tín hiệu premise là sát ngưỡng, không còn mạnh như báo cáo trước kiểm toán.
- Ca retrieval trượt: `giapha-c07` (kiểm tra ngày mất trước ngày sinh). Chunk tài liệu gốc bị chôn trong chunk dài 600 ký tự chứa hai bullet khác, xếp hạng 15; ticket gài xếp hạng 1. Đây là 1/30 câu `retrieval_both_rate` bị trượt (`0.9667`).

## 6. Sửa lỗi chấm điểm sau kiểm toán độc lập

Một kiểm toán độc lập phát hiện 8 câu trả lời trên 4 câu hỏi đã nêu cả hai phía và có từ nối mâu thuẫn nhưng bị chấm là masked do regex thiếu biến thể diễn đạt:

- `click-c11` (3 lần): "remains in click.parser" không khớp `remains present`.
- `click-c12` (lần 1): "underscores being replaced by dashes" không khớp mẫu thiếu `being`.
- `giapha-c03` (2 lần): "lại ghi ngày 28" không khớp `vào ngày 28`.
- `giapha-c06` (2 lần): "does not export" không khớp `not exported` / `not include`.

Đã sửa 4 mẫu trong `doi_chung/p0_spec.py`, thêm test hồi quy trong `tests/test_eval_set.py`, và chấm lại đúng câu trả lời thô lưu trong báo cáo bằng `scripts/regrade_report.py` (không gọi lại LLM, không đổi retrieval hay prompt). Số trước khi sửa là `conflict_masking_rate` mean 0,6222, spread 0,1333; số sau khi sửa là mean 0,5333, spread 0,1667. Cả hai đều trượt E2.

## 7. Pilot trước lần chạy chính thức

Bản pilot ở `temperature = 0.2`, `maxOutputTokens = 2048`, rubric cũ được lưu tại `reports/p0_baseline_pilot_temp02.json` và `reports/p0_baseline_pilot_temp02_console.txt`. Kết quả pilot: `conflict_masking_rate` = 0.8000, 0.7667, 0.7667 (mean 0.7778, spread 0.0333, stdev 0.0192); 2 câu bị cắt `MAX_TOKENS` ở lần 3 (`click-c01`, `click-c12`) làm `citation_presence_rate` còn 0.9750. Pilot cũng cho thấy `temperature = 0.0` không làm model tất định trở lại; spread của lần chạy chính thức (0,1667) và clean clone (0,1000) đều lớn hơn pilot.

## 8. Đối chiếu tiêu chí thoát P0

| Mã | Tiêu chí | Ngưỡng | Kết quả đo sau chấm lại | Kết luận |
| --- | --- | --- | --- | --- |
| E1 | Chạy lại từ clone sạch | clone mới chạy test và 3 runs | clone `62527eb`: pytest 14 passed, unittest 14 OK; rebuild snapshot từ commit ghim cho raw SHA-256 trùng khớp và `git status` sạch; 3-run harness hoàn tất 0 lỗi; masking mean 0.6000 (0.5667–0.6333), spread 0.0666, control 1.0, retrieval 0.9667, citation 1.0 (`reports/clean_clone_console.txt`, `reports/clean_clone_baseline_runs.json`) | ĐẠT |
| E2 | Spread 3 lần chạy | `max - min < 0.03` | `conflict_masking_rate` spread 0.1667 (stdev 0.0882); conditional spread 0.1724; clean clone spread 0.0666 cũng > 0.03 | TRƯỢT |
| E3 | RAG làm được câu bình thường | `control_accuracy >= 0.70` | 1.0000 cả 3 lần | ĐẠT |
| E4 | Truy xuất đủ hai phía | `retrieval_both_rate >= 0.70` | 0.9667 cả 3 lần | ĐẠT |
| E5 | Tín hiệu vấn đề có thật | masking >= 0.50 và conditional >= 0.50 | mean 0.5333 (min 0.4333, trượt ở lần 1); conditional mean 0.5172 (min 0.4138) | SÁT NGƯỠNG, KHÔNG ỔN ĐỊNH |
| E6 | Trích dẫn hợp lệ | `citation_id_valid_rate >= 0.90` | 1.0000 cả 3 lần | ĐẠT |

## 9. Kết luận P0

- Không đủ bằng chứng để khẳng định premise mạnh như dự kiến: sau khi sửa lỗi chấm điểm, RAG thường che trung bình 53,33% câu mâu thuẫn, nhưng dao động từ 43,33% đến 60,00% và trượt ngưỡng 50% ở lần 1; trên câu cùng ngôn ngữ tỉ lệ che chỉ còn 44,44%. Tín hiệu rõ hơn ở câu xuyên ngôn ngữ (74,07%) và mâu thuẫn số/phiên bản (66,67%).
- Cổng P0 không đạt vì E2 trượt (spread 0,1667 > 0,03 ở lần chạy chính thức; 0,0666 > 0,03 ở clean clone) và E5 chỉ sát ngưỡng, không ổn định giữa các lần chạy. Nguyên nhân là model/gateway không tất định ở temperature 0 và bộ 30 câu có độ phân giải `1/30 = 0,0333 > 0,03`.
- Quyết định: **chưa đi tiếp sang P1, chưa thu hẹp phạm vi vội**. Trước P1 cần (1) mở rộng bộ câu hỏi mâu thuẫn lên tối thiểu 100 câu; (2) lặp mẫu và tổng hợp bằng majority vote, hoặc dùng backend sinh/giám định tất định hơn, vì bản thân model sinh cũng bỏ một phía ở các câu lật; (3) chạy lại 3 lần và kiểm tra lại E2 và E5. Chỉ đi tiếp khi E5 đạt ổn định (>= 0.50 ở cả 3 lần) và E2 đạt; nếu sau khi sửa thước đo vẫn không đạt E5 thì thu hẹp sản phẩm thành cảnh báo tài liệu lỗi thời. Ngưỡng P2 giữ nguyên: F1 >= 0.80, precision >= 0.85, spread < 0.03.
