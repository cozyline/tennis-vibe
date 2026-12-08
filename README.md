# Tennis Vibe

App quản lý **nhiều hội tennis** trên trình duyệt và điện thoại (PWA). Mỗi hội có link riêng `?hoi=mã-hội` và dữ liệu riêng trong Firebase. Có hai gói, **Free** và **Trả phí**, do chủ Tennis Vibe duyệt và quản lý.

- App: https://cozyline.github.io/tennis-vibe/
- Cài đặt và vận hành: [HUONG-DAN.md](HUONG-DAN.md)
- Nguồn gốc: nhân bản từ **Tennis Group** (app riêng của một hội), thêm phần nhiều hội. Chỉ dùng Firebase.

## Tính năng
| Nhóm | Nội dung |
|---|---|
| **Trang Tennis Vibe** | Giới thiệu, hai gói **Free** / **Trả phí** với nút đăng ký, trạng thái yêu cầu của mình, "Hội của bạn" (các hội đã mở trên máy) |
| **Đăng ký hội** | Đăng nhập Google/email → tên hội, khu vực, Zalo, số người dự kiến, gói → chờ duyệt |
| **Quản lý Tennis Vibe** (chủ nền tảng) | Duyệt / từ chối hội (gợi ý mã hội từ tên), tin Zalo gửi chủ hội; yêu cầu nâng cấp; danh sách hội, gói, hạn trả phí, khoá/mở; cài đặt giá, giới hạn Free, tài khoản nhận tiền |
| **Gói của hội** | Free: giới hạn số thành viên đang sinh hoạt (mặc định 20, chỉnh được); Trả phí: không giới hạn. ⚙︎ Cài đặt hiện gói, mã hội, nút Nâng cấp / Gia hạn kèm nội dung chuyển khoản |
| **Trong mỗi hội** | Như Tennis Group: Trang chủ · Giới thiệu · Điều lệ · Quỹ · Cài app; thành viên số N, số hội viên cố định mong muốn, thêm suất, lịch chơi, chia trận, xếp hạng, tournament, quỹ, nhắc phí, gia nhập + duyệt |

## Dữ liệu (Firestore)
```
platform/owner            chủ Tennis Vibe (nhận một lần)
platform/info             freeMax, price, bank, bankOwner, zalo
clubReqs/{uid}            yêu cầu tạo hội (pending / approved / rejected)
upReqs/{mã hội}           yêu cầu nâng cấp bản Trả phí
clubs/{mã hội}            name, plan (free/pro), status (active/locked), owner, paidUntil, …
clubs/{mã hội}/…          dữ liệu của hội: members, sessions, rsvp, matches, moneys, dues, …,
                          club/info, club/owner, admins, editors, requests, contacts, joins, jvotes
```
Quy tắc bảo mật ở [`firestore.rules`](firestore.rules):
- Mỗi hội chỉ thành viên được ghi của **chính hội đó** mới sửa được.
- Hội bị khoá thì không ai ghi được.
- Chủ hội không tự đổi được gói.
- Chủ nền tảng không đọc được SĐT của các hội.

## Kiểm thử
Cần Java (máy giả lập Firebase) và `npm install`.
- `npm run test:rules`: 54 trường hợp quy tắc bảo mật, gồm cách ly giữa các hội, khoá hội và nâng cấp.
- `npm run test:web`: chạy toàn bộ quy trình trên trình duyệt: đăng ký → duyệt → nhập dữ liệu → giới hạn Free → nâng cấp → thành viên → khoá/mở hội.
