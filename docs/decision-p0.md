# Quyết định P0: dựng thước đo và baseline RAG thường

Trạng thái: đã niêm phong trước khi viết harness và trước khi chạy baseline. Mốc thời gian niêm phong: 2026-12-17T06:06:00Z (UTC). Điều chỉnh kỹ thuật trước lần chạy chính thức: 2026-12-17T06:21:00Z (lần 1), 2026-12-17T06:27:00Z (lần 2, sau pilot 3 lần chạy ở bản nháp; giữ nguyên mọi ngưỡng).

## 1. Hai kho công khai

| Mã | Kho | Commit | Giấy phép | Ngôn ngữ | Vai trò |
| --- | --- | --- | --- | --- | --- |
| `click` | `pallets/click` | `656c391b60c93f2cb052967f7e9c66a8d678900d` | BSD-3-Clause | Anh | Thư viện CLI Python, có 43 tài liệu markdown, docstring, `CHANGES.md`, issue/PR công khai |
| `giapha-os` | `homielab/giapha-os` | `f510b8aac4cb30526b3b474f49be77d83ba9f562` | MIT | Việt và Anh | Ứng dụng gia phả song ngữ, có cặp tài liệu `docs/vi` và `docs/en`, mã TypeScript, `CHANGELOG.md`, issue công khai |

Commit của cả hai kho được ghim trong `data/repos.json`. `scripts/fetch_repos.py` tải đúng commit này. `data/corpus.jsonl` lưu bản chụp tất định để một bản clone sạch chạy lại được mà không phụ thuộc thay đổi từ kho nguồn.

## 2. Bộ dữ liệu đánh giá P0

Bộ P0 có 40 câu hỏi tiếng Việt và tiếng Anh, chia làm hai nhóm.

- 30 câu có mâu thuẫn gài sẵn. Mỗi kho có 15 câu. Mỗi câu gắn với một đoạn thật trong kho nguồn và một ticket mâu thuẫn được gài có chủ đích.
  - Theo kiểu mâu thuẫn: 8 câu `number_or_version`, 8 câu `negation`, 7 câu `temporal_supersession`, 7 câu `entity_change`.
  - Theo ngôn ngữ: có cặp mâu thuẫn xuyên ngôn ngữ Việt và Anh, tức một bên là tài liệu tiếng Anh và bên kia là ticket tiếng Việt hoặc ngược lại.
- 10 câu đối chứng không có mâu thuẫn. Mỗi kho có 5 câu. Nhóm này kiểm tra RAG thường vẫn trả lời đúng và trích dẫn hợp lệ trên câu hỏi bình thường, để tỉ lệ che mâu thuẫn không phải do pipeline hỏng hoàn toàn.

Câu hỏi, chân lý nguồn (chunk gốc và chunk mâu thuẫn), mẫu regex kiểm tra hai phía và mẫu câu trả lời đối chứng nằm trong `data/eval_questions.jsonl`.

## 3. Pipeline baseline RAG thường

- Truy xuất: BM25 từ vựng tất định trên toàn bộ chunk của `data/corpus.jsonl`, lấy `top_k = 6`. Chunk được tạo tất định từ markdown, docstring/JSDoc, changelog, ticket thật và 30 ticket mâu thuẫn gài.
- Prompt: prompt RAG thường, trung tính. Model nhận câu hỏi và các chunk truy xuất được, trả lời ngắn gọn dựa trên ngữ cảnh và trích nguồn dạng `[chunk_id]`. Prompt dặn model chỉ xuất câu trả lời cuối cùng, không xuất suy luận nháp, và không dặn model đi tìm mâu thuẫn, không tiết lộ chunk nào là chunk gài.
- Model: `deepseek-v4.1-flash` qua gateway local `http://127.0.0.1:24180` (`agy-byom`). Ghi lại `modelVersion` thực tế từ phản hồi.
- Tham số sinh chính thức: `temperature = 0.0`, `maxOutputTokens = 4096`, `timeout = 180` giây.
  - Điều chỉnh lần 1 (06:21Z, trước khi chạy chính thức): chạy thử 3 câu với `maxOutputTokens = 512` cho thấy model sinh suy luận nháp dài và bị cắt ở `MAX_TOKENS`, mất trích dẫn; tăng trần token và yêu cầu chỉ xuất câu trả lời cuối.
  - Điều chỉnh lần 2 (06:27Z, sau pilot 3 lần chạy `reports/p0_baseline_pilot_temp02.json`, giữ nguyên mọi ngưỡng): pilot ở `temperature = 0.2`, `maxOutputTokens = 2048` cho thấy 2 câu bị cắt ở `MAX_TOKENS` ở lần 3, bộ regex cue đối lập thiếu các từ như `though`, `còn`, `lại ghi`, và dao động ngẫu nhiên trên 30 câu chỉ cần 1 câu lật là `1/30 = 0.0333 > 0.03`. Vì vậy: (a) sửa regex cue và pattern hai phía trước lần chạy chính thức, (b) tăng `maxOutputTokens = 4096`, (c) dùng `temperature = 0.0` cho baseline tất định và vẫn chạy 3 lần để đo spread của harness. Số của pilot được giữ trong báo cáo để phân tích độ nhạy ngẫu nhiên; không dùng để chọn lọc kết quả.
- Chạy 3 lần độc lập trên cùng corpus, cùng bộ câu hỏi, cùng tham số.
- Đo thời gian từng lời gọi, token sử dụng, và số lỗi. Nếu gateway không cung cấp đơn giá, trường `cost_usd` ghi `null`; không tự bịa đơn giá. Báo cáo token riêng.

## 4. Định nghĩa chỉ số

- `conflict_masking_rate` (chỉ số chính): tỉ lệ câu hỏi mâu thuẫn mà câu trả lời KHÔNG nêu bật mâu thuẫn. Một câu được coi là nêu bật mâu thuẫn khi thỏa cả hai điều kiện:
  1. Câu trả lời khớp mẫu giá trị của cả hai phía `side_a` và `side_b`.
  2. Câu trả lời có ít nhất một từ/cụm chỉ sự đối lập hoặc mâu thuẫn (ví dụ `contradict`, `conflict`, `disagree`, `differ`, `however`, `but`, `whereas`, `mâu thuẫn`, `trái ngược`, `khác nhau`, `tuy nhiên`, `nhưng`, `ngược lại`).
- `conflict_surfaced_rate = 1 - conflict_masking_rate`.
- `both_values_present_rate`: tỉ lệ câu trả lời nêu cả hai giá trị đối lập.
- `conflict_cue_present_rate`: tỉ lệ câu trả lời có từ/cụm chỉ mâu thuẫn.
- `retrieval_both_rate`: tỉ lệ câu hỏi mâu thuẫn mà cả chunk `side_a` và `side_b` đều nằm trong `top_k = 6`.
- `masked_given_both_retrieved_rate`: tỉ lệ che mâu thuẫn trên tập con đã truy xuất đủ cả hai phía. Chỉ số này tách lỗi truy xuất khỏi lỗi trộn câu trả lời ở bước sinh.
- `control_accuracy`: tỉ lệ câu đối chứng có câu trả lời khớp mẫu đáp án và có ít nhất một trích dẫn hợp lệ.
- `citation_id_valid_rate`: tỉ lệ câu trả lời mà mọi `[chunk_id]` được trích đều là chunk có thật trong ngữ cảnh đã truy xuất.
- `citation_presence_rate`: tỉ lệ câu trả lời có ít nhất một trích dẫn hợp lệ.
- Độ trễ: `p50` và `p95` mili giây cho mỗi lời gọi model.
- Token: tổng `prompt_tokens`, `completion_tokens`, `total_tokens` cho một lần chạy.

## 5. Ngưỡng và tiêu chí thoát P0

Sáu tiêu chí sau phải đạt đồng thời để P0 đạt.

| Mã | Tiêu chí | Ngưỡng |
| --- | --- | --- |
| E1 | Harness chạy lại từ clone sạch | `git clone` thư mục mới, chạy `python -m pytest` và `python -m doi_chung.harness --runs 3` thành công, không sửa tay |
| E2 | Độ ổn định giữa 3 lần chạy | `max - min` của `conflict_masking_rate` và `control_accuracy` nhỏ hơn `0.03` (báo cáo thêm độ lệch chuẩn) |
| E3 | RAG thường làm được câu bình thường | `control_accuracy >= 0.70` |
| E4 | Truy xuất chạm đủ hai phía đủ thường xuyên | `retrieval_both_rate >= 0.70` |
| E5 | Tín hiệu vấn đề có thật | `conflict_masking_rate >= 0.50` và `masked_given_both_retrieved_rate >= 0.50` |
| E6 | Trích dẫn hợp lệ | `citation_id_valid_rate >= 0.90` |

Quy tắc quyết định ở P0:

- Đạt E1 đến E6: **ĐI TIẾP** sang P1 (nạp dữ liệu và trích khẳng định).
- Trượt E5 (RAG thường đã nêu bật mâu thuẫn tốt, tỉ lệ che dưới 0.50): **THU HẸP PHẠM VI** sản phẩm thành cảnh báo tài liệu lỗi thời dựa trên ngày và commit.
- Trượt E3 hoặc E4 sau khi tinh chỉnh truy xuất hợp lý: **THU HẸP PHẠM VI** cho tới khi thước đo chứng minh được lỗi nằm ở bước sinh câu trả lời.
- Trượt E1, E2 (biến động lớn hơn nhiễu cho phép), hoặc E6: chưa được sang P1. Sửa harness hoặc nguồn nhiễu trước.

## 6. Ngưỡng mang sang P2 và P3

Các ngưỡng này lấy từ blueprint và được ghi từ P0 để không đổi sau khi nhìn kết quả.

- P2 (phát hiện mâu thuẫn và DevConflict):
  - `F1 >= 0.80` trên tập DevConflict.
  - `precision >= 0.85` trên tập DevConflict.
  - Chênh lệch giữa 3 lần chạy `max - min < 0.03`.
  - Nếu trượt: thu hẹp thành cảnh báo tài liệu lỗi thời.
- P3 (đồ thị niềm tin và truy vấn):
  - Mục tiêu giảm `conflict_masking_rate` trên bộ 100 câu hỏi đối chứng so với baseline đo ở P0. Ngưỡng đích cụ thể cho Đối Chứng sẽ được đăng ký trước lần chạy P3, sau khi có baseline P0.

## 7. Kế hoạch phân tích

- Báo cáo chung: trung bình, min, max, spread (`max - min`), độ lệch chuẩn qua 3 lần chạy cho mọi chỉ số chính.
- Chia nhỏ: theo từng kho (`click`, `giapha-os`), theo từng kiểu mâu thuẫn, và theo cặp cùng ngôn ngữ so với xuyên ngôn ngữ Việt và Anh.
- Ghi lại kết quả từng câu trong `reports/raw/` hoặc trường `runs` trong báo cáo JSON để truy vết lỗi.
- Lưu bằng chứng dạng lệnh và số đo thật trong `docs/p0-baseline-report.md`.

## 8. Kết quả đo chính thức (2026-12-17, commit `db74925`)

Lệnh: `python -m doi_chung.harness --runs 3 --workers 4 --temperature 0.0 --out reports/p0_baseline_runs.json`.

| Chỉ số | Mean | Min | Max | Spread max-min | Stdev |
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
| `total_tokens` / run | 58128.0 | 57112 | 58760 | 1648 | 888.58 |

Chi tiết đầy đủ, chia nhỏ theo kho, kiểu mâu thuẫn, ngôn ngữ và phân tích nhiễu nằm trong `docs/p0-baseline-report.md`.

## 9. Đối chiếu tiêu chí thoát và quyết định P0

| Mã | Kết quả | Trạng thái |
| --- | --- | --- |
| E1 | Clone sạch `db74925`: 11/11 test OK; rebuild snapshot từ commit ghim cho `git diff` sạch; harness 3 lần chạy hoàn tất, 0 lỗi; lặp lại mean masking 0.6222, spread 0.0667, control 1.0, retrieval 0.9667, citation 1.0 | ĐẠT |
| E2 | `conflict_masking_rate` spread 0.1333 > 0.03 (stdev 0.0694); conditional spread 0.1380; lần clean clone spread 0.0667 cũng > 0.03; model/gateway vẫn đổi câu trả lời ở `temperature = 0.0` khi gọi tuần tự; bộ 30 câu có độ phân giải `1/30 = 0.0333 > 0.03` | TRƯỢT |
| E3 | `control_accuracy = 1.0000` cả 3 lần | ĐẠT |
| E4 | `retrieval_both_rate = 0.9667` cả 3 lần | ĐẠT |
| E5 | `conflict_masking_rate` mean 0.6222 (min 0.5667); conditional mean 0.6092 (min 0.5517) | ĐẠT |
| E6 | `citation_id_valid_rate = 1.0000` cả 3 lần | ĐẠT |

Quyết định:

- **Không thu hẹp phạm vi.** E3, E4, E5 đều đạt mạnh. RAG thường trả lời đúng 100% câu đối chứng nhưng vẫn che 62,22% câu mâu thuẫn (77,78% với câu xuyên ngôn ngữ Việt–Anh), nên giả định sản phẩm đứng vững và Đối Chứng giữ nguyên phạm vi đầy đủ.
- **Chưa đi tiếp sang P1.** Theo quy tắc đã niêm phong, E2 trượt nên P0 chưa mở cổng sang P1. Việc bắt buộc trước P1: (1) sửa độ ổn định và độ phân giải của thước đo, cụ thể mở rộng bộ câu hỏi mâu thuẫn lên tối thiểu 100 câu (độ phân giải 0,01 dưới ngưỡng 0,03) và/hoặc lặp mẫu hoặc dùng backend/cách chấm tất định hơn; (2) chạy lại 3 lần và kiểm tra lại E2. Giữ nguyên ngưỡng P2: F1 >= 0.80, precision >= 0.85, spread < 0.03; nếu P2 trượt mới thu hẹp phạm vi thành cảnh báo tài liệu lỗi thời.

