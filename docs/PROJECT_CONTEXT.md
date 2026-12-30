# EduLab Home — Project Context

## Identity

EduLab Home V5 Refined là portal tĩnh cho năm phòng Lab môn học — ChemLab, PhysicsLab, MathLab, BioLab, ITLab. Mỗi sản phẩm là một deployment độc lập; Home chỉ hiển thị metadata và liên kết đã cấu hình, không chứa source của chúng.

Số phòng Lab luôn là năm.

## Architecture

- Entry point: `src/main.js`; đây là nơi khởi tạo CSS và từng module theo thứ tự.
- Runtime: HTML, CSS, ES modules, Vite và Three.js cho Hero và Knowledge Nexus.
- Data: `src/data/labs.js` là nguồn duy nhất cho metadata/Lab URL; `src/data/artwork.js` chứa SVG dùng lại.
- UI modules: Discovery, FAQ, Interactions (ánh sáng theo con trỏ trên thẻ Lab), Navigation, Theme, Planet Hero, Living Universe và Nexus.
- `src/three/nexus-scene.js` sở hữu WebGL scene, render loop và disposal. `src/modules/nexus.js` chỉ tải scene khi gần viewport và giữ fallback HTML hoạt động.
- Runtime assets: logo và poster Earth/Venus/Mars nằm trong `public/assets/`. Hero dùng sphere Three.js thời gian thực; poster chỉ là fallback/loading khi WebGL chưa sẵn sàng hoặc bị lỗi. Không có pipeline video hay cutout CDN hành tinh.
- Thứ tự section: Hero `#top` → `#kham-pha-lab` → `#nexus` → `#faq` → footer. Bốn section `#bo-kham-pha` (Lab Explorer), `#ve-edulab` (Philosophy), `#cach-hoat-dong` (Timeline) và `#he-sinh-thai` (sơ đồ Hệ sinh thái) đã bị chủ dự án xóa hẳn vào 2026-11; không thêm lại, kể cả dưới dạng thu nhỏ hay animation. CTA cuối “Hành trình khám phá bắt đầu từ đây” đã bị bỏ có chủ đích; không thêm lại.
- `discovery.js` render thẻ Lab và danh sách sản phẩm ở footer (5 Lab). `index.html` chứa sẵn `<span data-lab-url="VITE_*_URL">`; plugin `staticLabLinks` trong `vite.config.js` biến năm Lab thành link tĩnh khi build, dùng URL cấu hình hợp lệ hoặc cùng fallback đã có trong `labs.js`, để điều hướng Lab vẫn hoạt động khi tắt JavaScript.
- Script inline trong `<head>` đặt `data-theme`, `data-motion` và class `anim` trước lần paint đầu tiên (tránh nháy giao diện). Logic preference của nó phải luôn khớp với `readPreference()` trong `motion-controller.js`.

## Typography

- Hero (EARTH/VENUS/MARS) dùng Prata — điểm nhấn display.
- `.section-title` cũng dùng Prata 400, để Hero và các phần bên dưới cùng một giọng. Font có subset tiếng Việt; giữ line-height đủ cho dấu chồng như “ể”, “ộ”.
- Nhãn kỹ thuật/eyebrow dùng Space Grotesk; nội dung dùng Be Vietnam Pro. Không tải thêm font ngoài bốn họ trong `index.html`.

## Minh họa năm Lab

`artwork.js` vẽ năm "bản khắc khoa học" bằng SVG nét mảnh, tính trực tiếp từ công thức. Chủ dự án đã bác bỏ hướng render 3D: không dùng khối 3D, đất sét hay ảnh sản phẩm cho các thẻ này. Bố cục khu vực Lab giữ như bản đầu (thẻ đầu rộng cả hàng, bốn thẻ sau hai cột đều).

Khung chung `plate()`: vành đo mờ, vạch chia, một chú thích ngắn và công thức. Các quan hệ phải giữ khi sửa:

- ChemLab: nguyên tử neon (Z = 10): lớp K có 2 electron, lớp L có 8, cộng ba orbital 2p vuông góc nhau. Electron là các chấm nét đứt chạy trên quỹ đạo; không thêm chấm nào khác, vì số chấm phải bằng 10.
- PhysicsLab: quả nặng trên lò xo dao động điều hòa và làm nguồn cho sóng tròn z = A·cos(kr − ωt)·e^(−r/L). Quả nặng, lò xo và mặt sóng dùng chung một đồng hồ.
- MathLab: hyperboloid một tầng x²/a² + y²/a² − z²/c² = 1, dệt hoàn toàn từ hai họ đường thẳng. Hai vành xoay ngược nhau làm eo mở ra và thắt lại, nhưng mỗi thanh luôn thẳng. Đây là mẫu chất lượng được chủ dự án duyệt.
- BioLab: chỉ một chuỗi DNA (chủ dự án không muốn tế bào hay vòng tròn, nên hình này không dùng vành đo chung). Xoắn phải, hai mạch lệch 2,5 rad để có rãnh lớn và rãnh nhỏ, 10,5 cặp base mỗi vòng, bước xoắn 3,4 lần bán kính. Purine là nửa dài hơn; A–T có 2 liên kết hydro, G–C có 3.
- ITLab: merge sort 16 giá trị qua bốn mức trộn, đặt trong cặp ngoặc nhọn; mỗi đường là đường đi thật của một giá trị. Thuật toán không bao giờ chạy lùi: xong thì giữ kết quả, dệt cũ trôi ra ở đáy, rồi hàng chưa sắp xếp được thả lại từ trên (chu kỳ 13 giây).

Màu theo `--lab-accent`, nét theo các lớp `.art-*`. `LAB_FRAMES[id]({ t, grow, lean })` trả lại toàn bộ đường nét ở thời điểm `t`; HTML tĩnh là khung hình hoàn chỉnh, nên hình vẫn đủ khi tắt JavaScript hoặc giảm chuyển động. `artwork-motion.js` chạy một vòng rAF cho cả năm hình: mỗi hình có đồng hồ riêng, chỉ chạy khi thẻ trong khung nhìn, tự dựng một lần khi gặp lần đầu, tối đa 60 lần vẽ/giây cho mỗi hình và 5 ms mỗi khung; trên màn hình nhanh hơn, các hình chia nhau các khung. Hình học không đổi được tính một lần (`LOBES`, `WAVE_ROWS`), số được tra từ `DECIMALS`, và mặt sóng loại nét khuất bằng đường chân trời thay cho 45 lớp che. Electron và chấm chạy (`.art-electrons`, `.art-runner`, `.art-mass`) vẫn là CSS với `.ambient`.

VỎ BOHR + ORBITAL 2p là ghi chú có chủ ý: quỹ đạo là mô hình Bohr để đếm electron, orbital mới là mô tả lượng tử. Không bỏ ghi chú này.

## Knowledge Galaxy

Ý tưởng: **một bó sợi, năm khoa học**. `strand-field.js` có 120 sợi trong một `LineSegments`; vertex shader tính vị trí từng sợi theo sáu dạng (`data-form` trên `#nexus-viewport`):

| Dạng | Cấu trúc | Quan hệ phải giữ |
|---|---|---|
| 0 | Năm dòng sợi quanh lõi, mỗi dòng một Lab (trạng thái nghỉ) | Đồng tâm với logo |
| 1 ChemLab | Ba orbital 2p | r = cos²θ, ba trục vuông góc, mỗi trục một sắc (trên thẻ Lab thùy được vẽ hẹp hơn một phần ba để còn thấy vỏ Bohr) |
| 2 PhysicsLab | Giao thoa hai nguồn cùng pha | Tổng hai sóng tròn; tối dọc các hyperbol đứng yên; sáu sợi cuối khoanh hai nguồn |
| 3 MathLab | Hyperboloid một tầng | Mỗi sợi luôn là đoạn thẳng |
| 4 BioLab | DNA dạng B | Xoắn phải, 10,5 cặp base mỗi vòng |
| 5 ITLab | Merge sort 16 giá trị | Dùng chung `SORT_LEVELS` với thẻ Lab |

- Mở màn (`GENESIS`): sợi và năm hạt Lab tỏa ra từ lõi, chỉ bắt đầu khi ít nhất 35% khung hiện ra. Chọn một Lab thì cấu trúc cũ se lại thành một bó sợi chung (`rope()`), rồi cấu trúc mới được dệt ra từ bó đó (`WEAVE`); đổi ý giữa chừng thì lần đan hiện tại kết thúc nhanh rồi mới sang dạng sau.
- Khi có cấu trúc: `is-woven` đưa logo về góc trên trái làm nút quay lại, `.nexus-form-note` ghi tên và một câu giải thích, bốn hạt còn lại dạt sang hai bên để không chạm vào hình.
- Để yên 9 giây thì Galaxy tự trình diễn cả năm cấu trúc (`TOUR`) rồi nghỉ. Trình diễn không chọn Lab nào và không đổi bảng thông tin; rê chuột vào một Lab hoặc chọn Lab thì dừng.
- Shader phải tránh phép không xác định trong GLSL (`pow` cơ số âm, `sqrt` số âm, `smoothstep` ngược biên): máy phát triển vẫn hiện đúng nhưng GPU di động có thể ra NaN.
- Giảm chuyển động: không mở màn, không trình diễn; chọn Lab thì cấu trúc hiện ngay và đứng yên.
- Node: cầu, halo, vòng ngoài và nhãn sprite cỡ cố định theo pixel, nằm trên một mảng mềm cùng màu nền (`halo` phải trùng màu nền hiển thị thật của mục Nexus: `#081922` và `#e8eee6`) để sợi và quỹ đạo không bao giờ cắt qua chữ; logo tâm mờ đi rồi hiện ở góc thay vì trượt qua tên Lab (ẩn khi canvas hẹp hơn 520px, vì hàng nút `.galaxy-controls` đã đảm nhiệm). Con trỏ lướt qua làm sợi rung. Hover/focus trên nút HTML và trên canvas đồng bộ hai chiều qua `highlight()` và `.is-hinted`.
- Màu lấy từ `PALETTES`; `MutationObserver` trên `data-theme` vẽ lại màu và nhãn khi đổi theme.
- Kích thước và tâm: camera là **orthographic**, nên mọi quỹ đạo nghiêng luôn đồng tâm với lõi (camera phối cảnh sẽ kéo tâm các ellipse xuống dưới logo). `resize()` chọn tỷ lệ pixel/đơn vị để hệ vừa vùng phía trên `.galaxy-controls`, đặt tâm hệ vào giữa vùng đó và ghi `--nexus-core-y` cùng `--nexus-core-size` cho huy hiệu HTML. Parallax theo chuột chỉ xoay mặt phẳng quanh tâm. Muốn đổi kích thước thì chỉnh chiều cao `.nexus-viewport`, không scale bằng CSS.
- `.nexus-canvas` phải có `width: 100%; height: 100%`. `renderer.setSize(..., false)` không đặt cỡ CSS; nếu thiếu, ở DPR > 1 (ví dụ Windows scaling 125%/150%) canvas hiển thị theo kích thước nội tại (khung × DPR), và hình WebGL lệch khỏi huy hiệu HTML khoảng 100–200px. Test "share one rendered centre" đo tâm từ pixel thật (viền huy hiệu, vòng lõi WebGL, quỹ đạo ITLab) ở DPR 1 và 1.25, với sai lệch tối đa 3px.
- Huy hiệu tâm hiển thị **logo EduLab chính thức đầy đủ**, không cắt (quyết định của chủ dự án). Cỡ huy hiệu bằng `1.24 ×` đơn vị quỹ đạo, khoảng 108px ở 1440×900; các vòng lõi WebGL (0.69 / 0.76–0.82 / 0.93) bao quanh nó. Test E2E khóa cỡ này trong khoảng 98–120px để phát hiện Galaxy bị co lại hoặc tràn khung.

## Motion lifecycle

`src/modules/motion-controller.js` là nguồn state chung. Nó dùng ba preference:

- `auto`: tôn trọng `prefers-reduced-motion`.
- `reduce`: preference accessibility rõ ràng, lưu `edulab-reduce-motion=true`.
- `allow`: motion được người dùng cho phép, lưu `edulab-reduce-motion=false`.

`initializeMotionSystem()` chỉ chạy một lần sau khi module đã gắn listener. `living-universe.js` tạm dừng motion trang trí cho section ngoài viewport; Hero và Nexus tự xử lý visibility/tab riêng. Không gắn motion engine vào button UI.

Cách thêm motion trang trí mới: đặt nó trong một `main > section` và gắn class `.ambient`. CSS giữ `.ambient` ở trạng thái paused, chỉ chạy dưới `.motion-running`, class mà `living-universe.js` bật khi section nằm trong viewport, tab hiển thị và `canAnimate` đúng. Không tạo vòng `requestAnimationFrame` hay preference riêng. Dùng `animation-delay` âm để chọn frame tĩnh có ý nghĩa khi motion bị giảm.

### Lịch sử P0

UI Play/Pause cũ từng lưu `edulab-motion`. Khi bỏ nút này, có một phiên bản đã coi `prefers-reduced-motion: reduce` của Windows là lệnh dừng tuyệt đối và bỏ qua `running` mà người dùng đã chọn, khiến homepage đứng yên. Bản sửa là mô hình `auto`/`reduce`/`allow` dưới đây.

### Invariant P0

Một Windows có thể trả `prefers-reduced-motion: reduce`. V5 cũ có thể lưu `edulab-motion=running`; trạng thái này biểu thị người dùng đã chọn cho phép motion và được migrate sang `allow`. Ngược lại, `edulab-motion=paused` cũ không được âm thầm làm website tĩnh sau khi UI Play/Pause đã bị bỏ. Explicit `reduce` mới luôn được tôn trọng.

Khi sửa motion, chạy `npm run test:e2e` và kiểm tra: system reduce, legacy running/paused, explicit allow/reduce, reload, Hero switching, section visibility và Nexus lifecycle.

## Data (kiểm toán 2026-11-16)

Cơ sở cho câu trả lời về dữ liệu trong mục Thông tin. Kiểm tra trên source và trên HTML production:

- `localStorage`: `edulab-theme` (sáng/tối) và `edulab-reduce-motion` (giảm chuyển động); `edulab-shin` (`quiet` = nói ít, `off` = ẩn, không có = bình thường; chỉ ghi khi người dùng đổi lựa chọn); `edulab-motion` là khóa cũ chỉ được đọc để migrate. Không dùng `sessionStorage`, cookie hay IndexedDB.
- `fetch` duy nhất là file tĩnh cùng nguồn: texture hành tinh và mô hình `shin.glb`. Không có biểu mẫu, tài khoản, beacon, analytics hay script bên thứ ba trong source; HTML production không có beacon được chèn thêm.
- Yêu cầu tới bên thứ ba khi tải trang: Cloudflare Pages (hosting), Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`). Hero foundation đã bỏ CloudFront và video/cutout cũ. Liên kết ra ngoài: năm Lab, `mailto:` và Facebook. Mục Dữ liệu trong HTML đã cập nhật theo thay đổi này.
- Test `information and policies state the confirmed facts…` khóa đúng hai khóa `localStorage` có mặt khi người dùng chưa chỉnh Shin và việc không có cookie.

## Shin, mèo đồng hành

Nhân vật do chủ dự án chọn: mèo chibi trắng và xanh. File nguồn Blender, script dựng hình và script xuất GLB nằm ngoài repo, tại `D:\EduLab\Shin-Mascot`; repo chỉ chứa `public/assets/shin/`.

- `src/data/shin.js`: lời thoại và bảng ngữ cảnh (selector → clip + câu). Mục hẹp đứng trước mục rộng. Câu tối đa 72 ký tự và phải đúng sự thật.
- `src/three/shin-puppet.js`: tư thế (`fly`, `fall`, `stand`, `sit`, `lie`, `walk`, `hang`), 34 clip, 18 biểu cảm và lò xo cho 24 khớp. Khóa hình được nội suy đơn điệu (`sample()`) và trọng số tư thế có quán tính, nên chuyển động đi xuyên qua khóa, không khựng ở từng khóa. Không đụng WebGL nên kiểm thử bằng Node. Clip diễn về phía mục tiêu: `mirror()` lật trái phải. Mắt quay trước, rồi đầu, rồi thân. Trục xương theo Blender: x gật, y nghiêng, z xoay, mặt hướng −y.
- Hoạt cảnh ngắn: `SHIN_SKITS` (đuôi, đẩy nút, chải lông, ngân nga, hắt hơi, bắt sao…) là chuỗi nhịp gồm clip, hướng nhìn, nét mặt và câu nói; `perform(dt)` trong `shin.js` chạy từng nhịp. Thêm hoạt cảnh mới chỉ cần thêm dữ liệu, unit test kiểm tra tên clip và độ dài câu.
- `src/three/shin-scene.js`: canvas nhỏ 200px (156px trên cảm ứng), bốn draw call. Mắt, lông mày, miệng được vẽ bằng shader trên một miếng mặt (UV = mét trên khuôn mặt), nên chớp mắt và đổi biểu cảm không cần blend shape. Không có vòng lặp riêng.
- `src/modules/shin.js`: vòng lặp duy nhất, bay theo con trỏ, sống trên trang, bong bóng, tùy chọn. Đọc được ở `data-state` (`follow`, `guide`, `rest`, `out`, `peek`, `still`), `data-perch` (`approach` → `ready` → `drop` → `ground` → `crouch` → `leap` hoặc bay đi), `data-pose` và `data-act`.
- `src/modules/shin-perches.js`: chỗ đậu. Bảng `SHIN_PERCHES` trong `src/data/shin.js` liệt kê selector có mép trên đáp được; thêm chỗ mới chỉ cần thêm một dòng. Chỗ đậu chỉ được dùng khi thân Shin không đè lên dòng chữ, nút, tên Lab vẽ trong Galaxy hay con trỏ; chật thì Shin nhỏ lại (0,86 → 0,55), không vừa nữa thì bỏ qua.
- Tiếp xúc: mỗi khung hình `scene.contact()` đo điểm thấp nhất của bàn chân, mông, bụng trên rig đã tạo dáng, rồi đặt điểm đó đúng mép. Không chỉnh tay độ lệch cho từng tư thế. Khi đang đậu, lớp `.shin` chuyển sang `position: absolute` để cuộn cùng khung hình với trang.
- Vị trí mép lưu theo tọa độ trang, chỉ đo lại khi có `resize`, chuyển động CSS, `ResizeObserver`, con trỏ làm nghiêng thẻ, hoặc mỗi 0,5 giây.
- Lớp trước/sau: ló đầu sau thẻ là `clip-path` cắt đúng mép; bay sau lõi Galaxy là `mask-image` khoét hình tròn của lõi; header (z-index 100) luôn nằm trên Shin (95).
- Câu nói đi sau diễn xuất: nhìn, phản ứng, yên vị rồi mới nói (`cue`, `answer()`). Bong bóng chọn phía ít che nhất; vẫn che chữ thì Shin im lặng, bay nhanh thì bong bóng tắt.
- Nấp sau thẻ (`hide()`): nhún → nhảy vòng ra sau → tai bò dọc mép → ló mặt, hai bàn chân trước là điểm ghim vào mép → nhảy lên lại. Cú nhảy không vượt quá khoảng trống dưới header (`leap(…, room)`); bay xa thì `route()` vòng qua chỗ ít chữ.
- Đáp xuống dây giữa hai phần thì phát `edulab:string-pluck`, `section-strings.js` cho dây rung và `stringOffset()` cho Shin nhún theo.
- Lời nói theo thứ tự: nhìn → phản ứng → nói. Không nói khi đang bay.
- Vật lý thuần (cú nhảy, bước chân) ở `src/utils/shin-physics.js`.
- Canvas di chuyển bằng `transform`, `pointer-events: none`: Shin không bao giờ nhận hay chặn click. Con trỏ vào nút nằm dưới Shin thì Shin bay đi; phím Tab tới nút Shin đang ngồi thì Shin nhường chỗ.
- Vòng lặp dừng khi tab ẩn, khi ẩn Shin và khi giảm chuyển động; vẽ cách khung khi ngủ hoặc nấp ở mép. Máy chậm: chuyển động theo giờ thật và vẽ ở mọi khung trang có; chỉ bớt khung (mỗi 2 hoặc 3 khung) khi đo được chính Shin làm trang chậm. Trang khựng một nhịp thì Shin đi tiếp từ chỗ cũ, không nhảy bù.
- Giảm chuyển động: Shin ngồi yên ở góc trái, chỉ đổi nét mặt và câu nói. Cảm ứng: không có hover nên Shin nấp ở mép phải, ló ra khi chạm vào nội dung, chạm vào Shin hoặc sang mục mới. Khi ngồi yên, bong bóng không được che dòng chữ nào: nó trượt dọc theo thân Shin để tìm chỗ trống, không có chỗ thì im lặng.
- Chromium bỏ mất lệnh cuộn mượt thứ hai nếu lần cuộn trước chưa xong; `navigation.js` lặp lại mọi lệnh nhảy trong trang ở khung hình kế tiếp. Đừng bỏ đoạn này.
- Shin là trang trí (`aria-hidden`): câu nói chỉ nhắc lại điều trang đã có, không được đưa thông tin riêng vào đó. Nút tùy chọn thì dùng được bằng bàn phím và trình đọc màn hình.
- Tải sau sự kiện `load`, lúc trình duyệt rảnh. Không tải mô hình nếu người dùng đã ẩn Shin. Lỗi tải hoặc không có WebGL thì Shin và nút tùy chọn biến mất, trang không đổi.

## Motion bổ sung (premium.css)

Tất cả chỉ dùng transform/opacity và tắt dưới `[data-motion="off"]`: ánh sáng theo con trỏ trên thẻ Lab (`interactions.js`, một listener ủy quyền), sheen trên nút chính, dấu cộng gập thành dấu trừ ở accordion, và Hero lùi dần khi cuộn bằng `animation-timeline: scroll()` (chỉ ở trình duyệt hỗ trợ; nơi khác Hero đứng yên như cũ). Không thêm thư viện animation.

Đường phân cách giữa các section là dây đàn thật (`section-strings.js`): chín dạng dao động của dây được gảy, biên độ giảm theo 1/n², dạng cao tắt trước. Dây rung khi vào khung nhìn lần đầu và khi con trỏ cắt ngang, rồi về đúng đường thẳng và dừng rAF.

## Evolution layer V6 (evolution.css, 2026-11)

Lớp nâng cấp nằm sau `premium.css`, chỉ dùng transform/opacity hoặc các thuộc tính độc lập `translate`/`rotate`/`scale` để không xung đột với `transform` của scroll reveal (`.motion-item`). Tất cả tắt dưới `[data-motion="off"]`; không thêm gradient hay thư viện.

- `hero-particles.js`: một canvas 2D (không phải WebGL thứ hai) sau `.planet-shade`, `pointer-events: none`, chỉ dành cho màn hình ≥ 768px có chuột/trackpad (`hover: hover` và `pointer: fine`). Hạt trôi quanh điểm gốc, tránh con trỏ có quán tính, nối đường mảnh khi gần nhau; click vào vùng trời trống (không phải link/button) tạo burst. Canvas chỉ được tạo khi trang đã `load` và rảnh (`requestIdleCallback`), vì riêng việc khởi tạo context 2D đã tạo long task lúc khởi động. Một vòng rAF, chỉ chạy khi Hero trong viewport, tab hiển thị và `canAnimate`; giảm motion thì giữ một frame tĩnh. Đường nối và điểm được gom theo mức opacity để mỗi frame chỉ có vài lệnh vẽ. Điện thoại/màn hình cảm ứng không tạo canvas (đo với CPU chậm 4×: +~340ms long task mà không có hover để tương tác); Hero ở đó giữ nguyên 3D hành tinh và mọi điều khiển.
- `click-feedback.js`: một listener `pointerdown` ủy quyền, hiệu ứng theo ngữ cảnh (ripple cho CTA/nút chính, vòng quỹ đạo cho hành tinh, xung viền cho thẻ Lab, xoay icon theme, lò xo icon FAQ, nhấn nhẹ cho link). Không `preventDefault`, không chờ animation; phần tử hiệu ứng tự xóa.
- `interactions.js`: ngoài ánh sáng theo con trỏ còn tính tilt ≤ 4° thành một trục-góc ghi vào `--tilt` cho thuộc tính `rotate`; reset khi rời thẻ. Chỉ chuột và khi motion bật; bàn phím có lift tương đương qua `:focus-within`.
- Scroll storytelling thuần CSS (`animation-timeline: view()`, trong `@supports`, chỉ từ 768px trở lên): artwork thẻ Lab trôi theo chiều sâu, emblem xoay, tiêu đề section sáng dần từ `--text-muted` lên `--text-primary`. Không animation nào đưa opacity về 0, nên cuộn nhanh không làm mất nội dung; trình duyệt không hỗ trợ giữ trạng thái tĩnh.
- Bài học hiệu năng: đừng đọc `scrollHeight`/layout trong lúc khởi tạo module. Một lần đồng bộ thanh tiến trình lúc khởi động (kể cả trong rAF) đã làm long task khởi động trên mobile tăng ~4 lần; `navigation.js` vì vậy giữ nguyên bản cũ.
- Thông tin & Chính sách: accordion dạng thẻ có số thứ tự (CSS counter), thanh nhấn trái khi mở. Footer: tiêu đề cột có vạch nhấn, đường sáng mảnh ở mép trên. Nội dung chính sách không đổi.

### Ghi chú test con lắc (đã đóng)

Test “ambient artwork visibly changes…” từng thất bại ngẫu nhiên ở PhysicsLab. Đo trên baseline: animation luôn `running` và `currentTime` tăng đúng, nhưng con lắc dao động tuần hoàn (alternate 3.2s) nên hai mẫu đơn lẻ ở ~2.1s/~5.2s có thể nằm đối xứng quanh điểm quay đầu và cho cùng góc (3/12 lần dưới ngưỡng). Đây là lỗi lấy mẫu của test, không phải lỗi animation; test nay lấy mẫu mỗi 250ms trong từng cửa sổ 0–2s và 2–5s với cùng ngưỡng.

## Planet engine

Quyết định của chủ dự án ngày 26/12/2026: **không video; Hero phải là 3D thời gian thực**. Hero không dùng video, GIF, chuỗi frame render sẵn hay PNG phẳng xoay.

- `data/planets.js`: nội dung chữ, góc nhìn (`pitch`, `phase`), độ nghiêng trục, tốc độ quay minh họa, ánh sáng, khí quyển, texture và cấu hình camera/đèn chung.
- `three/planet-assets.js`: mỗi hành tinh là một sphere với một shader bề mặt (ngày/đêm, địa hình từ normal map, phản chiếu trên biển, mây có bóng, đèn thành phố, viền khí quyển) và một lớp hào quang. Texture phải là equirectangular 2:1 qua HTTP(S); lỗi texture thì giữ sphere có màu cơ bản. Hành tinh chưa được chọn chỉ tải map 1024 px; `setFeatured()` mới tải độ phân giải đầy đủ của tier. Tải lỗi thì lần chọn sau thử lại.
- `three/planet-quality.js`: HIGH/BALANCED/LITE theo width, Save-Data, cores và memory; chỉ hạ tier khi 120 frame liên tiếp chậm, bỏ qua các khoảng dừng trên 250 ms. LITE vẫn quay, chỉ giảm DPR/geometry/texture và bỏ hào quang cùng nền sao.
- `three/planet-scene.js`: một camera, một renderer, ba model và một rAF giới hạn 60 FPS theo thời điểm đến hạn (để màn hình 75/90/144 Hz không bị tụt nhịp). Chuyển hành tinh bằng lò xo tắt dần tới hạn; `place()` kéo giãn từng hành tinh dọc theo tia nhìn để chúng lướt qua nhau mà không cắt xuyên. Đường chân trời được tính từ vị trí thật của đoạn chữ trong DOM, nên hành tinh không đè lên chữ.
- `modules/planet-hero.js`: UI, listener, visibility và motion state. `initPlanetHero()` trả disposer; `getPlanetHeroState()` trả snapshot chẩn đoán.
- Poster `public/assets/planet-*.webp` được chụp từ chính engine này để khi chuyển sang canvas không bị giật hình. Đổi camera, ánh sáng hoặc texture thì phải chụp lại poster.

- Bình minh: hành tinh vừa chọn đến từ phía đêm (`nightPosition`) rồi mặt trời lên trong `dawnSeconds`; camera có parallax nhẹ theo con trỏ. Tên hai hành tinh bên cạnh chỉ hiện lại sau khi các hành tinh đã đi qua. Giảm chuyển động thì đứng yên ở ánh sáng cuối.
- Khởi tạo: hành tinh ẩn khi `assetState` là `loading` (poster đang che). `prepare()` biên dịch shader bất đồng bộ (`compileAsync`) rồi tải từng texture lên GPU ở từng tác vụ riêng, trước khi gắn vật liệu.
- Phần nối với trang: `.planet-hero::after` có lớp sáng khí quyển theo theme (`--horizon-near`, `--horizon-far`).
- `.planet-lede` là phần tử LCP: hoạt ảnh vào trang chỉ được dịch chuyển nó, không được đặt `opacity: 0`.

### Nguồn texture

`scripts/build-planet-maps.py` dựng lại toàn bộ `public/assets/planets/` từ nguồn gốc.

| Map | Nguồn | Tính chất |
|---|---|---|
| Trái Đất: bề mặt, đèn đêm | NASA GIBS: Blue Marble Shaded Relief & Bathymetry, VIIRS City Lights 2012 | Dữ liệu thật |
| Trái Đất: mây | NASA GIBS: VIIRS SNPP + NOAA-20 True Color, 22/9/2023 | Tách từ ảnh thật của một ngày |
| Sao Hỏa: bề mặt, địa hình | NASA Mars Trek/USGS: Viking MDIM 2.1, MOLA | Dữ liệu thật, màu được chỉnh lại, độ nổi được phóng đại |
| Sao Kim | Tạo bằng thuật toán | **Minh họa** tầng mây, không phải ảnh quan sát hay bản đồ bề mặt |

Tốc độ quay, khoảng cách và kích thước tương đối giữa các hành tinh chỉ để minh họa.

## Configuration and deployment

- Copy `.env.example` to `.env.local` để đặt `VITE_*_URL` cho các Lab.
- Liên hệ chính thức (email và Facebook của chủ dự án) nằm tĩnh trong `index.html`, ở mục Thông tin và footer. Không thêm số điện thoại, trang chính sách hay kênh khác khi chưa có dữ liệu thật.
- Chỉ HTTP/HTTPS là URL hợp lệ. Các biến `VITE_*` là public khi build.
- Cloudflare Pages build từ source với `npm run build` và publish `dist`.
- `VITE_BASE_PATH` chỉ dùng khi deploy dưới subpath.

## Quality gates

```powershell
npm run build
npm run test:e2e
```

`artifacts/`, `dist/`, test reports và cache là output local ignored; không dùng làm fixture hoặc source of truth.

## Known limits

- Poster cục bộ vẫn cần cho fallback. Không được khôi phục video làm đường thay thế ẩn.
- Map 4096 px của hành tinh đã xem được giữ trong bộ nhớ GPU tới khi rời trang, kể cả khi tier bị hạ.
- Three.js bundle vượt ngưỡng cảnh báo 500 kB của Vite.
- Playwright có ba project `chromium`, `firefox`, `webkit`; `npm run test:e2e -- --project=chromium` chạy riêng Chrome. WebKit trên Windows không phải Safari thật; thiết bị vật lý chưa được kiểm thử.
