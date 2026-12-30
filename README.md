# EduLab Home

EduLab Home là cổng điều hướng trung tâm cho năm website học tập độc lập — ChemLab, PhysicsLab, MathLab, BioLab và ITLab. Ứng dụng dùng HTML5, CSS3, JavaScript ES Modules và Vite; không có backend hay framework giao diện.

## Yêu cầu

- Node.js `^20.19.0` hoặc `>=22.12.0` (đề xuất Node.js 22 LTS trở lên).
- npm đi kèm Node.js.
- Các browser Playwright Chromium/Chrome, Firefox và WebKit để chạy bộ kiểm thử đầy đủ.

## Cài đặt và chạy

Mở PowerShell tại thư mục dự án:

```powershell
cd D:\EduLab\EduLabHome
npm install
npm run dev
```

Vite in địa chỉ local, mặc định là `http://127.0.0.1:5173/`, và tự cập nhật trình duyệt khi mã nguồn thay đổi.

Tạo bản production và chạy thử:

```powershell
npm run build
npm run preview
```

Kiểm tra tương tác thật trên ba browser engine:

```powershell
npm run test:e2e
```

Lệnh trên chạy ba project browser. Chỉ chạy Chrome: `npm run test:e2e -- --project=chromium`.
Unit tests: `node --test tests/*.unit.mjs`. WebKit automation không thay thế kiểm tra Safari trên iPhone/iPad thật.

Bộ kiểm thử tự mở Vite tại `http://127.0.0.1:5187/` (có thể tái sử dụng server sẵn có khi đặt `EDULAB_HOME_REUSE_SERVER=true`). Playwright dùng URL giả `https://example.org/chem` cho ChemLab và URL sai `::::` cho PhysicsLab trong môi trường kiểm thử để xác nhận trạng thái hợp lệ, thiếu và sai định dạng; các giá trị này chỉ nằm trong `playwright.config.js`, không phải cấu hình production. Kết quả Playwright mặc định nằm trong `test-results/` (có thể đổi bằng `EDULAB_HOME_TEST_OUTPUT_DIR`); ảnh bằng chứng lưu tại `EDULAB_HOME_QA_DIR` hoặc mặc định `test-results/visual-evidence/`. Các thư mục output này bị ignore và tách khỏi runtime assets.

Build được tạo trong `dist/`; preview mặc định chạy tại `http://127.0.0.1:4173/`.

## Cấu trúc

```text
EduLabHome/
├── index.html
├── public/
│   └── assets/
│       ├── edulab-logo.png        (bản gốc chính thức)
│       ├── edulab-logo-256.webp   (bản 256 px trang đang dùng)
│       ├── planets/               (texture hành tinh, 1024–4096 px)
│       ├── planet-earth.webp      (poster dự phòng)
│       ├── planet-mars.webp
│       └── planet-venus.webp
├── docs/
│   ├── CLEANUP_MANIFEST.md
│   └── PROJECT_CONTEXT.md
├── scripts/
│   ├── build-planet-maps.py
│   ├── capture-visuals.mjs
│   └── measure-performance.mjs
├── src/
│   ├── main.js
│   ├── data/
│   │   ├── artwork.js
│   │   ├── labs.js
│   │   └── planets.js
│   ├── modules/
│   │   ├── animations.js
│   │   ├── click-feedback.js
│   │   ├── discovery.js
│   │   ├── hero-particles.js
│   │   ├── interactions.js
│   │   ├── living-universe.js
│   │   ├── motion-controller.js
│   │   ├── faq.js
│   │   ├── navigation.js
│   │   ├── nexus.js
│   │   ├── planet-hero.js
│   │   └── theme.js
│   ├── three/
│   │   ├── nexus-scene.js
│   │   ├── planet-assets.js
│   │   ├── planet-quality.js
│   │   └── planet-scene.js
│   ├── styles/
│   │   ├── main.css
│   │   ├── planet-hero.css
│   │   ├── responsive.css
│   │   ├── living-universe.css
│   │   ├── premium.css
│   │   ├── evolution.css
│   │   └── tokens.css
│   └── utils/
│       └── helpers.js
├── .env.example
├── package.json
├── playwright.config.js
├── tests/
│   ├── evolution.spec.js
│   ├── hero-helpers.js
│   ├── home.spec.js
│   ├── motion.spec.js
│   ├── planet-foundation.spec.js
│   ├── planet-foundation.unit.mjs
│   ├── shin.unit.mjs / shin.spec.js
│   └── static-lab-links.unit.mjs
└── vite.config.js
```

Logo chính thức duy nhất nằm trong `public/assets/edulab-logo.png`. Trang tải bản thu nhỏ 256 px tạo từ chính file đó, `/assets/edulab-logo-256.webp` (9,8 kB thay vì 1,19 MB), bằng đường dẫn tuyệt đối (Vite tự thêm `VITE_BASE_PATH`). Bản sao trùng từng byte ở `assets/` gốc đã được bỏ để `dist/` không chứa hai bản logo. Không dùng gradient trong CSS/SVG.

## Cấu hình liên kết Lab

Metadata, mô tả và URL của năm Lab được quản lý tập trung trong `src/data/labs.js`; artwork SVG dùng chung nằm trong `src/data/artwork.js`. Đích đến không trỏ vào các thư mục sibling trong workspace; một bản build độc lập không thể dựa vào chúng. Năm URL fallback hiện có trong `labs.js` cũng được dùng cho liên kết HTML tĩnh, nên các Lab vẫn có thể mở khi JavaScript tắt. Giá trị `VITE_*_URL` hợp lệ sẽ ghi đè fallback; chỉ URL tuyệt đối dùng HTTP hoặc HTTPS mới được chấp nhận. URL cấu hình sai định dạng bị bỏ qua riêng cho Lab đó và ghi cảnh báo trong console, trong khi các Lab còn lại vẫn hoạt động.

Tạo `.env.local` từ `.env.example` và điền URL của các website đã triển khai:

```dotenv
VITE_CHEMLAB_URL=https://...
VITE_PHYSICSLAB_URL=https://...
VITE_MATHLAB_URL=https://...
VITE_BIOLAB_URL=
VITE_ITLAB_URL=
```


Không đưa thông tin bí mật vào biến `VITE_*`: các giá trị này được nhúng vào mã client khi build. Thẻ khám phá, Nexus và footer đều đọc từ cùng cấu hình.

## Giao diện và tùy chọn

- Dark/Light mode lưu lựa chọn trong `localStorage` với khóa `edulab-theme`.
- Shin, mèo đồng hành, bay theo con trỏ, đậu lên nút và mép thẻ, và giới thiệu nội dung đang được trỏ tới. Nút tròn ở góc trái dưới cho phép ẩn Shin hoặc cho Shin nói ít hơn (khóa `edulab-shin`). Chi tiết: mục Shin trong `docs/PROJECT_CONTEXT.md`.
- Hero chuyển giữa ba sphere 3D Trái Đất, Sao Kim và Sao Hỏa bằng một renderer Three.js, không tải/phát video hay PNG hành tinh từ CDN. Mỗi sphere quay theo delta time quanh trục nghiêng riêng. Trái Đất và Sao Hỏa dùng bản đồ của NASA; tầng mây Sao Kim là minh họa dựng bằng thuật toán (nguồn: `docs/PROJECT_CONTEXT.md`, mục Nguồn texture). WebGL lỗi thì dùng poster/hình học CSS cục bộ; reduced motion giữ một frame 3D tĩnh, các nút vẫn hoạt động.
- Knowledge Galaxy nằm trong mục Nexus, nạp Three.js khi gần khung nhìn; 120 sợi chảy quanh logo và đan lại thành cấu trúc của môn được chọn (orbital 2p, giao thoa sóng, hyperboloid, DNA, merge sort). Khoảng cách camera được tính từ kích thước thật của quỹ đạo để Galaxy lấp đầy canvas ở mọi tỷ lệ màn hình. Nhãn HTML đứng yên để luôn đọc và chọn được, kể cả khi WebGL không sẵn sàng.
- Living Universe dùng SVG/CSS cho minh họa từng môn, mục Thông tin và footer. `motion-controller.js` cung cấp `initializeMotionSystem()`, `pauseMotion()`, `resumeMotion()`, `toggleMotion()` và `getMotionState()` cho SVG/CSS và hai scene WebGL độc lập. Motion tự chạy khi tải trang; trạng thái `edulab-motion=paused` cũ bị bỏ qua, còn lựa chọn `running` được chuyển sang preference mới. Tùy chọn “Giảm chuyển động trang trí” ở footer lưu bằng khóa `edulab-reduce-motion`; chế độ hệ thống được áp dụng khi người dùng chưa chọn preference riêng, đồng thời tab ẩn và section ngoài màn hình vẫn tạm dừng motion.
- Các module Hero: `src/data/planets.js` (định nghĩa/camera/đèn), `src/three/planet-assets.js` (model/material/texture), `planet-quality.js` (HIGH/BALANCED/LITE), `planet-scene.js` (renderer/lifecycle), `src/modules/planet-hero.js` (UI và motion). Texture mới phải khai báo equirectangular 2:1; không bọc poster/cutout phẳng lên sphere. Dựng lại texture bằng `scripts/build-planet-maps.py`.
- `src/data/labs.js` là nguồn dữ liệu Lab; `src/modules/` chứa các hành vi theo trách nhiệm; `src/utils/helpers.js` chứa tiện ích dùng chung.
- Các tệp style được nạp theo thứ tự design tokens, style nền tảng, responsive overrides, Hero SpaceEdu, `living-universe.css`, rồi `premium.css` (mục Thông tin & Chính sách và lớp motion bổ sung) và cuối cùng `evolution.css` (hạt Hero, tilt thẻ Lab, phản hồi click, scroll storytelling, giao diện Thông tin/footer).
- Vite đưa URL Lab hợp lệ trực tiếp vào HTML build. Vì vậy nội dung và liên kết cốt lõi vẫn dùng được khi JavaScript bị tắt; JavaScript chỉ nâng cấp chúng thành Nexus, accordion và trạng thái tương tác đầy đủ. Khi không có JavaScript, mọi câu trả lời ở mục Thông tin đều hiển thị sẵn.

## Triển khai Cloudflare Pages

Cloudflare Pages build trực tiếp từ source: đặt **Build command** là `npm run build` và **Build output directory** là `dist`. Không cần commit `dist/` hoặc `node_modules/`. Cấu hình các `VITE_*_URL` và `VITE_BASE_PATH` trong môi trường build của Pages; chúng là dữ liệu public được nhúng vào bundle. Mặc định, Vite tạo đường dẫn phù hợp tại root domain. Nếu host dưới subpath, đặt `VITE_BASE_PATH` (ví dụ `/edulab/`), với dấu `/` ở đầu và cuối.

## Khắc phục sự cố

- Nếu lệnh báo không tìm thấy `package.json`, hãy chuyển vào `D:\EduLab\EduLabHome` trước khi chạy npm.
- Nếu thay đổi `.env.local`, khởi động lại dev server; khi build production, tạo lại `dist/`.
- Nếu Lab không có URL hoặc URL sai giao thức, kiểm tra các biến tương ứng trong `.env.local`; chỉ HTTP/HTTPS được chấp nhận.
- Nếu font ngoài không tải được, trang vẫn dùng font dự phòng của hệ thống.

## QA và motion regression

`tests/motion.spec.js` lấy giá trị transform/SVG tại 0, 2 và 5 giây sau entrance, kiểm tra desktop/mobile, auto-start, preference giảm motion, focus và frame WebGL. Hero được quan sát liên tục 10 giây không cần nút Play. `tests/planet-foundation.spec.js` kiểm tra cold resume, teardown/reinit, texture lỗi, context loss thật, quality LITE, menu contrast và HUD tablet. Bộ regression còn kiểm tra responsive từ320 đến2560px, poster failure, JavaScript disabled và việc không còn request video/CDN hành tinh.

Chạy Vite tại port 5188 để tạo ảnh:

```powershell
npm run dev -- --port 5188
# Trong terminal khác:
$env:QA_URL = 'http://127.0.0.1:5188'
node scripts/capture-visuals.mjs
```

Tất cả output từ các lệnh này là generated QA artifact và bị ignore. Không dùng chúng làm baseline trong Git; kiến trúc và các invariant quan trọng được ghi trong `docs/PROJECT_CONTEXT.md`.

Đo hiệu năng trên production preview: build, chạy preview tại port 4188, đặt `QA_URL` tương ứng rồi chạy `node scripts/measure-performance.mjs`. Kết quả là đo cục bộ trên Chrome, không thay thế INP thực địa hoặc kiểm thử điện thoại thật.

## Thông tin & Chính sách

Mục `#faq` ("Thông tin & Chính sách EduLab") chỉ chứa nội dung đã được chủ dự án xác nhận: chủ sở hữu REVENGER STUDIO, bảo lưu mọi quyền; kênh liên hệ `huwnghiax0810@gmail.com` và `https://www.facebook.com/huwnghiax/`; cập nhật khi có tính năng, nội dung hoặc bản sửa lỗi, không có lịch cố định. Câu trả lời về dữ liệu mô tả đúng hành vi của mã nguồn (xem `docs/PROJECT_CONTEXT.md`, mục Data); khi thêm lưu trữ, biểu mẫu hay script bên thứ ba thì phải sửa câu trả lời đó trong cùng thay đổi. Không thêm cam kết thời hạn hỗ trợ, lịch phát hành hay thông tin pháp lý chưa được xác nhận.
