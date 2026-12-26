# EDULAB HOME — 3D FOUNDATION HANDOFF

Ngày: 26/12/2026. Agent: Codex. Phạm vi: engineering foundation local trong `D:\EduLab\EduLabHome`; chưa phải bản phát hành hoặc artwork cinematic cuối cùng.

Quyết định mới của owner **không dùng video** thay thế các đề xuất tối ưu/pre-render video trong `EDULAB_HOME_CODEX_AUDIT.md`. Báo cáo audit được giữ nguyên như bằng chứng lịch sử. Không gọi Blender hoặc Antigravity; không push/deploy. Ponytail được áp dụng: tái sử dụng Three.js và motion controller hiện có, không thêm framework/dependency/plugin.

## 1. Kiến trúc hiện tại

```text
main.js
  ├─ planet-hero.js: UI, preference/visibility, async mount, disposer
  │    └─ import planet-scene.js: một renderer/camera/rAF cho cả ba sphere
  │         ├─ data/planets.js: definitions và cấu hình scene
  │         ├─ planet-assets.js: model factory, GPU assets và texture fallback
  │         └─ planet-quality.js: chọn/cap/downgrade quality
  ├─ motion-controller.js: auto / reduce / allow, storage và legacy migration
  ├─ hero-particles.js: Canvas2D trang trí đã có, có visibility gate riêng
  └─ nexus.js → nexus-scene.js: scene Nexus độc lập, lazy khi gần viewport
```

Hero dùng sphere thật với position/normal/vertex colour3D, `MeshStandardMaterial`, perspective camera và directional/ambient lights. Cả ba model luôn có rotation độc lập khi motion được phép; đổi lựa chọn chỉ đổi target pose/scale, không tạo lại renderer/model. Tilt của trục khác với rotation của rotor. Bề mặt procedural là minh họa kỹ thuật, **không phải địa hình/đám mây thực hoặc bản đồ đúng địa lý**. Vận tốc minh họa không đại diện tỷ lệ ngày quay.

Nexus giữ nguyên thiết kế, camera orthographic, logo, controls và fallback. Có tối đa một renderer Hero và một renderer Nexus khi cả hai được mount; không hợp nhất hai scene không liên quan. Không tạo thêm context cho từng planet.

## 2. Đối chiếu 11 findings của audit

| Audit | Xử lý trong foundation |
|---|---|
| AUD-01 — video cold resume | Pipeline cũ đã bỏ. Renderer mới xử lý cold reduce→allow cho planet đang chọn, không cần reload/chuyển planet |
| AUD-02 — menu light contrast | Rule trắng của active Hero link chỉ áp cho desktop; mobile overlay dùng màu theo theme |
| AUD-03 — Nexus tablet clip | Column HUD không giữ wrap/basis của row selected state; actions nằm trong HUD, không giấu reset/CTA |
| AUD-04 — video/poster fidelity | Mismatch video không còn áp dụng. Fidelity cinematic chưa hoàn thành; giao Claude qua material/model factory |
| AUD-05 —26,3MB media | Bỏ sáu img cutout dùng chung ba PNG lớn và toàn bộ nguồn MP4; chỉ còn poster cục bộ và renderer/assets nội bộ |
| AUD-06 — Nexus startup long tasks | Đo lại, không tự quy nguyên nhân shader/GPU hoặc rewrite Nexus. Shared Three.js nay được Hero dùng trước |
| AUD-07 — Hero/lower transition | Deferred cho art direction Claude; không remake lower sections |
| AUD-08 — Lab mobile density | Deferred; artwork/card structure giữ nguyên |
| AUD-09 — Bio artwork | Deferred; không tạo SVG/Blender mới |
| AUD-10 — orbit instructions | Copy đổi sang điểm sáng/tên môn học cho khớp raycast node và button; không mở rộng hit area orbit |
| AUD-11 — CSS cascade | Sửa đúng rule gây bug, loại CSS chỉ dành cho video/cutout. Consolidation toàn cục/gradient cũ deferred |

Không triển khai ba giả thuyết U1/U2/U3 của audit như thể đã được xác nhận. U1 về encode video nay không còn liên quan runtime Hero; iOS thật, pin/GPU và soak test dài vẫn cần kiểm tra riêng.

## 3. Trách nhiệm module

| Module | Ownership |
|---|---|
| `src/data/planets.js` | Planet order/text, axial tilt, rad/s, palette/roughness/texture/atmosphere, camera/lights/transition/maxFPS |
| `src/three/planet-assets.js` | Tạo model, load/validate texture, quality geometry, dispose GPU resource; không sở hữu scheduler hoặc UI |
| `src/three/planet-quality.js` | Pure quality heuristic và cửa sổ downgrade; có unit test |
| `src/three/planet-scene.js` | Renderer/camera/lighting, target layouts, delta time, one rAF, resize/DPR, context recovery, scene disposal |
| `src/modules/planet-hero.js` | Button/text/poster, async import guard, idempotent init/dispose, đọc motion state và visibility |
| `src/modules/motion-controller.js` | Nguồn preference duy nhất; không sửa semantic hoặc storage keys |
| `src/main.js` | Init một lần sau khi gắn modules; gọi Hero disposer khi HMR |

`getPlanetHeroState()` là snapshot chẩn đoán đọc được, không cung cấp renderer/material mutable cho UI. Trong dev, import module có cùng URL/module instance với ứng dụng; không trộn phiên bản Vite HMR khi đang đo/test. Build production không cần global debug object.

## 4. Rendering lifecycle

1. HTML có Earth poster và các nút/typography hoạt động độc lập với renderer. JS xác lập selection và fallback.
2. Module động nạp Three.js/scene. Guard ngăn import muộn mount sau dispose và ngăn init lặp tạo nhiều scene.
3. Engine tạo camera, lights và ba model, fit layout vào Hero, vẽ frame đầu. UI nhận ready và chuyển từ poster sang canvas.
4. UI truyền `{visible, canAnimate}`: kết hợp Hero IntersectionObserver, tab hidden và preference chung.
5. Motion on + visible: một rAF, giới hạn render60FPS. Rotor cộng `angularVelocity × elapsedSeconds`; transition dùng damping theo thời gian. Không dùng số frame làm tốc độ quay.
6. Reduce: cancel rAF, snap selection target và vẽ một frame khi cần. Hidden/outside viewport: cancel rAF, không chạy catch-up khi quay lại.
7. Context loss: `preventDefault`, cancel loop, canvas bị ẩn và local fallback hiện; giữ scene/model/selection. Restored: Three.js phục hồi GL resources, fit/vẽ lại cùng canvas và resume theo state hiện tại.
8. Dispose: cancel rAF, abort events, disconnect observers, dispose model GPU assets/renderer, release context, remove canvas. Texture đến muộn bị dispose, không gắn vào model đã hủy.

Không gắn lifecycle vào nút Play. Không lưu quality vào localStorage. Không khôi phục `edulab-motion=paused` làm lệnh freeze; legacy running và explicit allow/reduce giữ nguyên.

## 5. Planet definitions và scene configuration

Mỗi definition hiện có `title`, `name`, `lede`, `axialTilt` (độ), `angularVelocity` (rad/s), `phase` (rad), `colours`, `roughness`, `atmosphere`, `texture`.

- `axialTilt` áp trên axis group; Venus dùng trục gần đảo chiều, thay vì giả xoay ngược một ảnh phẳng.
- `rotor.rotation.y` sở hữu chuyển động bề mặt; đổi phase/speed ở definition, không viết loop mới.
- `PLANET_SCENE.camera` cấu hình FOV/distance/near/far.
- `PLANET_SCENE.lights` cấu hình ambient/key intensity và key position. Muốn thêm/đổi loại đèn, chỉnh phần dựng scene, giữ scheduler và lifecycle.
- `transitionRate` điều khiển damping; `maxFPS` là cap render, không phải cam kết FPS phần cứng.

Planet order và text được nhập chung từ definitions vào UI; không tạo bản sao metadata ở renderer hoặc CSS.

## 6. Texture và material loading

Baseline hiện không dùng ảnh làm texture. Poster 1920×1086 và cutout2048×2048 trong audit **không có projection phù hợp để bọc lên sphere**, nên không tái sử dụng theo cách đó.

Texture tùy chọn có dạng `{url, projection: 'equirectangular'}`. URL được resolve theo `document.baseURI`, chỉ cho HTTP(S); ảnh phải có aspect2:1 (dung sai .05). Colour map đặt `SRGBColorSpace`. Thiếu ảnh, ảnh hỏng, projection sai hoặc kích thước sai giữ `MeshStandardMaterial` procedural, báo một asset warning và không dừng quay sphere.

Việc thêm normal/roughness/cloud maps hoặc KTX2 cần mở rộng tại asset/model factory và đặt đúng color space cho từng loại map; chưa có KTX2 decoder hay dependency mới trong foundation. Không coi kiểm tra2:1 là chứng minh nội dung ảnh đúng địa lý; artist vẫn phải kiểm tra projection, orientation và seam.

## 7. Thay geometry/material mà không viết lại lifecycle

`mountPlanetScene(hero, options)` chấp nhận `definitions`, `configuration`, `createModel`, `onStateChange`, `onAssetError`.

Contract cho `createModel({definition, quality, onInvalidate, onAssetError})`: factory trả đồng bộ model root; asset bất đồng bộ gắn vào root đó và phải tự hủy nếu đến sau dispose.

- `object`: Object3D root cho engine đặt position/scale.
- `rotor`: Object3D con cho engine cập nhật axial rotation quanhY. Axis tilt có thể dựng trong factory như baseline.
- `setQuality(profile)`: cập nhật geometry/maps/layers cần thiết và dispose resource cũ.
- `assetState`: trạng thái chẩn đoán, không dùng để thay cơ chế motion preference.
- `dispose()`: idempotent; hủy mọi geometry/material/texture do factory sở hữu.

Claude có thể thay SphereGeometry bằng geometry được duyệt, đổi material/shader hoặc gắn cloud shell trong factory. Không đưa root-layout transform và rotor animation vào cùng một node khiến selection ghi đè rotation. Gọi `onInvalidate()` sau asset tải xong để static reduced-motion frame cập nhật được; asset lỗi gọi `onAssetError()` và giữ model dùng được.

## 8. Animation và transitions

Engine giữ ba model, mỗi model có góc quay riêng, kể cả khi đang là side planet. Selection mới cập nhật cả text/labels và target3D; rapid switching dùng pose hiện tại làm điểm xuất phát. Damping không tạo tween library hoặc loop riêng. Khi reduce đang bật, target được snap, không chờ animation kết thúc để controls hoạt động.

Art direction có thể chỉnh tốc độ, axial presentation, framing/targets và easing rate. Không thay cách tích phân `rad/s × seconds` bằng increment/frame. Không dùng spritesheet, ảnh sequence, GIF hoặc video để giả chuyển động3D.

## 9. Quality-tier behavior

| Tier | DPR cap | Sphere segments/rings | Rim atmosphere | Motion |
|---|---:|---|---|---|
| HIGH |1,5|96/64|Có|Sphere quay realtime|
| BALANCED |1,25|64/40|Có|Sphere quay realtime|
| LITE |1|32/20|Không vẽ|Sphere quay realtime|

Width<600, Save-Data hoặc memory/cores≤4 chọn LITE. Desktop rộng≥1280 và cores≥8 có thể HIGH; còn lại BALANCED. API thiếu memory/cores dùng giá trị mặc định, không giả là đã đo GPU.

Sau120 rendered-frame intervals, trung bình>24ms ở HIGH hạ xuống BALANCED; >34ms ở BALANCED hạ LITE. Không nâng lại trong cùng scene để tránh dao động. Resize có thể hạ cap; scene mới/reload đánh giá lại. Đây là heuristic cấu hình được, không phải chứng nhận thiết bị. Reduced motion là preference riêng và có quyền dừng motion trên mọi tier.

## 10. Asset requirements cho giai đoạn Blender/artwork

Chưa gọi Blender và chưa xác minh một workflow xuất cụ thể. Khi thêm asset đã được duyệt:

- Geometry cần center/origin/unit/orientation nhất quán; baseline contract dùng radius1 trước root scale.
- Colour textures cho sphere phải có projection phù hợp, orientation/UV seam được kiểm tra; không dùng ảnh chụp/render toàn hành tinh làm colour map.
- Xác định loại map và color space; có mức resolution phù hợp mobile, quyền sử dụng rõ và file budget trước khi tích hợp.
- Tách cloud/atmosphere nếu cần quay/quality riêng; chỉ thêm khi có mục tiêu visual rõ và đo được chi phí.
- Nếu dùng GLB/GLTF, loader/resources mới thuộc model factory; bổ sung abort/dispose/error handling và regression. Foundation chưa tích hợp hay tuyên bố đã test loader này.
- Không bake chuyển động thành video/spritesheet để thay rotor engine.

## 11. Shader extension points

`planet-assets.js` chứa material bề mặt và rim shader cơ bản. Rim hiện là hiệu ứng minh họa, không mô phỏng scattering khí quyển hoặc cloud vật lý. Claude có thể thay shader/material, thêm uniforms cho light/scattering/cloud trong factory và cấu hình definition. Material mới vẫn phải có dispose, static redraw khi giảm motion và variant/tắt lớp phụ ở LITE. Không thêm một animation scheduler trong shader integration.

## 12. Performance measurements

Build baseline được tạo trước chỉnh sửa ngoài repo; hash bundle chính khớp baseline audit. Build foundation thành công,35 modules; Three.js nay là shared chunk549,31KB/gzip136,25KB, Hero scene7,30KB/gzip3,43KB, Nexus scene7,79KB/gzip3,60KB. Cảnh báo chunk>500KB vẫn tồn tại, không bị suppress. Cảnh báo poster relative của baseline không còn.

Script `scripts/measure-performance.mjs` đo production preview, CDP wire bytes, LCP/CLS/long tasks/Event Timing, rAF intervals và submitted WebGL frames/draw calls. `QA_OUTPUT` đưa output ra ngoài repo; `QA_CPU_RATE=4` bật CPU throttle; `QA_BASELINE=true` cho snapshot trước đổi renderer. Không gọi submitted frame là GPU completion time hoặc field INP.

Đã chạy8 navigation cho so sánh đầu và4 navigation đo lại foundation trên build cuối `planet-scene-D_LhVUD-.js`. Bảng dưới dùng baseline ban đầu và foundation cuối, Chrome159.0.8154.113, DPR1, cache browser tắt; live Google Fonts/CDN ở baseline. Không chạy E2E của task này cùng benchmark. Máy có workload kiểm thử khác đồng thời, nên **không cô lập được phần cứng**; đặc biệt không diễn giải chênh LCP thành kết luận nhân quả. Mỗi ô là một lượt, không phải percentile nhiều lần hoặc RUM.

| Version / CPU | Width | Hero wire MB | LCP ms | CLS cuối lượt | Hero rAF P95 ms | Submitted 3D frames/s |
|---|---:|---:|---:|---:|---:|---:|
| Baseline /1× |1440|26,315|3452|.00187|8,5|— (Hero là video)|
| Foundation cuối /1× |1440|.645|3328|.00077|8,5|≈60|
| Baseline /1× |390|26,317|2372|.00071|8,6|— (Hero là video)|
| Foundation cuối /1× |390|.645|3072|0|8,7|≈60|
| Baseline /4× |1440|26,315|7780|.00092|125,0|— (Hero là video)|
| Foundation cuối /4× |1440|.645|6008|.00087|200,0|14,5|
| Baseline /4× |390|26,315|5804|.00657|91,6|— (Hero là video)|
| Foundation cuối /4× |390|.645|5708|.00016|49,9|39,0|

Hero wire bytes giảm khoảng**97,5%**, từ khoảng26,3MB xuống0,645MB trong lượt đo. Điều này không bao gồm mọi file được copy trong dist: logo gốc và poster fallback vẫn được giữ. Script assert không có video/CloudFront request trong foundation; các lượt đo không ghi nhận pageerror. “Hero wire” là tổng wire bytes của trang đến hết cửa sổ lấy mẫu Hero, gồm HTML/CSS/JS/logo/fonts/poster, không chỉ riêng file planet.

LCP mobile CPU1× vẫn **cao hơn baseline**, desktop thấp hơn trong lượt cuối; không tuyên bố cải thiện CWV. Lượt foundation trước có LCP5112/3420ms ở1× và6196/6468ms ở4×; sự dao động này cần được giữ trong cách diễn giải. Tổng startup long-task duration Hero bản cuối lần lượt349/99ms ở desktop/mobile1×,4966/1618ms ở4×. Sau cửa sổ Hero, các tương tác/đi vào Nexus ghi nhận thêm tổng387/60ms ở1× và13922/4172ms ở4×; chưa CPU-stack attribute parse/context/shader. Đây là tồn đọng performance cần profile tiếp, đặc biệt CPU4× desktop. Event Timing dài nhất quan sát64/32ms ở1× và248/192ms ở4×, không phải field INP.

Renderer đạt khoảng60 submitted frames/s trong cửa sổ ổn định1×, nhưng không giữ60 trênCPU4×. JSON ngắn1giây có thể đếm61 frame do lấy cả biên cửa sổ; bảng làm tròn≈60, không khẳng định vượt cap hoặc tốc độ trình bày màn hình. Đây là đếm frame có GL draw submission qua instrumentation, không đo GPU completion, nhiệt/pin hay frame được màn hình thực tế trình bày.

Evidence root: `C:\Users\Lenovo\AppData\Local\Temp\edulab-foundation-20261226-081547`. Bảng cuối dùng `performance-baseline-{1,4}/measurements.json` và `performance-final-{1,4}/measurements.json`; lượt foundation trước giữ ở `performance-foundation-{1,4}/measurements.json`. Giữ tất cả JSON và log để tránh chỉ chọn số tốt. Không có field INP hoặc chứng minh tuyệt đối không memory leak từ heap snapshots.

## 13. Testing evidence

- Baseline build và3/3 unit chạy lại trước implementation;42/42 E2E là evidence của audit cùng source baseline, không giả là đã chạy lại trước sửa trong turn này.
- Unit foundation hiện6/6 PASS (3 cũ,3 mới).
- Nhóm regression mới đầu tiên10/10 PASS trên Chromium, gồm context loss thật, cold resume, teardown/reinit, asset failure, LITE và50 selected HUD states.
- Bộ đầy đủ: **165/165 PASS**,55 bài/browser trên Chromium159.0.8154.113, Firefox157 và WebKit27.2; chạy2workers,15,2phút, không retry hoặc skip. Log cuối: `verified-all-browsers.log`; output `verified-browser-results/`; screenshots của suite `verified-browser-evidence/`. Build cuối nằm trong `build-final/` ở cùng evidence root.
- Responsive coverage có320/375/390/430/768/1024/1440/1920px, hai theme; legacy suite còn các chiều rộng/chiều cao khác và reflow/zoom.
- Chỉ phần pinch bằng CDP chạy trên Chromium; cả ba engine vẫn kiểm tra reflow720CSSpx. Không bỏ toàn bộ bài test ở Firefox/WebKit.
- Production preview của build cuối đã kiểm tra độc lập trên cả ba engine:18 ảnh riêng theo browser (Earth/Venus/Mars1440px, mobile390px, menu sáng390px, selected HUD768px). Đã xem trực tiếp ảnh Hero/menu/HUD đại diện; không coi đây là duyệt artwork cinematic.
- Axe-core4.14.1 trên trạng thái menu sáng390px: **0 violations** ở cả ba engine; còn incomplete `color-contrast` (2 nodes) và `skip-link` (1 node) mỗi engine, cần manual review. Regression riêng đo contrast menu≥4,5 và kiểm tra focus hai theme. Không tuyên bố toàn site đạt WCAG chỉ từ lượt này.
- Production preview:0 page/console errors,0 failed requests. Firefox có một warning chung về scroll-linked positioning/asynchronous panning; không giấu hoặc coi là lỗi đã sửa. JSON: `production-preview-qa.json`; ảnh `qa-{browser}-*.png`; log `production-preview-qa.log` trong evidence root. Warning URL PhysicsLab không hợp lệ trong E2E là fixture có chủ đích, không xuất hiện trong production preview này.
- WebKit automation trên Windows không phải physical iOS Safari. Visibility override mô phỏng `document.hidden` không thay thế OS backgrounding thật.

Lượt E2E đầu đã dừng vì chỉnh source trong lúc Vite đang chạy tạo module-instance/HMR mismatch; không đổi assertion để coi lỗi đó là pass. Các lượt cuối dùng server mới, source ổn định; log lần đầu vẫn giữ trong thư mục evidence. Lượt 159 bài trước đó có 157 pass và hai fail: bộ dò tâm pixel gộp cả nhãn trắng trên Firefox DPR1,25 (tái hiện trên baseline cũ), và test switcher vượt30s vì nhiều protocol roundtrip WebKit. Bộ dò mới chỉ fit connected component của viền badge, vẫn giữ ngưỡng3px; switcher gom các assertion DOM vào cùng snapshot, không bỏ thuộc tính. Sáu lượt kiểm tra lại hai ca trên ba engine đều pass. Lượt đầy đủ tiếp theo bị dừng sau timeout cleanup/context và screenshot resize trên máy dùng chung. Bản cuối tách hai ca DPR thành hai test độc lập vẫn30s, dừng motion trước cleanup, đồng thời sửa resize buffer thừa và thêm regression; không tăng global timeout hoặc bỏ test lỗi.

## 14. Known limitations

- Bề mặt và atmosphere chỉ là baseline kỹ thuật; chưa đạt cinematic/geographic fidelity, không có cloud assets cuối hoặc scientific day/night simulation.
- Chưa kiểm tra thiết bị vật lý, iOS Safari, battery/thermal, GPU timer query hoặc soak test dài. Resource counts/teardown tests không chứng minh tuyệt đối không có driver leak.
- Quality dựa vào heuristic và frame scheduling, không đo model GPU. LITE không có nghĩa lỗi fallback hoặc mất real-time3D.
- Hero và Nexus có renderer riêng vì hai scene đã có ownership khác nhau; Hero dừng rAF ngoài viewport, không hứa hai context trở thành một.
- Google Fonts vẫn là yêu cầu ngoài origin. Poster đầu được tải cục bộ để giữ loading/no-JS fallback.
- Vẫn còn CSS cascade/gradient trang trí cũ đã ghi trong audit; không thêm gradient mới hoặc đại refactor.
- Không chạy screen reader thật, RUM INP/CWV hoặc đưa ra chứng nhận WCAG toàn site.

## 15. Source locations cho Claude

| Vị trí | Điểm sửa phù hợp |
|---|---|
| `src/data/planets.js:4`, `:31` | Planet definitions, camera/light/transition configuration |
| `src/three/planet-assets.js:11`, `:29`, `:44`, `:64` | Surface geometry, atmosphere shader, model factory, texture loading |
| `src/three/planet-quality.js:1`, `:8`, `:13` | Tier profiles, initial selection, adaptive controller |
| `src/three/planet-scene.js:6`, `:92` | Scene construction và target layout/framing |
| `src/three/planet-scene.js:63`, `:82`, `:137`, `:172` | Tick/sync/context/dispose: giữ lifecycle contract khi làm art |
| `src/modules/planet-hero.js:10`, `:57`, `:106` | Init/UI selection/disposer; không viết scheduler ở đây |
| `src/styles/planet-hero.css:35`, `:61` | Header active rule theo breakpoint và Hero canvas/poster layers |
| `src/styles/living-universe.css:154` | HUD column và selected-state fixes; giữ CTA/reset trong viewport |

UI/text còn ở `index.html`; nhãn/hướng dẫn Nexus ở `src/modules/nexus.js`. Scene quan sát cả Hero và hero-content, cập nhật layout khi font/lede làm đổi kích thước; radius side sphere dùng kích thước layout, không lấy scale hover làm kích thước model vĩnh viễn. Resize chỉ ghi drawing buffer khi kích thước vật lý/DPR thực sự đổi; text reflow vẫn cập nhật pose nhưng không reset buffer không đổi. Có regression riêng kiểm tra số lần ghi buffer bằng 0 cho trường hợp này.

Tests liên quan: `tests/planet-foundation.spec.js`, `tests/planet-foundation.unit.mjs`, `tests/motion.spec.js`, `tests/home.spec.js`; performance script ở `scripts/measure-performance.mjs`. Không lấy screenshots/generated artifacts làm runtime assets.

## 16. Các file/hành vi cần giữ

Giữ motion-controller preference/storage/legacy semantics, initialization order, disposer HMR, logo chính thức, typography/CTA/navigation, đủ ba planet và năm Lab độc lập, local poster fallback, Nexus orthographic center, lower-page artwork/FAQ/footer ngoài scope. Không chỉnh config Claude/Copilot hoặc repo Lab khác. Audit gốc đang là file untracked có sẵn từ turn trước và được giữ nguyên.

Không có local commit trong giai đoạn này; mọi thay đổi vẫn là working diff để review. Không đổi dependency/lockfile, remotes hoặc production settings. Không đẩy foundation trung gian lên production.

## 17. Independent review checkpoints cho Anti

Đây là kế hoạch để giai đoạn sau sử dụng, chưa gọi Anti:

1. Balanced: xác minh contrast menu, HUD tablet, copy Nexus và không có video request.
2. High: review model/shader/assets mới, UV/lighting, context loss, dispose, cold resume và render budget.
3. High: before/after CPU/network/DPR với cùng môi trường sau khi Claude hoàn thiện artwork; kiểm tra LITE vẫn quay sphere.
4. Trước release: owner duyệt kết quả artistic và scope phát hành; kiểm tra iOS/physical mobile nếu là mục tiêu hỗ trợ. Không suy quyền deploy từ handoff này.

**FOUNDATION READY — CLAUDE HANDOFF**

Nền tảng kỹ thuật đã qua build,6 unit và165 E2E cùng production-preview checks nêu trên. Working diff chưa commit/push/deploy. Claude có thể tiếp tục material/assets/lighting và art direction qua các module đã chỉ rõ; trước release vẫn cần profile long tasks/CPU4× và kiểm tra thiết bị thật, không coi trạng thái READY là duyệt chất lượng cinematic hoặc cho phép phát hành.
