# Kiểm tra Hepi Daily

- Vite production build, 14 kiểm thử client (autosave/conflict, palette, thống kê, thư viện); backend Daily chạy với MongoDB replica set tạm và Cloudinary adapter giả.
- E2E Chromium thực: đăng ký, tự lưu, lịch, tìm kiếm, lọc/sắp xếp, mood, ảnh riêng, thống kê và gallery, xung đột 409, backup/restore, xóa/khôi phục, owner isolation với hai tài khoản tổng hợp.
- 160 tổ hợp mobile 4 style × sáng/tối × 320/360/390/412 × 5 màn; kiểm tra overflow, lỗi JS, nav và safe-area. 80 lượt kiểm riêng thống kê/ảnh gồm desktop 1440.
- Mô phỏng bàn phím và safe insets, không phải thiết bị Android/iOS thật.
- Cloudinary production, hosting thật và PWA trên thiết bị thật chưa được kiểm thử vì chưa nhập credential hoặc deploy.
- 96 tổ hợp chữ 200%; 200 lượt kiểm theme với 320/360/390/412/1440 và gallery ảnh mẫu. Danh sách 45 mục chỉ render 40 ban đầu, mở thêm và lọc tìm kiếm đã thử thành công.
- UI revision after demo feedback: 200 route/theme/viewport checks, 80 follow-up Recent/Calendar checks after full-width hero fix, 32 Recent 200% font reflows; no horizontal overflow or JS errors. Distinct notebook/taped slips/Bento panels/folded strips, prominent today/date/mood card, narrative previews, same logic and navigation. 14/14 unit tests and final production build passed.
