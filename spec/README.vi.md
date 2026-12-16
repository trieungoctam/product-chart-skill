# Product chart spec 1.0

[English](README.md) | **Tiếng Việt**

Một định dạng JSON mở, có phiên bản, để mô tả dashboard phân tích sản phẩm: phần cài đặt trang và
danh sách chart, mỗi chart kèm dữ liệu. Agent hay công cụ nào cũng có thể viết một file theo định
dạng này, và công cụ nào đọc được định dạng sẽ vẽ ra cùng một dashboard. product-chart-skill đọc nó
để dựng file HTML hoặc component React, skill `metric-insights` đọc và ghi nó.

- Schema (JSON Schema 2020-12): [`v1/product-chart-spec.schema.json`](v1/product-chart-spec.schema.json)
- URL của schema: `https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json`
- Các trường dữ liệu của từng chart: [`v1/charts.md`](v1/charts.md) (tiếng Anh)
- Giấy phép MIT như cả repo, ai cũng được dùng và tự viết công cụ theo spec.

## File nhỏ nhất

```json
{
  "$schema": "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json",
  "specVersion": "1.0",
  "title": "Báo cáo tuần",
  "lang": "vi",
  "charts": [
    {"chart": "funnel", "span": 12, "title": "Từ đăng ký tới mua",
     "data": {"steps": [{"name": "Đăng ký", "count": 6120}, {"name": "Mua", "count": 402}]}}
  ]
}
```

## Trang

| Trường | Kiểu | Bắt buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `charts` | danh sách chart | có | Các chart theo thứ tự đọc, trên lưới 12 cột. Ít nhất một chart. |
| `specVersion` | chuỗi | không | Phiên bản spec của file, `"1.0"`. Nên ghi. |
| `$schema` | chuỗi | không | URL schema ở trên, để trình soạn thảo gợi ý và báo lỗi. |
| `title`, `subtitle` | chuỗi | không | Tiêu đề trang và dòng dưới tiêu đề. |
| `lang` | `"en"` hoặc `"vi"` | không | Ngôn ngữ nhãn, cách viết số và ngày. Mặc định `"en"`. |
| `theme` | `"auto"`, `"light"`, `"dark"` | không | Mặc định `"auto"`. |
| `x-…` | tuỳ ý | không | Trường riêng của bạn, công cụ đọc sẽ bỏ qua. |

Trường nào khác đều bị báo lỗi, nên gõ nhầm `"chart"` thay cho `"charts"` sẽ bị phát hiện.

## Một chart

| Trường | Kiểu | Bắt buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `chart` | một trong 54 tên | có | Xem [`v1/charts.md`](v1/charts.md). |
| `data` | tuỳ chart | không | Dữ liệu. Bỏ trống thì vẽ dữ liệu mẫu có sẵn. |
| `data_file` | chuỗi | không | File JSON chứa dữ liệu, đường dẫn tính từ file spec. Dùng thay cho `data`, không dùng cả hai. |
| `span` | 3, 4, 5, 6, 7, 8 hoặc 12 | không | Số cột trên lưới. Mặc định 6. |
| `title`, `question` | chuỗi | không | Tiêu đề chart và câu hỏi chart trả lời. |
| `height` | số ≥ 80 | không | Chiều cao vùng vẽ (px). |
| `compare` | true/false | không | Bật hoặc tắt so sánh với kỳ trước. |
| `note` | chuỗi hoặc `false` | không | Chú thích dưới chart, `false` để ẩn. |
| `x-…` | tuỳ ý | không | Trường riêng, ví dụ câu truy vấn tạo ra dữ liệu. |

## Dữ liệu

- Trường bắt buộc là trường mà thiếu nó chart không vẽ được. Danh sách này có được bằng cách bỏ
  từng trường khỏi dữ liệu mẫu rồi vẽ thử (`tools/schema/probe_required.mjs`).
- Số là số JSON, không phải chuỗi đã định dạng. Bản 1 không nhận `null` trong danh sách số: bỏ điểm đó đi.
- Ngày là chuỗi `"YYYY-MM-DD"`. Giá trị kỳ trước (`previous`, `prev`) và màu (`ci`) đều không bắt buộc.
- Trường thừa trong dữ liệu được chấp nhận và bỏ qua.

## Kiểm tra file

- Dòng lệnh, chỉ cần Python 3: `python3 skills/product-charts/scripts/validate_spec.py spec.json`.
- `build_html.py` kiểm tra như vậy trước khi dựng và không ghi file nếu spec sai.
- Trong trình duyệt và React: `ProductCharts.validate("funnel", data)`; `mount()` cảnh báo trong console khi dữ liệu sai.
- Bất kỳ trình kiểm tra JSON Schema 2020-12 nào. CI của repo chạy schema qua thư viện `jsonschema` của Python.

## Phiên bản

- Bản phụ (1.1, 1.2…) chỉ thêm: chart mới, trường tuỳ chọn mới. File hợp lệ ở 1.0 vẫn hợp lệ ở mọi bản 1.x.
- Thay đổi có thể làm hỏng file đang hợp lệ (bỏ hay đổi tên trường, thêm trường bắt buộc) phải lên 2.0, đặt ở `spec/v2/`.
- Trường bắt đầu bằng `x-` không bao giờ được spec dùng, nên an toàn để mở rộng.
