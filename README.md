# Đấu Trường Vĩ Mô

Web game nhiều người chơi theo hình thức đấu giá case và phân bổ vốn, dựa trên nội dung bài trình bày ECO205 về thị trường tiền tệ, lãi suất, chính sách tiền tệ và tài khóa, tổng cầu, số nhân chi tiêu, lấn át đầu tư, độ trễ chính sách và bộ ổn định tự động.

## Chạy game

1. Cài Node.js 18 trở lên.
2. Mở terminal tại thư mục dự án và chạy `npm start`.
3. Mở `http://localhost:3000`; người tạo phòng gửi **mã phòng chung** cho mọi người.
4. Người chơi nhập mã, tên và tự chọn một trong 8 đội. Nhiều thành viên có thể vào cùng một đội; cả đội chia sẻ ví và tiến độ.
5. Quản trò bắt đầu khi cả 8 đội có ít nhất một thành viên.

Để chơi qua mạng, máy chủ cần chạy trên máy mà các thành viên có thể truy cập; cùng Wi-Fi thì dùng địa chỉ IP LAN của máy chủ. Dữ liệu phòng được giữ trong bộ nhớ, nên khởi động lại máy chủ sẽ xóa phòng.

## Triển khai lên Render

Tệp `render.yaml` đã cấu hình web service miễn phí ở Singapore. Đưa mã nguồn lên một Git repository mà Render có thể đọc, kết nối repository với Render, rồi tạo Blueprint từ `render.yaml`. Web service sẽ công khai trên Internet; chỉ chia sẻ mã phòng với người chơi dự định tham gia. Dùng biệt danh thay cho tên thật. Gói miễn phí có thể ngủ khi không dùng, và các phòng đang chạy sẽ mất nếu máy chủ khởi động lại.

## Vòng chơi

1. Mỗi đội nhận một ngân quỹ ngẫu nhiên khác nhau. Tám case được đấu giá **công khai, tăng giá từng bước 10 tỷ**. Nội dung, độ khó và thưởng case được giấu tới khi phân xong. Tiền trúng giá được trừ khi quản trò chốt lô.
2. Các thành viên trong đội cùng mua dữ kiện bằng ví chung, nộp lời giải và nhận vốn thưởng theo case khi được quản trò duyệt.
3. Bảy vật phẩm đặc biệt được đấu giá công khai nhưng giấu hiệu ứng tới khi chốt đủ bảy lô. Đội cần có ít nhất 100 tỷ để tham gia.
4. Hiệu ứng được mở và thực hiện lần lượt. Sau cùng công khai bảng tài sản; nhiều tiền nhất thắng.

Số dư cá nhân của đội không hiển thị cho các đội khác. Chỉ thành viên cùng đội và quản trò thấy số tiền đó. Game chạy bằng Node.js thuần, không cần cài thư viện ngoài.
