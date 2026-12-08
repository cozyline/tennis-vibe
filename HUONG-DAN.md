# Tennis Vibe – hướng dẫn cài đặt và vận hành

Tennis Vibe là **một app dùng chung cho nhiều hội tennis**. Mỗi hội có:
- **link riêng**: `https://cozyline.github.io/tennis-vibe/?hoi=mã-hội`;
- **dữ liệu riêng**: hội này không xem hay sửa được dữ liệu của hội khác;
- **chủ hội và quản trị riêng**.

Người vận hành (**chủ Tennis Vibe**) duyệt hội mới, đổi gói **Free / Trả phí**, khoá hoặc mở hội.

Dự án này tách hẳn khỏi **Tennis Group** (app riêng của hội mình). Hai app dùng hai dự án Firebase khác nhau.

## 0. Bật GitHub Pages
1. Repo `tennis-vibe` → **Settings → General → Danger Zone → Change visibility → Make public**.
   - Công khai chỉ là mã nguồn. Dữ liệu các hội nằm trong Firebase.
2. **Settings → Pages**: ở **Source** chọn **Deploy from a branch**, nhánh **main**, thư mục **/ (root)**, rồi bấm **Save**.

## 1. Tạo dự án Firebase mới
1. Vào https://console.firebase.google.com, bấm **Create a project** và đặt tên `tennis-vibe`.
2. Tắt Google Analytics, rồi bấm **Create**.

## 2. Bật kho dữ liệu (Firestore)
1. **Build → Firestore Database → Create database**.
2. Chọn vị trí **asia-southeast1 (Singapore)**, chọn **Start in production mode**, rồi bấm **Create**.
3. Mở tab **Rules**. Xoá hết, dán **toàn bộ** file [`firestore.rules`](firestore.rules) vào, rồi bấm **Publish**.

## 3. Bật đăng nhập
1. **Build → Authentication → Get started**.
2. Trong tab **Sign-in method**:
   - bật **Google**;
   - bật **Email/Password** và tick **Email link (passwordless sign-in)**.
3. Tab **Settings → Authorized domains**: bấm **Add domain**, nhập `cozyline.github.io`.

## 4. Lấy cấu hình web
1. Bấm ⚙ → **Project settings → Your apps**, bấm biểu tượng **</>**.
2. Đặt tên `Tennis Vibe web`, rồi bấm **Register app**.
3. Sao chép đoạn `firebaseConfig = { … }` và gửi cho Claude.
   - Hoặc tự sửa file [`firebase-config.js`](firebase-config.js) thành `window.FIREBASE_CONFIG = { apiKey: "...", ... };`.

## 5. Nhận quyền chủ Tennis Vibe (làm ngay, chỉ một lần)
1. Mở https://cozyline.github.io/tennis-vibe/.
2. Bấm **👤 → Đăng nhập Google**, rồi bấm **Nhận quyền chủ Tennis Vibe**.
   - Người bấm đầu tiên là chủ, nên anh/chị làm ngay sau khi cài xong.
3. Trong **Quản lý Tennis Vibe → Cài đặt → Sửa cài đặt**, điền:
   - số thành viên tối đa của bản Free (mặc định 20);
   - giá bản Trả phí;
   - tài khoản ngân hàng nhận tiền;
   - Zalo hỗ trợ.

## Vận hành hằng ngày
| Việc | Cách làm |
|---|---|
| **Hội mới đăng ký** | Người muốn lập hội mở trang Tennis Vibe và bấm **Bắt đầu bản Free** hoặc **Đăng ký bản Trả phí**. Họ đăng nhập Google rồi điền tên hội, khu vực, Zalo. |
| **Duyệt hội** | Tab **Yêu cầu → Duyệt**. Kiểm tra **mã hội** (dùng trong link), chọn gói, rồi bấm **Tạo hội**. App soạn sẵn tin Zalo có link hội để gửi cho chủ hội. |
| **Từ chối** | **Từ chối** và ghi lý do. Người đăng ký thấy lý do và có thể gửi lại. |
| **Nâng cấp / gia hạn** | Chủ hội bấm **⚙︎ → Nâng cấp** (hoặc **Gia hạn**): app hiện giá, tài khoản và nội dung chuyển khoản `TENNISVIBE MÃ-HỘI`, chủ hội bấm **Gửi yêu cầu nâng cấp**. Khi anh/chị nhận được tiền: tab **Yêu cầu → Nâng cấp**. App tự đặt hạn thêm 1 tháng (sửa được), bấm **Lưu**. |
| **Hết hạn** | Danh sách **Các hội** đánh dấu **(hết hạn)**. Chủ hội cũng thấy nhắc **Gia hạn**. Muốn hạ xuống Free thì **Sửa → Gói: Free**. |
| **Khoá / mở hội** | **Các hội → Sửa → Trạng thái: Tạm khoá**. Hội vẫn xem được nhưng không ai ghi được. Chọn **Đang hoạt động** để mở lại. |

**Bản Free và bản Trả phí:**
- Bản Free đủ tính năng nhưng giới hạn số thành viên đang sinh hoạt. Vượt giới hạn thì app chặn thêm người và mời nâng cấp.
- Bản Trả phí không giới hạn.

**Quyền riêng tư:** chủ Tennis Vibe **không** đọc được số điện thoại hay đơn gia nhập của các hội. Chỉ thành viên được ghi của chính hội đó mới đọc được.

## Trong mỗi hội (giống Tennis Group)
- **Chủ hội** là tài khoản đã đăng ký hội. Chủ hội vào **👤** để:
  - cấp quyền ghi cho thành viên;
  - chỉ định quản trị;
  - thu hồi quyền.
- **Thành viên** mở link hội, bấm **👤 → Đăng nhập**, chọn số thứ tự, rồi bấm **Xin quyền ghi dữ liệu**.
- **Người mới** điền form **Thành viên mới**. Khi Chủ tịch duyệt đơn, tài khoản của họ tự có quyền.
- **Chuyển dữ liệu từ Tennis Group:** ở Tennis Group bấm **⚙︎ → Xuất toàn bộ dữ liệu**. Ở hội trên Tennis Vibe bấm **⚙︎ → Nhập dữ liệu**, dán vào, rồi bấm **Nhập**.
- **Cài lên điện thoại:** nút **📲 Cài app**. App đã cài sẽ tự mở hội gần nhất.

## Hạn mức Firebase
Gói miễn phí (Spark) cho mỗi ngày 50.000 lượt đọc và 20.000 lượt ghi, đủ cho khoảng 10–20 hội nhỏ.

Khi đông hơn, chuyển sang gói **Blaze** (trả theo dùng). Chi phí khoảng vài trăm nghìn đồng/tháng cho vài chục hội. Nên đặt **cảnh báo ngân sách** trong Google Cloud.
