# EduLab Home — Handoff tinh chỉnh hình ảnh

Ngày: 26/12/2026. Nhánh `main`, dựa trên `16fe4b9` cộng nền tảng Three.js của Codex. Đưa lên `main` theo yêu cầu của chủ dự án ngày 26/12/2026.

**Trạng thái: CONDITIONAL.** Điều kiện còn lại ở mục 13. Vòng QA cuối: mục 14.

## 1. Năm minh họa Lab

Hình SVG nét mảnh, tính từ công thức, theo ngôn ngữ của bản đầu tiên. Bố cục khu vực Lab đã trở về như bản đầu: thẻ đầu rộng cả hàng, bốn thẻ sau hai cột đều, tag dạng viền.

| Lab | Hình | Nội dung khoa học |
|---|---|---|
| ChemLab | Nguyên tử neon | Z = 10: lớp K 2 electron, lớp L 8 electron, ba orbital 2p vuông góc |
| PhysicsLab | Quả nặng trên lò xo và sóng tròn | Dao động điều hòa x = A cos ωt; sóng lan tắt dần |
| MathLab | Hyperboloid một tầng | x² + y² − z² = 1, dệt từ hai họ đường thẳng |
| BioLab | Chuỗi DNA | Xoắn phải, 10,5 cặp base mỗi vòng, rãnh lớn và rãnh nhỏ, A–T 2 và G–C 3 liên kết hydro |
| ITLab | Merge sort trong cặp ngoặc nhọn | 16 giá trị qua bốn mức trộn, mỗi đường là đường đi thật của một giá trị |

Giản lược có chủ ý: ChemLab vẽ chung mô hình lớp Bohr và orbital; mặt sóng của PhysicsLab đứng yên, chỉ có gợn tròn và quả nặng chuyển động, đỉnh sóng ở tâm được hạ thấp cho dễ nhìn.

## 2. Lý do thay hình cũ

Chủ dự án lần lượt bác bỏ: bộ hình vòng trước; bộ render 3D bằng Blender (giống đồ chơi); bốn hình nét mảnh lạc chủ đề (chỉ MathLab đạt); và ba bản BioLab có tế bào. Bốn hình Chem, Physics, Math, IT đã được duyệt. BioLab hiện chỉ còn DNA theo yêu cầu.

## 3. Công nghệ của từng hình

Cả năm là SVG nội tuyến do `src/data/artwork.js` tính lúc chạy, chuyển động bằng CSS. Không ảnh, không WebGL thêm, không thư viện mới. Chuyển động dừng khi ra khỏi màn hình hoặc khi giảm chuyển động.

## 4. Blender/MCP

Vòng này đã render thử năm hình bằng Blender 5.2 chạy nền (Cycles), nhưng bị bác bỏ. Toàn bộ ảnh và script đó đã gỡ khỏi repo. Blender MCP không được dùng.

## 5. Phản biện của Anti

| Phát hiện (vòng này) | Kết luận |
|---|---|
| Rò rỉ texture và vật liệu khi bước chuẩn bị GPU lỗi | Đúng qua đọc mã, đã sửa; chưa có test riêng |
| Chuẩn bị GPU vẫn chạy khi scene đã hủy hoặc mất context | Đúng, đã sửa |
| DNA thiếu rãnh lớn/rãnh nhỏ | Đúng, đã sửa |
| Bóng sáng ở chân Hero mất khi thiếu biến CSS | Bác bỏ: biến được khai báo ở `:root` |
| Phần cuối trang có thể không hiện trên màn hình cao | Bác bỏ: ở 3840×2160 cuộn tới đáy, phần cuối vẫn hiện |
| Chuyển động hình Lab không theo chế độ giảm chuyển động | Bác bỏ: quy tắc `.ambient` chung đã xử lý, có test |
| Ngoặc nhọn ITLab, ô Ne, orbital và vỏ Bohr vẽ chung, chú thích 2A | Giữ: chủ dự án đã duyệt các hình này |

Ở vòng QA cuối, Anti đã xem lại cả năm hình bản hiện tại, gồm DNA của BioLab: đạt.

Vòng trước:

| Phát hiện | Kết luận |
|---|---|
| Layout đổi giữa lúc chuyển cảnh làm hành tinh nhảy | Đúng qua đọc mã, đã sửa |
| Hai hành tinh vẫn cắt nhau trên màn hình rộng | Đúng theo tính toán hình học, đã sửa và có test |
| Tải texture lỗi thì không thử lại; bản nhỏ bị bỏ nhầm | Đúng qua đọc mã, đã sửa; chưa có test riêng |
| Giới hạn FPS làm màn hình 75 Hz còn 37,5 FPS; tab bị treo làm hạ tier | Đúng theo tính toán, đã sửa. Phần tab treo có unit test; chưa thử trên màn hình 75 Hz |
| Mép hành tinh lệch so với vị trí đã tính, có thể đè chữ | Đúng, đã sửa bằng công thức phối cảnh chính xác |
| Vòng lặp lỗi khi Hero có kích thước 0 | Đúng qua đọc mã, đã sửa |
| Chọn Lab khi giảm chuyển động không đưa Lab ra trước | Đúng, đã sửa và có test |
| Chấm vệ tinh lệch khỏi elip ở họa tiết quỹ đạo | Đúng (có từ trước), đã sửa |
| NaN tại cực hành tinh | Bác bỏ: chỉ đúng tại một điểm toán học, không thấy trên ảnh |
| Trái Đất không tải bản nét lúc đầu | Bác bỏ: `planet-hero.js` gọi `select()` ngay, test xác nhận |
| HUD tràn ở 320 px; Nexus không khôi phục sau mất context; vùng vẽ âm | Bác bỏ: thử trên Chrome đều hoạt động đúng |
| Hạ tier không giải phóng map lớn | Đúng nhưng chấp nhận: tải lại map lúc máy đang chậm còn tốn hơn |
| Android 4–6 GB bị xếp LITE | Để chủ dự án quyết định: chưa có thiết bị thật để đo |
| Hai lỗi nhỏ khi dọn dẹp Nexus và ở chế độ dự phòng | Có từ trước, ảnh hưởng thấp, chưa sửa |

## 6. Nối Hero với nội dung

- Chân Hero có lớp sáng khí quyển theo từng giao diện, nên chỗ chuyển sang nền sáng không còn bị cắt gắt.
- Tiêu đề phần Lab hiện ngay khi cuộn tới. Trước đây trên điện thoại phải cuộn gần 400 px trống mới thấy.

## 7. Nexus và UI

- Nhãn Lab trong Nexus có viền cùng màu nền, nên đường quỹ đạo không cắt qua chữ.
- Giảm khoảng trống phía trên Nexus; nút về đầu trang dịu hơn; dòng trạng thái thẻ Lab không gãy ở tablet.

## 8. File thay đổi

| Nhóm | File |
|---|---|
| Minh họa Lab | `src/data/artwork.js`, `src/styles/living-universe.css`, `src/styles/main.css` |
| Hero và hiệu năng | `src/styles/planet-hero.css`, `src/three/planet-{assets,scene,quality}.js`, `src/data/planets.js`, `public/assets/planets/*`, `public/assets/planet-*.webp` (đã thay ảnh gốc; ảnh cũ còn trong Git tại `16fe4b9`) |
| Nexus, hiệu ứng hiện | `src/three/nexus-scene.js`, `src/modules/nexus.js`, `src/modules/animations.js`, `src/styles/evolution.css` |
| Test | `tests/home.spec.js`, `tests/motion.spec.js`, `tests/evolution.spec.js`, `tests/planet-foundation.*` |
| Tài liệu, công cụ | `README.md`, `docs/PROJECT_CONTEXT.md`, `scripts/build-planet-maps.py` |

Diff gồm cả phần của Codex.

### Hero 3D (từ vòng trước, không đổi)

- Trái Đất hướng Đông Nam Á về người xem, có mây thật của ngày 22/9/2023, bóng mây, phản chiếu trên biển và đèn thành phố ở phía đêm.
- Sao Hỏa có địa hình từ dữ liệu MOLA. Độ nổi được phóng đại và màu được chỉnh lại.
- Sao Kim là minh họa tầng mây dựng bằng thuật toán, không phải ảnh quan sát.
- Mép trên của hành tinh được tính theo vị trí thật của đoạn chữ, nên không đè lên chữ.

#### Asset Blender

Không tạo asset Blender. Blender MCP không kết nối. Hành tinh là hình cầu với bản đồ thật, nên mesh từ Blender không thêm giá trị mà làm tăng dung lượng tải.

#### Kiến trúc shader và render

- Một renderer, một camera, một vòng `requestAnimationFrame` cho Hero. Mỗi hành tinh một shader bề mặt và một lớp hào quang; 7 draw call mỗi frame ở HIGH và BALANCED.
- Hành tinh chưa chọn dùng map 1024 px. Hành tinh đang chọn dùng map theo tier: HIGH 4096, BALANCED 2048, LITE 1024.
- Điện thoại không còn mặc định ở LITE chỉ vì màn hình hẹp. LITE dành cho Save-Data, bộ nhớ từ 4 GB trở xuống hoặc dưới 4 nhân.
- Nhịp 60 FPS tính theo thời điểm đến hạn, để màn hình 75/90/144 Hz không bị tụt nhịp.

Chi tiết và nguồn texture: `docs/PROJECT_CONTEXT.md`, mục Planet engine.

## 9. Build và test

Trên mã cuối, ngày 26/12/2026:

| Kiểm tra | Kết quả |
|---|---|
| Production build | PASS |
| Unit | 6/6 PASS |
| Chromium | 77/77 PASS |
| Firefox | 77/77 PASS |
| WebKit | 77/77 PASS (chạy riêng) |
| axe WCAG A/AA và best-practice, tràn ngang, cỡ nút, console, mạng (320, 375, 390, 430, 768, 1024, 1440, 1920; hai giao diện; ba trình duyệt) | Không lỗi; Firefox có ba cảnh báo vô hại của trình duyệt hoặc công cụ đo |

Khi ba suite chạy song song, có một lượt WebKit trượt 2 test do máy quá tải (75/77). Hai test đó đạt 10/10 khi chạy riêng; không nới ngưỡng test nào. Nên chạy WebKit riêng.

axe không tự kết luận được độ tương phản của chữ nằm trên ảnh Hero, nên phần đó đã đo riêng.

## 10. Hiệu năng

Chrome mở mới cho từng lượt, RTX 2050, production preview cục bộ, trung vị 3 lượt xen kẽ. "Trước" là đầu vòng QA cuối.

| Cấu hình | LCP trước → sau | Tổng long task | Tác vụ dài nhất | Tải Hero |
|---|---|---|---|---|
| 1440 px, CPU 1× | 844 → 804 ms | 454 → 416 ms | 331 → 302 ms | 2,79 MB |
| 1440 px, CPU chậm 4× | 1336 → 1332 ms | 983 → 1016 ms | 322 → 347 ms | 2,79 MB |
| 390 px, CPU 1× | 828 → 840 ms | 351 → 341 ms | 351 → 341 ms | 1,32 MB |
| 390 px, CPU 4×, mạng 4G chậm | 3452 → 3440 ms | 507 → 492 ms | 270 → 280 ms | 1,32 MB |

- Chênh lệch nằm trong sai số: vòng này không làm chậm và cũng không làm nhanh hơn.
- **Đính chính:** bản trước ghi 390 px có LCP 508 ms và long task 61 ms. Số đó không lặp lại được, vì script cũ đo 390 px sau 1440 px trong cùng một trình duyệt đã nóng. Khi mở mới là khoảng 840 ms và 340 ms.
- CLS thường dưới 0,005. Ở 320 px thỉnh thoảng có một lượt 0,03–0,06; bản trước cũng vậy.
- INP mô phỏng: 56 ms ở CPU 1×, 104–112 ms ở CPU 4×.

## 11. Giới hạn còn lại

- iPhone/Safari thật và Android thật: **NOT VERIFIED**. WebKit của Playwright không thay thế được Safari thật.
- Chưa đo trên GPU yếu, màn hình 75 Hz hay thời lượng pin.
- Số hiệu năng là đo giả lập trên một máy, không phải Core Web Vitals thực tế.
- Tác vụ dài nhất khi khởi tạo WebGL khoảng 0,3 giây.
- Trên 4G chậm, LCP khoảng 3,4 giây. Có thể do hiệu ứng hiện dần của ảnh nền Hero (chưa chứng minh); sửa sẽ đổi thiết kế, nên để chủ dự án quyết định.
- Mở thẳng một phần phía dưới đôi khi vẫn tải Hero, nếu trình duyệt chạy script trước khi nhảy tới phần đó.
- Chưa thử với hai màn hình thật khác mức phóng, và chưa nghe thử bằng trình đọc màn hình.


## 12. Git

Mọi thay đổi, gồm nền tảng Three.js của Codex, được gộp thành một commit trên `main`, ngay sau `16fe4b9`.

## 13. Sẵn sàng production

**CONDITIONAL.** Không còn lỗi kỹ thuật nào đã biết đủ nặng để chặn phát hành. Trước khi deploy cần:

1. Chủ dự án duyệt hình ảnh lần cuối, gồm BioLab.
2. Thử trên iPhone (Safari) thật.
3. Thử trên Android thật, gồm độ mượt, nhiệt và pin.

## 14. Vòng QA cuối: 18 lỗi, đã sửa cả 18

| # | Lỗi | Nguyên nhân gốc |
|---|---|---|
| 1 | Bấm logo khi menu điện thoại đang mở: menu không đóng, trang bị khóa cuộn | Chỉ link trong menu có lệnh đóng |
| 2 | Script chính lỗi thì chữ Hero và header không hiện | Trạng thái ẩn ban đầu chỉ được gỡ bằng chính script đó |
| 3 | Dùng bàn phím đặt lại Nexus thì mất focus | Nút đang giữ focus bị ẩn |
| 4 | Menu không báo mục hiện tại cho trình đọc màn hình | Thiếu `aria-current` |
| 5 | Hero hoặc Nexus có thể chạy hoặc dừng sai | Observer gửi nhiều báo cáo một lần, mã đọc báo cáo cũ nhất |
| 6 | Link bỏ qua điều hướng khó đọc ở giao diện sáng (3,07:1) | Màu chữ viết cứng |
| 7 | Hình bị mờ khi đổi mức phóng mà không đổi kích thước | Chỉ nghe sự kiện đổi kích thước |
| 8 | Sau khoảng 16 lần Nexus mất WebGL, Hero rơi về ảnh tĩnh | Context cũ không được trả lại |
| 9 | Nền trời Hero trong suốt sau khi khôi phục WebGL | Three.js đặt lại màu xóa nền |
| 10 | Hành tinh chớp sang hình dự phòng | Lỗi tải map nhỏ đến muộn khi map lớn còn đang tải |
| 11 | Mở thẳng phần dưới trang vẫn tải 6 map Hero | Hero luôn được coi là đang hiện lúc khởi tạo |
| 12 | Hạt sao chạy nhanh gần gấp rưỡi trên màn hình tần số cao | Mỗi khung hình là một bước |
| 13 | Hình Lab vẫn phóng to khi đã giảm chuyển động | Thiếu quy tắc CSS |
| 14 | Nexus dự phòng bị kẹt nghiêng khi con trỏ rời đi | Khung hình đang chờ không bị hủy |
| 15 | Link "Xem Lab" trùng tên, không báo mở tab mới; tên nút hành tinh thiếu nhãn đang hiện | Tên truy cập chưa đầy đủ |
| 16 | Nexus dự phòng vẫn nghiêng khi tắt chuyển động | Không nghe thay đổi chế độ chuyển động |
| 17 | Hạt sao đứng im sau khi thu cửa sổ dưới 768 px rồi mở rộng lại | Vòng lặp tự dừng, không được chạy lại |
| 18 | Tải lại giữa trang: thiếu nền header, thanh tiến độ và nút về đầu trang | Trạng thái chỉ cập nhật khi cuộn |

Suite tăng từ 62 lên 77 test mỗi trình duyệt.

**Anti.** Lượt đánh giá mã đầu tiên của bản sửa cho FAIL với sáu điểm: nhận hai (11, 16), bác bốn. Lượt sau Anti đồng ý với phần bác bỏ và nêu thêm lỗi 17, 18; cả hai tái hiện được và đã sửa. Hai lượt cuối: PASS.

| Bác bỏ hoặc hoãn | Lý do |
|---|---|
| Truy vấn mức phóng không khớp ở số lẻ | Bác: khớp ở 11 mức trên cả ba trình duyệt |
| Thiếu `aria-current` khi tải ở cuối trang | Bác: mục "Thông tin" được đánh dấu đúng |
| Cử chỉ chạm làm Nexus kẹt nghiêng | Bác: trình duyệt luôn gửi `pointerleave` sau `pointercancel` |
| Bộ gỡ trạng thái ẩn của Hero có thể chạy sớm | Bác: chỉ làm chữ hiện sớm hơn |
| Hạt sao chậm hơn khi dưới 60 FPS | Hoãn: chỉ là trang trí |
| Nexus nhảy một bước nhỏ giữa lúc chuyển cảnh | Hoãn: gần như không thấy |
| Họa tiết nền bị nhân đôi khi hủy module | Hoãn: chỉ xảy ra khi phát triển |

**Hồi quy tự phát hiện:** bản sửa đầu của lỗi 11 làm LCP trên 4G chậm thêm khoảng 230 ms. Đã đổi cách sửa; LCP trở lại mức cũ.

**File sửa ở vòng này:** `index.html`; `src/modules/{navigation,nexus,planet-hero,hero-particles,discovery}.js`; `src/three/{nexus-scene,planet-scene,planet-assets}.js`; `src/utils/helpers.js`; `src/styles/{main,evolution}.css`; bốn file `tests/*.spec.js`.
