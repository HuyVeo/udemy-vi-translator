# Udemy Dịch Tiếng Việt (eJOY-style)

Extension Chrome giúp dịch phụ đề Udemy sang tiếng Việt, hiển thị **song ngữ**
(Anh – Việt), **click từng từ để tra nghĩa**, nghe phát âm và lưu sổ từ vựng.

## Tính năng

- 🇻🇳 Phụ đề song ngữ tự động (English + bản dịch ngay bên dưới).
- 👆 Click vào bất kỳ từ tiếng Anh nào → hiện tooltip nghĩa tiếng Việt.
- 🔊 Nghe phát âm từ vừa click.
- 💾 Lưu từ vào "Sổ từ vựng", xuất ra CSV để ôn (import vào Anki/Quizlet được).
- ⚙️ Đổi ngôn ngữ đích, cỡ chữ, bật/tắt phụ đề gốc trong popup.
- Dịch qua Google Translate (miễn phí, **không cần API key**).

## Cách cài đặt (chế độ Developer)

1. Mở Chrome → vào địa chỉ: `chrome://extensions`
2. Bật **Developer mode** (góc trên bên phải).
3. Bấm **Load unpacked** → chọn thư mục `udemy-vi-translator`.
4. Extension xuất hiện trên thanh công cụ. Ghim lại cho tiện.

## Cách dùng

1. Mở một bài học trên Udemy (`https://www.udemy.com/...`).
2. Trong trình phát video, bấm nút **CC** để bật phụ đề (tiếng Anh).
3. Phụ đề tiếng Việt sẽ tự hiện bên dưới.
4. Click vào từ tiếng Anh bất kỳ để tra nghĩa / lưu từ.
5. Bấm icon extension để mở **popup** chỉnh cài đặt và xem sổ từ vựng.

## Lưu ý

- Bản dịch dùng endpoint công khai của Google Translate, có thể bị giới hạn nếu
  dùng quá nhiều trong thời gian ngắn — chờ chút rồi thử lại.
- Udemy đổi giao diện theo thời gian. Nếu phụ đề không hiện, class CSS có thể đã
  đổi — sửa biến `CUE_SELECTOR` / `CONTAINER_SELECTOR` trong `content.js`.
- Nếu khung phụ đề bị lệch vị trí, chỉnh lại trong `styles.css` (`.udemy-vi-box`).
