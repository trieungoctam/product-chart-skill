# Dashboard tự cập nhật

Biến một dashboard của product-chart-skill thành trang tự làm mới mỗi ngày, ngay trong repository
GitHub của bạn. GitHub Actions chạy theo lịch, GitHub Pages hoặc Cloudflare Pages đăng trang. Không
có server nào phải chạy và không có dịch vụ trung gian nào của dự án.

```
mỗi ngày (GitHub Actions) -> bước lấy dữ liệu ghi data/*.json -> một trang HTML -> GitHub Pages hoặc Cloudflare Pages
```

Bạn có:

- Một trang gồm các chart của bạn, dòng "Cập nhật <giờ>" dưới tiêu đề, xem tốt trên điện thoại.
- Thẻ "Điều gì thay đổi và vì sao" ở đầu trang (từ skill metric-insights): ngày bất thường, thay
  đổi lớn và chỉ số con gây ra chúng.
- Bản tóm tắt hằng tuần của các phát hiện đó trên trang của lần chạy; có thể bật thêm để đăng
  thành issue trên GitHub.
- Lần chạy báo lỗi thay vì đăng số cũ khi dữ liệu ngừng về.

Demo chạy thật: [trieungoctam.github.io/product-chart-skill](https://trieungoctam.github.io/product-chart-skill/), dựng
từ [`examples/scheduled-dashboard`](../examples/scheduled-dashboard/spec.json) với dữ liệu mẫu (nhãn tiếng Anh). Vì là dữ liệu mẫu nên
demo được tạo với `--no-schedule` và chỉ dựng lại khi ví dụ thay đổi.

## Cài bằng agent

Dán đoạn dưới vào Claude Code, Codex, Cursor hoặc agent khác, mở trong repository của bạn, rồi điền
phần trong ngoặc vuông:

```text
Dựng giúp tôi một dashboard tự cập nhật trong repository này bằng skill scheduled-dashboard của
https://github.com/trieungoctam/product-chart-skill (giấy phép MIT). Nếu chưa cài bộ skill, hãy cài
trước theo phần Install trong README của repo đó.
- Đăng trang lên: [GitHub Pages (công khai) | Cloudflare Pages (có thể giữ riêng tư)]
- Dữ liệu lấy từ: [bảng Postgres / BigQuery / API của công cụ analytics / file CSV], [tên bảng hoặc endpoint]
- Các chỉ số và câu hỏi tôi quan tâm: [...]
- Múi giờ: [Asia/Ho_Chi_Minh], ngôn ngữ: [vi | en], làm mới: [mỗi ngày lúc 7:00]
Không ghi mật khẩu hay token vào file: hãy cho tôi biết cần thêm repository secret nào. Dựng thử
trang trên máy và cho tôi xem mọi chart đều vẽ được. Sau đó liệt kê các thiết lập tôi cần đổi trên
GitHub hoặc Cloudflare, đừng tự đổi.
```

Agent sẽ viết `dashboard/spec.json`, `dashboard/fetch.py` và `.github/workflows/dashboard.yml`, sửa
bước lấy dữ liệu để đọc nguồn của bạn, rồi dựng thử trang một lần trên máy.

## Cài tay

Cần Python 3.9 trở lên và git.

1. Lấy bộ skill và ghi các file khởi đầu vào repository của bạn:

   ```bash
   git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git /tmp/pcs
   cd duong/dan/toi/repo-cua-ban
   python3 /tmp/pcs/skills/scheduled-dashboard/scripts/init.py --lang vi --tz Asia/Ho_Chi_Minh
   ```

   Thêm `--host cloudflare --project ten-dashboard` để dùng Cloudflare Pages, `--cron "0 23 * * *"`
   để đổi giờ chạy (cron tính theo giờ UTC; 23:00 UTC là 6:00 sáng ở Việt Nam),
   `--no-schedule` để chỉ dựng lại khi push hoặc bấm Run workflow.

2. Chạy thử. Bước lấy dữ liệu mẫu tự sinh số, nên chạy được ngay khi chưa nối gì:

   ```bash
   cd dashboard
   python3 fetch.py
   python3 /tmp/pcs/skills/scheduled-dashboard/scripts/refresh.py spec.json --out _site --insights
   ```

   Mở `dashboard/_site/index.html`.

3. Nối dữ liệu thật: thay hàm `load_daily()` trong `dashboard/fetch.py` bằng truy vấn của bạn.
   [Skill](../skills/scheduled-dashboard/SKILL.md#data-step-recipes) có mẫu cho Postgres, BigQuery,
   API qua HTTP và file CSV. Mật khẩu và token để trong repository secret (Settings > Secrets and
   variables > Actions) rồi truyền vào bước "Fetch data" của workflow.

4. Commit và push `dashboard/` cùng `.github/workflows/dashboard.yml`.

5. Bật phần đăng trang:
   - GitHub Pages: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
   - Cloudflare Pages: thêm hai secret `CLOUDFLARE_API_TOKEN` (API token có quyền "Cloudflare Pages:
     Edit") và `CLOUDFLARE_ACCOUNT_ID`. Lần chạy đầu tự tạo project.

6. Vào tab Actions > **Dashboard** > **Run workflow**. Chạy xong, địa chỉ trang hiện trên lần chạy
   (`https://<user>.github.io/<repo>/` hoặc `https://<project>.pages.dev`). Từ đó nó tự chạy theo lịch.

Khi chưa làm bước 5, mỗi lần chạy vẫn dựng trang và đính kèm vào lần chạy để tải về.

## Ai xem được

Trang chứa toàn bộ số liệu bên trong. Ai mở được trang là đọc được hết.

- Trang GitHub Pages là công khai, kể cả khi repository riêng tư (chỉ GitHub Enterprise Cloud có
  Pages riêng tư). Chỉ nên dùng cho dữ liệu công khai hoặc dữ liệu mẫu.
- Với số liệu kinh doanh, dùng Cloudflare Pages và đặt project sau Cloudflare Access để người xem
  phải đăng nhập (ví dụ bằng email công ty) mới thấy.

## Chi phí

- GitHub Actions miễn phí cho repository công khai. Repository riêng tư dùng số phút Actions miễn
  phí hằng tháng của tài khoản; một lần chạy dashboard mẫu mất khoảng một phút.
- GitHub Pages và gói miễn phí của Cloudflare Pages không tốn tiền cho một trang như thế này.

## Khi có lỗi

- **Lần chạy lỗi ở bước "Build the page" với "data is older than allowed"**: bước lấy dữ liệu trả
  về số cũ. Trang tốt gần nhất vẫn còn. Sửa truy vấn rồi bấm Run workflow.
- **Lỗi "spec does not match"**: thông báo nêu rõ chart và trường bị sai. Sửa `spec.json` hoặc
  bước lấy dữ liệu.
- **Lần chạy báo "Page built, not published"**: bước 5 chưa làm.
- **Lịch ngừng chạy**: với repository công khai, GitHub tạm dừng lịch sau 60 ngày không có commit.
  Mở tab Actions và bật lại workflow.
- **Chạy trễ vài phút**: GitHub có thể bắt đầu lần chạy theo lịch muộn hơn giờ đặt vài phút.
