# Hepi Daily

Nhật ký cá nhân trong hệ Hepi: viết tự do theo ngày, lịch, tâm trạng và ảnh. Không có mạng xã hội, không yêu cầu liên kết Google.

## Tính năng
- Một mục nhật ký mỗi ngày theo ngày địa phương, mood, nhãn, ảnh, tìm kiếm tiếng Việt, timeline và lịch.
- Thống kê theo tháng/năm/toàn bộ: số ngày, tần suất tâm trạng, icon phổ biến và số ảnh. Thư viện chỉ hiển thị ảnh đính kèm nhật ký của tài khoản.
- Bốn phong cách Sketch Atelier, Washi Desk, Bento Studio và Origami Fold; sáng/tối/theo thiết bị, tám preset và tối đa bốn màu tùy chỉnh, ưu tiên mobile.
- Tự lưu, kiểm tra xung đột, lưu trữ, thùng rác, backup và khôi phục. Nhật ký viết/ảnh, không có bộ vẽ riêng.

## Chạy thử
Backend dùng chung trong [Hepi Note](https://github.com/binio152/hepi-note), không cần deploy backend thứ hai. Khởi động server chung theo README Hepi Note trước, rồi chạy Node.js 24+:

```bash
npm run setup
npm run dev
```

Daily frontend mặc định http://localhost:5174; Vite proxy `/api/*` đến `http://127.0.0.1:3001/api/daily/*`. Env `DAILY_API_TARGET` (tùy chọn) chỉ cần nếu backend local dùng cổng khác. `DAILY_CLIENT_ORIGIN` trên backend phải khớp origin frontend.

```bash
npm test
npm run build
```

## Deploy
Vercel project riêng cho Daily: root `client`, install `npm ci`, build `npm run build`, output `dist`. Thay placeholder backend URL trong `client/vercel.json` bằng Render URL dùng chung và giữ đường dẫn `/api/daily/:path*`. Toàn bộ env MongoDB, Cloudinary và origin cấu hình tại server của Hepi Note, xem [hướng dẫn deploy](https://github.com/binio152/hepi-note/blob/main/docs/DEPLOY.md). Không có secret trong frontend.

Dữ liệu Daily được cô lập tại `hepi_daily`; MongoDB giữ metadata, Cloudinary giữ ảnh riêng có xác thực. Không chia sẻ nội dung với Note. Hai app có tài khoản riêng. Backup JSON chứa dữ liệu riêng tư, cần cất an toàn.
