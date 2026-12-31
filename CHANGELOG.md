# Nhật ký thay đổi

## v114 — 31/12/2026

- **Header mừng Tết Đinh Mùi 2027**: cành đào bên trái, cành mai bên phải, vài cánh hoa rơi ở hai mép; Công an hiệu, tên ứng dụng và chiều cao header giữ nguyên.
  - Dòng dưới tên ứng dụng: "Mừng xuân Đinh Mùi 2027"; từ mùng 1 (06/02/2027) là "Chúc mừng năm mới Đinh Mùi 2027"; hết mùng 10 (15/02/2027) tự trở về header cũ, không cần cập nhật.
  - Máy bật chế độ giảm chuyển động thì không có cánh hoa rơi. Hình nhúng sẵn, dùng được khi không có mạng.
- **Dòng thông báo chạy** đổi nội dung: đã cập nhật hai bộ luật 2026 tại Thư viện pháp luật; kết quả tra cứu chỉ mang tính tham khảo.
- Kết quả tính án không đổi.

## v113 — 30/12/2026

- **Thư viện pháp luật** (nút ở trang Tính án, menu bên trái trên máy tính), dùng được khi không có mạng:
  - Toàn văn Bộ luật Hình sự số 36/2026/QH16 (417 điều) và Bộ luật Tố tụng hình sự số 50/2026/QH16 (527 điều); Mục 4 Nghị định 170/2026/NĐ-CP và Phụ lục điều kiện xét giảm chuyển từ hai nút cũ vào đây.
  - Tìm theo số điều hoặc từ khóa, có dấu hay không dấu; xem theo chương, mục; chuyển điều trước, điều sau; ghim, sao chép, đổi cỡ chữ.
  - Mỗi điều có nhãn hiệu lực tính theo ngày xem, kể cả các điều của Bộ luật Tố tụng hình sự có ngày hiệu lực riêng (111, 112–117, 134).
- Văn bản nằm ở `src/luat/*.txt`, nén bằng `tools/nen-luat.mjs`; `build.mjs` kiểm tra bản nén khớp bản chữ trước khi ghép.
- Thư viện chỉ để tra cứu. Kết quả tính án không đổi.

## v112 — 24/12/2026

- Đổi tên dải giới thiệu cuối trang Tính án và tiêu đề popup thành **"Phiên bản offline trên máy tính"**.
- Kết quả tính án không đổi.

## v111 — 24/12/2026

- **Popup giới thiệu bản máy tính gọn lại**: bỏ khoảng trống thừa dưới nút "Đóng" trên iPhone có vạch gạt Home (52px xuống 20px), bỏ dấu × ở góc trên.
- Kết quả tính án không đổi.

## v110 — 24/12/2026

- **Giới thiệu bản dùng trên máy tính**: popup có 4 ảnh chụp bản máy tính (tên phạm nhân là tên giả), nội dung giới thiệu và nút liên hệ nhà phát triển (số Hotline ở chân trang).
  - Tự hiện một lần sau màn hình intro. Mỗi lần mở ứng dụng chỉ hiện một popup: máy mới thì lần đầu vẫn là "Chia sẻ ứng dụng".
  - Xem lại bằng dải giới thiệu ở cuối trang Tính án.
- Kết quả tính án không đổi.

## v109 — 22/12/2026

- **Thanh công cụ thấp lại còn 3/4**: 64px xuống 48px, điện thoại nằm ngang 52px xuống 39px; phần chừa cho vạch gạt Home của máy tai thỏ cũng lấy 3/4.
- **Mở khóa ngay khi nhập đúng mã PIN**, không cần bấm "Đồng ý".
  - Máy ghi thêm số chữ số của mã PIN (không ghi mã PIN). Nhập đủ số chữ số là kiểm tra; sai thì tính một lần sai như trước.
  - Khóa đặt từ bản trước: lần mở đầu tiên thử từng độ dài từ 4 chữ số, đúng thì mở và ghi lại số chữ số.
  - Vẫn giữ giới hạn sai 5 lần phải chờ 30 giây, kể cả khi xóa bớt, đóng popup hay tải lại trang để thử mã khác.
- Kết quả tính án không đổi.

## v108 — 22/12/2026

- Màn hình Kết quả mới, thanh công cụ 5 mục, trang Lịch mốc, dòng thời gian của đội, bảng xếp loại 8 quý, Giả định giảm án, Bàn làm việc trên máy tính.
- Kết quả tính án không đổi.

## v107 — 22/12/2026

- Danh sách đề nghị xét giảm không chọn được người hết án trước hoặc đúng ngày xét.

## v106 — 20/12/2026

- **Chân trang mới (phương án F): dải tối liền mạch**.
  - Tràn hết bề ngang, bo cong phía trên, đỏ rượu chuyển gần đen, điểm nhấn vàng.
  - Logo và tên ứng dụng, dòng "Phiên bản 2.8.6. Cập nhật 20/12/2026."
  - Chức năng chia 2 cột "Tiện ích" (Hướng dẫn sử dụng, Chia sẻ ứng dụng) và "Dữ liệu" (Bảo mật, Chia sẻ dữ liệu), biểu tượng nét mảnh thay emoji.
  - Hotline có nút "Gọi".
- **Căn cứ áp dụng**: thêm "Điều 134 Bộ luật Tố tụng hình sự 2015" lên đầu. Mỗi căn cứ một dòng, thẳng hàng theo lề trái. Dòng "Chỉ mang tính tham khảo…" căn giữa.
- **Thu gọn chiều cao chân trang**: dải tối chạy xuống dưới thanh điều hướng, nội dung kết thúc ngay trên thanh (cách 17px), không còn khoảng trống thừa.
- **Hướng dẫn sử dụng** bỏ các mục "Giới thiệu", "1. Cài đặt trên iPhone", "2. Cài đặt trên Android" vì đã có trong popup Chia sẻ ứng dụng.
  - Nội dung các mục này chuyển hẳn sang popup, ảnh không bị nhúng hai lần.
  - Các mục còn lại đánh số lại 1–11. Đầu trang Hướng dẫn có dòng chỉ sang "Chia sẻ ứng dụng" để xem cách cài đặt.
- Kết quả tính án không đổi.

## v105 — 20/12/2026

- **Popup "Chia sẻ ứng dụng"**: hiện ngay khi màn hình intro kết thúc, trước khi vào màn hình chính.
  - 3 trang **trượt ngang**: "Giới thiệu", "1. Cài đặt trên iPhone", "2. Cài đặt trên Android".
  - Chuyển trang bằng cách vuốt, bấm tab, bấm nút "Tiếp: …" cuối trang hoặc phím ← →. Viên chỉ dưới tab và chấm trang chạy theo khi vuốt.
  - Nội dung lấy đúng từ phần Hướng dẫn (mã QR, địa chỉ, 4 bước kèm ảnh cho mỗi loại máy), nên chỉ có một bản nội dung.
  - Trang Giới thiệu có nút **Sao chép đường dẫn**, và **Gửi cho đồng nghiệp** trên máy có chức năng chia sẻ.
  - Trang Android hiện nút **Cài đặt ngay** khi trình duyệt cho cài trực tiếp (Chrome, Edge).
  - Dưới cùng có nút **Bỏ qua** và ô "Không hiện lại khi mở ứng dụng". Có thể mở lại popup bằng nút "📲 Chia sẻ ứng dụng" ở chân trang.
- Hướng dẫn cài trên iPhone bổ sung thao tác cho **iOS 26**: bấm nút ⋯ rồi chọn Chia sẻ; để nguyên công tắc mở dạng ứng dụng web.
- Kết quả tính án không đổi.

## v104 — 19/12/2026

- Bỏ mép 2 thẻ phía sau nhô ra trên đầu các trang.
- Giữ hiệu ứng chồng thẻ khi chuyển trang ở thanh dưới. Thẻ cũ lùi vào chồng nay thu nhỏ gọn ra sau thẻ mới, không còn nhô mép ra ngoài.
- Kết quả tính án không đổi.

## v103 — 19/12/2026

- **Hết chớp nháy khi bấm ô "Danh sách đã chấp hành 1/2"**.
  - Trước đây mỗi lần bấm, cả trang Tổng quan được dựng lại, và hiệu ứng "hiện lần lượt" lúc mở trang chạy lại trên mọi ô, thẻ.
  - Nay danh sách luôn có sẵn và chỉ mở/thu gọn mượt tại chỗ (chiều cao, độ mờ).
  - Hiệu ứng hiện lần lượt chỉ chạy lúc vừa mở trang (tự gỡ sau 0,8 giây), nên các lần dựng lại sau cũng không chớp.
- **Danh sách đã chấp hành 1/2**:
  - Dòng ghi chú chỉ còn "Tính đến ngày dd/mm/yyyy".
  - Nút "In danh sách" đổi thành **"Ngày xét"**: mở popup cùng cấu trúc popup sửa ngày xét đợt giảm án (ô Ngày xét như ô ngày bắt, Hủy, Lưu).
  - Danh sách tính lại theo ngày xét: người có mốc 1/2 trước hoặc đúng ngày xét; thời gian còn lại tính đến ngày xét.
  - Ngày xét không được trước hôm nay. Để trống thì về hôm nay. Ngày được ghi nhớ trên máy và tự về hôm nay khi đã qua.
  - Ô vẫn bấm được khi chưa ai đạt mốc 1/2, để chọn một ngày xét xa hơn.
- **Chuyển trang ở thanh dưới kiểu chồng thẻ**:
  - Mép 2 thẻ phía sau luôn nhô ra trên đầu trang.
  - Sang mục bên phải: thẻ mới trượt từ phải vào, nằm lên trên; thẻ cũ thu nhỏ, lùi vào chồng và tối dần.
  - Sang mục bên trái: thẻ trên cùng trượt ra phải, để lộ thẻ phía sau nhô lên và sáng dần.
  - Mở từ Tính án (trồi lên) và về Tính án (trượt xuống) giữ như cũ.
- Kết quả tính án không đổi.

## v102 — 19/12/2026

- **Tổng quan đội**: phần "Đã chấp hành ≥ 1/2 mức án" thành ô số liệu **"Danh sách đã chấp hành 1/2"**.
  - Ô cùng kiểu với 4 ô phía trên, rộng hết hàng, màu xanh; hiện số người kèm mũi tên.
  - Bấm vào ô thì danh sách hiện ngay bên dưới, bấm lần nữa thì thu gọn. Danh sách có ngày đạt mốc 1/2, ngày hết án, thời gian còn lại và nút In danh sách.
  - Chưa ai đạt mốc 1/2 thì ô ghi 0 và không bấm được.
- Bỏ nút lọc 2 lựa chọn của v101; phần "Sắp hết án (60 ngày tới) và đã đến hạn" trở lại như trước.
- Kết quả tính án không đổi.

## v101 — 19/12/2026

- **Thanh điều hướng dưới có hiệu ứng chuyển mục**:
  - viên nền màu đỏ nhạt cùng vạch đỏ phía trên **trượt theo mục được chọn**, có độ nảy và co giãn nhẹ khi di chuyển;
  - icon của mục vừa chọn bật lên, nhãn hiện dần; chạm vào mục có gợn sóng lan ra;
  - từ màn hình Tính án, trang mở **trồi lên**, nội dung Tổng quan hiện lần lượt;
  - chuyển giữa các trang thì **trang mới trượt vào theo hướng của mục** (mục bên phải trượt từ phải sang, bên trái từ trái sang), trang cũ lùi lại và tối dần;
  - bấm "Tính án" thì trang đang mở trượt xuống, mờ dần rồi mới ẩn;
  - máy bật chế độ **giảm chuyển động** thì không chạy hiệu ứng. Nút Đóng, khóa PIN vẫn ẩn trang ngay như trước.
- **Tổng quan đội**: thêm nút lọc **"Sắp hết án"** | **"Đã chấp hành ≥ 1/2 mức án"** (kèm số người).
  - Bộ lọc 1/2 liệt kê người có **mốc 1/2 mức án ≤ hôm nay**. Mốc lấy từ hồ sơ được tính lại theo ngày hôm nay, đã tính tạm giam và thời gian trốn/tạm đình chỉ, giống mốc 1/2 trong kết quả tính.
  - Xếp theo ngày đạt mốc 1/2. Mỗi dòng ghi ngày đạt 1/2, ngày hết án, thời gian còn lại (người đã hết án ghi "Đã hết án"); bấm vào để mở chi tiết hồ sơ.
  - Nút **In danh sách**: mẫu A4 ngang "Danh sách phạm nhân đã chấp hành từ 1/2 mức án phạt tù trở lên" (ngày bắt, mức án, tạm giam, đã giảm, ngày đạt 1/2, đã chấp hành, còn lại, ngày hết án).
  - Thẻ "Hết án ≤ 30 ngày" chuyển về bộ lọc Sắp hết án.
- **Sửa lỗi in mẫu** (danh sách đề nghị xét giảm, phiếu thông tin phạm nhân, danh sách mới):
  - Trước đây mẫu in bị gỡ sau 1,5 giây. Trên **Safari (iPhone, iPad)** và **Firefox Android**, lệnh in không chờ hộp thoại nên bản in được dựng sau thời điểm đó và ra **màn hình ứng dụng thay vì mẫu**. Nay mẫu in được giữ tới khi người dùng chạm lại vào trang.
  - Trình duyệt không mở được hộp thoại in (trong **Zalo, Facebook, Messenger**…, ứng dụng cài trên màn hình chính iPhone) trước đây **im lặng không làm gì**. Nay phần mềm báo rõ và hướng dẫn mở bằng Chrome/Safari.
- Giữ vào một đợt ở trang "Đề nghị xét giảm" để sửa ngày xét: **1 giây** (trước đây 2 giây).
- Kết quả tính án không đổi: 12 dấu vân tay và 400 kịch bản khớp mẫu chuẩn.
- Thêm nhóm kiểm thử "Lọc ≥ 1/2 mức án, in trên mọi trình duyệt, hiệu ứng thanh dưới".

## v100 — 19/12/2026

- Trang **"Đề nghị xét giảm"**: **giữ 2 giây** vào một đợt để mở popup **sửa ngày xét** của riêng đợt đó.
  - Popup có ô **"Ngày xét"** (cùng kiểu ô ngày bắt: định dạng ngày/tháng/năm, nhập năm tắt, nút ✕, báo lỗi đỏ tại ô) và hai nút **Hủy**, **Lưu**.
  - Bấm thường vào đợt vẫn chỉ chọn đợt như cũ. Trong lúc giữ có vệt chạy dưới nút; kéo tay ra thì hủy.
  - Dưới các đợt có dòng hướng dẫn "Giữ 2 giây vào một đợt để sửa ngày xét."
- Kiểm tra ngày xét mới:
  - phải là ngày có thật;
  - phải nằm trong các tháng của đợt đó: 30/4-1/5 từ tháng 3 đến tháng 5; 2/9 từ tháng 6 đến tháng 10; Tết từ tháng 11 đến hết tháng 2 năm sau;
  - không được trước hôm nay.

  Để trống rồi bấm Lưu thì dùng lại ngày mặc định (15/3, 15/7, 15/12).
- Ngày xét đã đổi được dùng cho:
  - **danh sách Đề nghị xét giảm**: xét mọi hồ sơ tính đến ngày xét mới;
  - **Tổng quan**;
  - **các lần tính án mới** (phạm nhân chưa có hồ sơ): dòng đợt xét, trang Tra cứu giảm án, Khoản 7, phiếu in.

  Đổi ngày xét thì danh sách chọn sẵn của đợt đó được lập lại theo kết quả mới. Ngày đã đổi lưu trên máy, không phải dữ liệu phạm nhân.
- **Hồ sơ đã lưu và lịch sử tra cứu giữ ngày xét lúc lưu**, không bị thay đổi khi sửa ngày xét về sau:
  - mỗi lần tra cứu ghi kèm bộ ngày xét đã dùng; lưu hồ sơ thì hồ sơ giữ bộ đó;
  - bản ghi lưu trước bản này dùng ngày xét mặc định;
  - mở lại hồ sơ rồi tính lại, xem lại lịch sử, Tra cứu giảm án, phiếu in đều dùng đúng bộ ngày xét của bản ghi;
  - xuất/nhập dữ liệu và nhập Excel giữ bộ ngày xét của hồ sơ đã có; hồ sơ mới nhập lấy bộ hiện hành.
- Tự kiểm tra `#kiemthu` luôn chạy với ngày xét mặc định, nên vẫn ĐẠT dù máy đã đổi ngày xét.
- **Chưa đổi đợt nào thì mọi kết quả giữ nguyên.** 12 dấu vân tay khớp bản v99. 400 kịch bản chỉ khác ở trường mới `reviewDates` (bằng `{}`, tức ngày mặc định) lưu kèm hồ sơ và lịch sử; mẫu chuẩn đã cập nhật.
- Thêm nhóm kiểm thử "Sửa ngày xét của đợt (giữ 2 giây)" (52 mục).

## v99 — 18/12/2026

- Thẻ **"Tổng được giảm"** trong popup "Kết quả tính toán" chỉ còn tính **tổng các kỳ giảm án**, không cộng thời gian tạm giam. Thời gian tạm giam xem ở thẻ riêng **"Trừ tạm giam"**. Ví dụ: tạm giam 2 tháng 15 ngày, giảm án 1 năm. Trước đây thẻ ghi "1 năm 2 tháng 15 ngày", nay ghi "1 năm". Không có kỳ giảm án thì ghi "0 ngày".
- Áp dụng tương tự cho nội dung **Sao chép** kết quả ("Tổng được giảm") và **phiếu in** ("Tổng thời gian được giảm"). Như vậy thống nhất với mục "Tổng đã giảm" trong hồ sơ và Lịch sử.
- **Ngày hết án, thời gian đã chấp hành, thời hạn còn lại không thay đổi**: vẫn trừ cả tạm giam lẫn giảm án như trước. Đã đối chiếu 400 kịch bản: chỉ dòng "Tổng được giảm" khác, và giá trị mới đúng bằng tổng kỳ giảm án đã nhập.

## v98 — 18/12/2026

- **Thanh điều hướng dưới đáy** thu còn 3/4 chiều cao: khoảng 47px, trước đây 63px. Biểu tượng 18px, chữ 10,5px. Phần chừa trống cuối trang và cuối các popup cũng giảm theo.
- Thêm mục **"Xếp loại"** giữa "Hồ sơ" và "Xét giảm". Bấm vào sẽ mở trang Xếp loại thi đua theo quý, và mục này sáng khi trang đang mở. Hồ sơ đang khóa thì hỏi mã PIN trước.
- Phụ đề đầu trang "Tra cứu thời gian chấp hành và điều kiện giảm án": đưa thay đổi đã sửa trực tiếp trên GitHub ngày 14/12 vào `src/`, để lần ghép sau không bị mất và kiểm thử tự động báo xanh trở lại.
- Kiểm thử: thêm kiểm tra thanh điều hướng 5 mục, chiều cao, nút Xếp loại, hỏi PIN khi khóa.

## v97 — 01/11/2026

**Chính sách bảo mật nội dung (CSP)**
- Thêm CSP ở đầu trang. Trình duyệt chỉ cho phép:
  - nạp mã, ảnh, phông chữ từ chính trang này (và mã thống kê Cloudflare);
  - gửi dữ liệu về chính trang này (và máy chủ thống kê Cloudflare).

  Mọi máy chủ khác đều bị chặn.
- Đã kiểm tra:
  - Mã lạ thử gửi dữ liệu hồ sơ ra ngoài (fetch, beacon, ảnh, WebSocket) và thử nạp mã độc từ máy chủ lạ: đều bị chặn, không yêu cầu nào ra tới mạng.
  - Mọi chức năng vẫn chạy bình thường: tính án, giảm án, hồ sơ, xuất/nhập Excel và file dữ liệu, in phiếu, khóa PIN, camera quét QR, service worker, mở khi mất mạng.
- Giới hạn: CSP không chặn được trường hợp tài khoản GitHub bị chiếm, vì người sửa `index.html` có thể xóa luôn CSP. Cần bật xác thực 2 lớp và bảo vệ nhánh `main`.

**Phông chữ nhúng sẵn**
- Be Vietnam Pro (400, 500, 600, 700) và Playfair Display (700, dùng cho tiêu đề), bộ ký tự Latin và tiếng Việt, nhúng vào `index.html`. Không còn tải từ Google Fonts.
- Hiển thị đúng phông cả khi không có mạng. Trước đây khi mất mạng, trang dùng phông của máy.
- `index.html` nặng thêm khoảng 225 KB, khi tải qua mạng thêm khoảng 175 KB.
- Giấy phép SIL Open Font License 1.1 kèm trong `src/fonts-license/`.

**Popup "Kết quả tính toán"**
- Thêm thẻ **"Trừ tạm giam"** cạnh thẻ "Tổng được giảm". "Tổng được giảm" giữ nguyên như cũ, gồm cả tạm giam, khớp với nội dung Sao chép.
- Thẻ "Thời gian trốn/tạm đình chỉ" đổi thành **"Trốn/TĐC"**, cùng cỡ với các thẻ khác. Thẻ nằm dưới "Tổng được giảm", bên trái "Ngày hết án dự kiến". Nhãn số lần ("2 lần") nằm cùng hàng với tên thẻ; không có trốn thì thẻ ghi "0 ngày".
- Màn hình ngang dùng 4 cột để giữ đúng các vị trí trên.

**Hồ sơ đội phạm nhân**
- Bỏ khung "Hồ sơ đội phạm nhân" khỏi màn hình chính. Bấm mục **"Hồ sơ"** ở thanh dưới sẽ mở popup giống trang Tổng quan, có các nút Excel, Bảo mật, Xóa hết và danh sách hồ sơ cuộn cùng popup.
- Chưa có hồ sơ: popup báo "Chưa có hồ sơ nào", kèm nút Tải file Excel mẫu và Nhập từ Excel.
- Hồ sơ đang khóa: bấm "Hồ sơ" sẽ hỏi mã PIN trước.
- Bấm "Mở lại" một hồ sơ: popup đóng và về màn hình tính án với dữ liệu đã nạp.
- Khi tự khóa hoặc bấm khóa ngay, phần mềm đóng luôn các trang Hồ sơ, Tổng quan, Xét giảm, Xếp loại. Trước đây trang Tổng quan đang mở vẫn còn hiện tên phạm nhân sau khi khóa.

**Kiểm thử tự động trên GitHub**
- Ghim các công cụ theo mã băm commit, không theo nhãn `v4` có thể bị đổi:
  - actions/checkout v4.4.0;
  - actions/setup-node v4.4.0;
  - actions/upload-artifact v4.6.2.
- Thêm nhóm kiểm thử "Bảo mật nội dung (CSP), phông chữ nhúng sẵn" (14 mục).

## v96 — 31/10/2026

- Nút **"Chia sẻ dữ liệu"** chuyển từ khung "Hồ sơ đội phạm nhân" xuống **chân trang**, thay cho nút "Chữ lớn".
  - Nút luôn hiện, kể cả khi máy chưa có hồ sơ, nên máy mới cũng nhập được file dữ liệu.
  - Hồ sơ đang khóa thì bấm nút sẽ phải nhập mã PIN trước, nhập đúng mới mở các lựa chọn xuất/nhập.
- Bỏ chế độ "Chữ lớn". Máy đã từng bật chữ lớn nay hiển thị cỡ thường.
- Popup "Xếp loại thi đua": dòng tóm tắt đổi thành "X/Y phạm nhân được xếp loại: … tốt; … khá; … trung bình; … kém.".
  - X là số phạm nhân đã có xếp loại Tốt/Khá/TB/Kém trong quý; Y là tổng số phạm nhân trong danh sách.
  - Người "Chưa ĐK" hoặc chưa đủ thời gian xếp loại quý đó không tính vào X.
- Hướng dẫn: bỏ mục "Chữ lớn"; ghi rõ nút "Chia sẻ dữ liệu" ở cuối trang.
- Kiểm thử: nhóm "Báo lỗi tại ô nhập, chữ lớn" đổi thành "Báo lỗi tại ô nhập, chân trang" (15 mục).
- GitHub Actions: cố định máy chạy kiểm thử ở Ubuntu 24.04. Nhãn `ubuntu-latest` đang chuyển sang Ubuntu 26, nơi bước cài Chromium bị lỗi.

## v95 — 31/10/2026

**Hiển thị gọn**
- "Thời gian đã chấp hành" và "Thời hạn còn lại" khi 0 năm 0 tháng thì ghi gọn "… ngày", ví dụ "17 ngày". 0 năm 0 tháng 0 ngày ghi là "0 ngày". Các trường hợp khác vẫn ghi đủ "… năm … tháng … ngày".
- Áp dụng ở kết quả tính, nội dung sao chép, lịch sử, hồ sơ, tổng quan, phiếu in, file Excel.

**Khoản 7: đợt xét giảm tiếp theo**
- Theo Điều 12 Thông tư liên tịch 02/2021/TTLT-TANDTC-VKSNDTC-BCA-BQP, mỗi năm chỉ được xét giảm tối đa 01 lần. Đã được giảm ở đợt nào thì đợt sớm nhất được xét tiếp là cùng đợt của năm sau, không cần đủ tròn 12 tháng giữa 2 ngày xét.
  - Ví dụ: giảm đợt 2/9/2025, ngày xét thực tế 20/07/2025 → được xét lại đợt 2/9/2026 (ngày xét 15/07/2026). Trước đây phần mềm tính từ 20/07/2026 nên nhảy sang Tết 2027.
- Ngày nhập vào (ngày xét thực tế, ngày quyết định) được quy về đợt:
  - tháng 3–5: đợt 30/4;
  - tháng 6–10: đợt 2/9;
  - tháng 11–2: đợt Tết.

  Đã sửa cách đặt tên đợt cũ: ngày tháng 9 từng bị gọi là đợt 30/4; ngày tháng 1–2 thuộc Tết từng bị ghi sai năm.
- Khi chọn đợt từ danh sách (ngày xét cố định 15/3, 15/7, 15/12), kết luận không đổi. Đã so trên 4.000 trường hợp.
- Sửa lỗi: chỉ nhập ngày xét thực tế mà chưa chọn đợt thì kết luận ghi "— Chọn kỳ giảm — 2025". Nay ghi đúng tên đợt.

**Căn cứ**
- Ghi đầy đủ "Nghị quyết 03/2024/NQ-HĐTP" ở mọi chỗ trước đây ghi "Nghị quyết 03" hoặc "Nghị quyết 03/2024".

**Kiểm thử**
- Tự kiểm tra `#kiemthu`: thêm 4 ví dụ (nay 66 mục). Cập nhật 2 dấu vân tay: hồ sơ (định dạng gọn) và kết luận xét giảm (câu gợi ý Khoản 7).
- Thêm nhóm kiểm thử "Định dạng gọn, Khoản 7 cùng đợt năm sau".

## v94 — 31/10/2026

**Nhập ngày**
- Năm gõ tắt 2 số ở các ô ngày đã qua (ngày bắt, ngày đến trại, ngày trốn/tạm đình chỉ, kỳ giảm đã xét, ngày quyết định kỷ luật): lớn hơn năm hiện tại thì hiểu là 19xx. Ví dụ 84 → 1984 (trước đây thành 2084); 18 → 2018. Ô Ngày giả định vẫn hiểu là 20xx.
- Khi phần mềm tự sửa ngày không có thật (31/04 → 30/04, 29/02/2023 → 28/02/2023, tháng 13 → 12), hiện dòng chữ cam ngay dưới ô để người nhập kiểm tra lại. Ô ngày bắt không hiện dòng này.
- Bấm Tính:
  - báo lỗi và không tính khi ngày bắt sau ngày hôm nay hoặc sau ngày giả định;
  - báo lỗi khi ngày bắt hoặc ngày giả định không có thật.
- Nhập Excel/CSV: bỏ qua và báo rõ dòng có ngày bắt sau ngày hôm nay.

**Án đã hết**
- Sau ngày hết án, "thời gian đã chấp hành" không cộng tiếp nữa mà dừng ở mức án trừ phần được giảm, còn thời hạn còn lại bằng 0. Ví dụ: bắt 09/03/1984, án 6 năm, tính đến 30/10/2026 → 6 năm 0 tháng 0 ngày (trước đây 42 năm 7 tháng 21 ngày).
- Trước ngày hết án và đúng ngày hết án: giữ nguyên như cũ.
- Áp dụng chung cho kết quả tính, nội dung sao chép, phiếu in, hồ sơ, tổng quan, file Excel.
- Đã kiểm tra trên 30.000 trường hợp ngẫu nhiên. Ngày hết án, các mốc, thời hạn còn lại không đổi. Chỉ các ca đã hết án đổi con số "đã chấp hành", và đều bằng mức án trừ phần được giảm.
- Tự kiểm tra `#kiemthu`: thêm 3 ví dụ (nay 62 mục) và cập nhật 2 dấu vân tay có chứa thời gian đã chấp hành.

**Mật khẩu file xuất**
- Phần mềm tạo sẵn mật khẩu mạnh 12 ký tự, dạng `xxxx-xxxx-xxxx`, chỉ gồm chữ thường và số, không có ký tự dễ nhầm. Có nút Sao chép và Tạo mật khẩu khác.
- Mật khẩu tạo sẵn được tự sao chép khi bấm Đồng ý, và ghi trong thông báo xuất xong để lưu lại.
- Mật khẩu tự đặt cần từ 10 ký tự (trước đây 6). File cũ đặt mật khẩu 6 ký tự vẫn mở được.

**Kiểm thử**
- Thêm nhóm kiểm thử "Nhập ngày, mật khẩu file xuất" (35 mục) và "Án đã hết" (13 mục).
- 400 kịch bản dùng hạt giống ngẫu nhiên riêng cho từng kịch bản. Một kịch bản dừng sớm không còn làm đổi dữ liệu các kịch bản sau.
- So với v93 chạy cùng bộ kịch bản:
  - các hàm tính giống hệt;
  - 16 kịch bản có ngày bắt sau ngày tính nay bị chặn đúng;
  - các kịch bản còn lại chỉ khác ở danh sách lịch sử và hồ sơ, vì có ít lần tính hơn.

## v93 — 30/10/2026

- Tách mã nguồn ra `src/`, ghép bằng `build.mjs`, giống hệt từng byte bản v93 trước khi tách.
- Thêm kiểm thử tự động: tự kiểm tra `#kiemthu`, các nhóm thao tác trên Chromium, 400 kịch bản so với mẫu chuẩn. GitHub Actions tự chạy mỗi lần đẩy mã.
