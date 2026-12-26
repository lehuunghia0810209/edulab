# EDULAB HOME — INDEPENDENT AUDIT

Ngày kiểm tra: **26/12/2026**. Phạm vi: điều tra trước phát triển, chỉ đọc source. Báo cáo này không cho phép Claude, Anti hay công cụ khác triển khai thay đổi.

## 1. Executive Summary

EduLab Home hiện có nền tảng sử dụng được, nhận diện khoa học rõ và kiến trúc tương đối gọn. Không có bằng chứng cần làm lại toàn bộ trang. Khuyến nghị **Option A — Conservative Refinement**: sửa lỗi chức năng đã tái hiện, xử lý media, rồi tinh chỉnh những điểm thị giác được chủ dự án duyệt.

Phân loại kết quả:

| Nhóm | P0 | P1 | P2 | P3 | Tổng |
|---|---:|---:|---:|---:|---:|
| REPRODUCED BUG | 0 | 0 | 3 | 1 | 4 |
| DESIGN WEAKNESS | 0 | 0 | 1 | 3 | 4 |
| PERFORMANCE RISK / giới hạn đo được | 0 | 0 | 1 | 1 | 2 |
| Nợ kỹ thuật đã kiểm tra source | 0 | 0 | 0 | 1 | 1 |
| Tổng issue register | 0 | 0 | 5 | 6 | 11 |

Các điểm yếu thiết kế không được tính thành lỗi chức năng. P2 là tác động đáng kể nhưng có đường sử dụng thay thế; P3 là tác động hạn chế hoặc cải tiến chưa cấp thiết. Không dùng thang điểm thẩm mỹ giả định.

Năm phát hiện quan trọng nhất:

1. Khởi đầu ở reduced motion rồi bật lại chuyển động không nạp video hành tinh hiện tại. Motion state đã `on` nhưng video không có `src`.
2. Menu mobile sáng có liên kết đang active màu trắng trên nền `#f3f3ec`: axe đo **1,11:1**, dưới yêu cầu 3:1 cho chữ lớn đang dùng.
3. Chọn Lab ở tablet khiến cụm CTA/reset của Nexus quấn sang cột bên phải, vượt màn hình. Tại 768px, mép phải reset ở khoảng **1004px**.
4. Video 1276×720 thay poster 1920×1086. Độ mềm vẫn thấy ở frame video đã pause; việc phóng lớn và khác biệt chất lượng nguồn là nguyên nhân có bằng chứng, không phải kết luận chung rằng browser làm mờ khi phát.
5. Lượt tải mới dùng khoảng **26,3 MB** trước khi mở Nexus. Ba PNG 2048px chiếm **17,75 MB**, dù nút hành tinh chỉ rộng khoảng 82–205 CSS px.

**PASS:** build, 3/3 unit, 42/42 E2E hiện có. Chẩn đoán độc lập vẫn phát hiện lỗi ngoài các assertion hiện có. Ba giả thuyết chưa xác minh được giữ riêng ở mục 21.

## 2. Current Repository & Production Baseline

| Thuộc tính | Kết quả |
|---|---|
| Repository | `D:\EduLab\EduLabHome` |
| Branch / commit | `main` / `16fe4b974c8c10bc38fca3e9c3e25f8081317d27` |
| Git lúc bắt đầu | Clean; không có thay đổi chưa commit cần bảo toàn |
| Baseline thực tế | V5 Refined cùng lớp V6 evolution; không phải React |
| Runtime / công cụ cài thực tế | Vanilla ES Modules; Three.js 0.186.1; Vite 8.3.4; Playwright 1.64.1; Node 24.21.0 |
| Production | https://edulab-education.pages.dev/ |
| Local production preview | `http://127.0.0.1:4189/`, build riêng ngoài repository |
| Báo cáo cũ cùng tên | Không tồn tại khi bắt đầu |

Đã đọc `AGENTS.md`, `README.md`, `docs/PROJECT_CONTEXT.md`, manifest, cấu hình build/test, entry point và các module/style/test liên quan. Không đọc hoặc sửa source các Lab độc lập. Không truy cập bí mật môi trường.

MCP có kết nối, nhưng index `EduLabHome` có generation **2026-10-14T16:38:06Z**, chứa cả symbol đã cũ. Đã dùng `list_projects`, `index_status`, `get_architecture`, `search_graph`, `trace_path`, `get_code_snippet`, rồi `check_index_coverage` cho các đường dẫn sử dụng. Coverage báo `metadata_changed`, `not_tracked`, test bị loại và `index.html` partial ở dòng 340. Vì vậy kết luận trong báo cáo dựa trên **đọc source hiện tại và runtime**, không dựa vào tính đầy đủ của graph. Không re-index toàn repository.

Production và local trùng byte đối với các tài nguyên kiểm tra sau:

| Tài nguyên | So sánh |
|---|---|
| `assets/index-KeaVD65F.js` | SHA-256 cùng `cc677be437a4702389cdab7d338a4124a1d815d46f397e135b83281b67318db7` |
| `assets/index-BPHaA8gK.css` | SHA-256 cùng `9d9f249b87b1759906dc3459da3b14a738ff1cc34d2e9d6defb78e4a50864cd4` |
| `assets/nexus-scene-KiEmVsUB.js` | SHA-256 trùng |
| Poster Earth/Venus/Mars và `edulab-logo-256.webp` | SHA-256 trùng |
| Năm liên kết Lab production | Trùng URL mặc định của bản build local |

Không suy từ việc bundle trùng ra việc toàn bộ môi trường deployment giống nhau. HTML production chưa được so sánh byte toàn bộ. Web reader không mở được production, nhưng Playwright và HTTP request của browser truy cập thành công.

**Kho bằng chứng ngoài repository**, ký hiệu `E` trong báo cáo:

`C:\Users\Lenovo\AppData\Local\Temp\edulab-audit-20261226-071809`

| Tệp / nhóm tệp trong E | Nội dung |
|---|---|
| `browser-audit.json` | Ma trận local, media state, lỗi, request, Firefox/WebKit |
| `extra-audit.json` | Bổ sung tablet/desktop, hash production, năm lượt axe |
| `targeted-audit.json` | Reduced-motion cold resume, menu, context loss thật |
| `final-validation.json` | Ma trận production, tái hiện lỗi ở ba engine, hash tài nguyên |
| `forensic-audit.json` | Flex layout tablet và phân biệt click orbit/node |
| `media-audit.json`, `mp4-metadata.json` | Kích thước, dung lượng, codec/sample table MP4 |
| `performance-audit.json` | LCP, CLS, long task, Event Timing, rAF, byte nhận qua CDP |
| `e2e.log`, `e2e-results/`, `e2e-evidence/` | Kết quả bộ test hiện có và ảnh của test |
| `*.png`, `motion-video/*.webm` | Ảnh local/production và video chẩn đoán đã ghi |
| `*-audit.mjs`, `final-validation.mjs`, `mp4-metadata.py` | Script chẩn đoán có thể đọc lại phương pháp |

E là thư mục tạm của máy này, không phải artifact phát hành bền vững. Chưa upload đi đâu. Nếu cần lưu lâu dài, chủ dự án có thể sao chép E sang kho bằng chứng riêng.

## 3. Architecture and Rendering Inventory

Luồng phụ thuộc hiện tại, đối chiếu từ source:

```text
index.html (nội dung tĩnh, bootstrap preference, poster và data-src video)
  └─ src/main.js:1–35
       ├─ tokens → main → responsive → planet-hero → living-universe → premium → evolution CSS
       ├─ planet-hero → motion-controller
       ├─ hero-particles → Canvas 2D + motion-controller
       ├─ discovery → labs → artwork SVG; helpers → CTA
       ├─ nexus → labs/helpers → dynamic import nexus-scene → Three.js
       ├─ living-universe → artwork motif + motion-controller
       ├─ theme; navigation; FAQ; scroll reveals; click feedback; card spotlight
       └─ initializeMotionSystem() sau khi các listener đã gắn
```

| Hệ thống | Source và cơ chế |
|---|---|
| Hero | `index.html:126–158`; `src/modules/planet-hero.js:25–145`; local WebP + CDN MP4, các nút bên cạnh dùng PNG |
| Motion state | `src/modules/motion-controller.js:1–82`; `auto`, `reduce`, `allow`; migrate legacy `running`, bỏ ảnh hưởng legacy `paused` |
| Visibility CSS/SVG | `src/modules/living-universe.js:24–38`; IntersectionObserver cho section/footer; tab hidden được xử lý riêng |
| Hạt Hero | `src/modules/hero-particles.js:10–27,180–244`; tạo sau load/idle, chỉ lúc khởi tạo đủ rộng và có fine pointer/hover |
| Labs | `src/data/labs.js:1–84`, `src/data/artwork.js:1–40`, `src/modules/discovery.js:4–89`; năm thẻ SVG, URL HTTP(S) đã kiểm tra |
| Nexus | `src/modules/nexus.js:4–119`; lazy import khi gần viewport 250px; HTML controls vẫn dùng được khi không có WebGL |
| WebGL scene | `src/three/nexus-scene.js:33–275`; orthographic camera, mặt phẳng nghiêng, 5 sphere, orbit/trail, 260 dust points, label sprite, core rings |
| Theme | Bootstrap ở `index.html:32–55`; `src/modules/theme.js:1–24`; CSS variables và MutationObserver cập nhật palette WebGL |
| Responsive | Breakpoint 1030/760/599/579/359px, cùng điều kiện chiều cao; nhiều lớp override |
| Progressive enhancement | HTML có năm Lab và FAQ; `vite.config.js:11–34` tạo link tĩnh; JS bổ sung artwork/Nexus/accordion |
| Fallback | Poster cục bộ; hình học CSS khi poster/cutout lỗi; vòng CSS khi WebGL không khởi tạo được |

Không tìm thấy hệ quality mode `HIGH/BALANCED/LITE` trong source hiện tại. Không có controller FPS adaptive hay nhánh đọc Save-Data. Các khác biệt thiết bị thực tế là gate hạt Hero, cap DPR, và ẩn label sprite khi canvas dưới 520px. Không được đồng nhất chúng với ba tier lịch sử.

Hai vòng rAF liên tục thuộc Hero particles và Nexus, có gate visibility; video phát bằng media engine; các SVG/CSS có animation riêng. Pointer feedback dùng rAF theo sự kiện, không phải thêm một engine chạy liên tục. Test không thấy canvas Nexus bị nhân đôi; điều này không phải phép đếm tuyệt đối mọi callback đang tồn tại.

## 4. Verification of H1–H7

| Giả thuyết | Kết luận độc lập | Bằng chứng / giới hạn |
|---|---|---|
| H1 — Earth mờ khi chuyển động | **Xác minh chênh lệch chất lượng poster/video**, nhưng không xác minh cơ chế “chỉ mờ lúc play” | Poster 1920×1086; MP4 1276×720. Frame pause vẫn mềm hơn poster. Xem AUD-04, mục 8. Compression và source motion blur chưa tách định lượng |
| H2 — Venus/Mars giả vì chỉ parallax 2D | **Chỉ đúng với nút PNG bên cạnh; không đúng cho toàn Hero** | Cả ba nền chính dùng MP4; nút side dịch/scale 7s và 8,5s, không xoay bề mặt thật. Không có mesh hành tinh trong Hero |
| H3 — Hero/lower tách rời | **DESIGN WEAKNESS mức nhẹ, rõ nhất light mode** | Scroll, ảnh `transition-390/1440-dark/light.png`: nền vũ trụ xanh đen chuyển sang nền kem, serif chuyển sans. Lower sections có hệ thống chung, không phải toàn trang mất nhất quán |
| H4 — Artwork Labs cần cải thiện | **Không đủ cơ sở thay toàn bộ** | SVG sắc, nhận ra đủ năm môn, palette/stroke chung. Bio có rung/strand chưa liền mạch; Math khá dày. Xem mục 9; đây không phải simulation sai công thức |
| H5 — Nexus đơn giản do 3D lỗi/tier thấp | **Không được ủng hộ ở các lượt chạy bình thường** | WebGL hoạt động ở Chrome/Firefox/WebKit; có depth, lighting, nodes, trails, dust. HTML fallback và ẩn label mobile là chủ đích; chức năng khám phá còn mỏng |
| H6 — Mobile header/UI quá nặng | **Một phần là lựa chọn thiết kế, có lỗi cụ thể cần tách riêng** | Header 84px, sau scroll 76px; theme/menu 44×44px. Chưa chứng minh logo/CTA phải remake. Thẻ Lab khoảng 582px cao tại 390px, có thể tinh giản; lỗi thật là menu light và HUD tablet |
| H7 — Motion regressions lịch sử | **Các invariant legacy/reload hiện pass; phát hiện cold resume chưa được bao phủ** | 42 E2E pass, gồm legacy running/paused, explicit allow/reduce, reload, switching, section visibility. AUD-01 mới. Context loss thật khôi phục được, không ghi thành lỗi |

`HISTORICAL FINDING`: regression `edulab-motion` trong PROJECT_CONTEXT là lịch sử, không phải lỗi P0 hiện tại. Không gán lại mức P0 chỉ vì tài liệu có chữ P0.

## 5. Newly Discovered Issues

Ngoài đánh giá các giả thuyết thị giác, chẩn đoán độc lập tìm được ba lỗi quan trọng AUD-01/02/03 và sai lệch hướng dẫn AUD-10. Hai lỗi đầu và HUD tablet đã tái hiện trên local ở ba engine; cùng ba lỗi đó tái hiện trên production Chrome.

Các khám phá kỹ thuật khác: mọi cutout PNG tải eager dù một số `display:none`; MP4 có audio track dù UI muted; startup Nexus vẫn có long task; CSS kế thừa quy tắc flex hàng sau khi đổi sang cột; và source thực tế có gradient dù README nói không dùng gradient.

Không coi sự tồn tại của particle, pill, glow hay gradient tự thân là lỗi. Riêng gradient là **drift so với tài liệu/quy tắc**, cần quyết định khi sửa, không tự ý loại bỏ trong audit.

## 6. Complete Issue Register

`Verified` ở bảng là hiện tượng/source đã kiểm tra. Với ý kiến thiết kế, từ này không biến sở thích thành lỗi. AUD-06 có hiện tượng đo được nhưng nguyên nhân sâu còn Likely.

| ID | Area | Severity | Status | Root Cause | Evidence | Recommendation | Confidence |
|---|---|---|---|---|---|---|---|
| AUD-01 | Motion/media | P2 | Verified — bug | Resume chỉ gọi sync, không warm video chưa có src | targeted/final-validation JSON | Nạp media đang chọn khi chuyển sang allow | High |
| AUD-02 | A11y/menu light | P2 | Verified — bug | Selector active trắng thắng rule mobile light | settled menu PNG; axe | Scope lại màu active theo theme/menu | High |
| AUD-03 | Nexus tablet | P2 | Verified — bug | Column flex giữ wrap/basis từ row layout | forensic JSON; clipped HUD PNG | Sửa giao kèo layout selected HUD | High |
| AUD-04 | Hero fidelity | P2 | Verified — design weakness | Poster/video khác mật độ chi tiết; upscale video | media JSON, ảnh poster/paused | Asset pipeline phù hợp kích thước hiển thị | High về mismatch; Medium về cảm nhận |
| AUD-05 | Initial transfer | P2 | Verified — performance limitation | Eager PNG 2048px + video lớn, không responsive media | 26,3 MB CDP; file sizes | Resize/encode cutout, tải theo nhu cầu | High |
| AUD-06 | Nexus startup | P3 | Verified symptom; Likely attribution | Burst công việc khi scene vào viewport; chưa có CPU stack attribution | long tasks 95–457ms | Profile trước, tối ưu điểm nóng có bằng chứng | Medium |
| AUD-07 | Hero transition | P3 | Verified — design weakness | Hard background boundary và đổi ngôn ngữ hình ảnh | transition PNG/video | Tinh chỉnh nhịp chuyển, giữ identity | Medium |
| AUD-08 | Mobile density | P3 | Verified — design weakness | Artwork box cố định 250px, CTA đặt sau nội dung | card height ~582px | Cân lại tỷ lệ artwork/text trên mobile | Medium |
| AUD-09 | Bio artwork | P3 | Verified — design weakness | Rung span và animation không chung hình học với strands | artwork source + screenshot | Tinh chỉnh tính liền mạch, không đổi sang 3D mặc định | Medium |
| AUD-10 | Nexus affordance | P3 | Verified — bug | Copy hứa chọn orbit, raycast chỉ test nodes | forensic JSON + raycast source | Copy đúng node/button, hoặc scope hit area nếu được duyệt | High |
| AUD-11 | CSS consistency | P3 | Verified — technical debt | Nhiều lớp token/layout override còn quy tắc cũ | import order; gradients; flex cascade | Consolidate theo component sau bugfix | High |

### AUD-01 — Bật lại motion không khởi động video chưa được warm

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** REPRODUCED BUG; P2; High; Verified.
- **USER-VISIBLE SYMPTOM:** đã bỏ chọn giảm chuyển động nhưng hành tinh nền vẫn đứng.
- **EXPECTED / ACTUAL:** video đang chọn phải nạp và chạy nếu Hero visible; thực tế `data-motion=on`, `src=null`, `readyState=0`, `currentTime=0`, không có `.is-playing` sau 2–3 giây. `paused=false` đơn lẻ không chứng minh đang phát.
- **REPRODUCTION:** context mới với system reduce → mở trang → bỏ check footer → về Hero → chờ; chuyển sang Venus thì video Venus mới nạp và chạy.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** đường logic chung; tái hiện 390×844, cả hai theme không thay logic; Chrome local/production, Firefox và WebKit local.
- **SOURCE FILES AND LINE NUMBERS:** `src/modules/planet-hero.js:38–56,92–93,135–136`; `motion-controller.js:50–53,68–76`.
- **RUNTIME EVIDENCE:** E/`targeted-audit.json`, E/`final-validation.json`, `resume-without-switch.png`.
- **ROOT CAUSE:** `show()` chỉ `warm()` nếu có thể animate ở thời điểm chọn; listener motion-change chỉ chạy `syncVideo()` và gọi `play()` trên video chưa có nguồn.
- **CONTRIBUTING FACTORS:** test resume chủ yếu bắt đầu từ phiên đã warm; test reduced-motion kiểm tra pause/control nhưng không cold resume video.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** tùy chọn allow không có hiệu lực media như người dùng mong đợi; dễ bị hiểu là site tiếp tục freeze.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** bảo đảm warm đúng featured khi resume, giữ lazy load và visibility; rủi ro thấp–vừa do play promise và rapid switching.
- **REGRESSION TEST REQUIREMENTS:** system reduce và explicit saved true → allow, không đổi planet/reload; đợi `loadeddata/playing`, time tăng; repeat pause/resume và switch nhanh chỉ một video thực sự chạy.

### AUD-02 — Active link trắng trong menu light

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** REPRODUCED BUG, accessibility; P2; High; Verified.
- **USER-VISIBLE SYMPTOM:** “Trang chủ” gần như biến mất khi mở menu sáng từ đầu trang.
- **EXPECTED / ACTUAL:** active link rõ và đọc được; thực tế trắng trên nền kem, axe 1,11:1 so với ngưỡng 3:1 của chữ bold 21,6px.
- **REPRODUCTION:** 320 hoặc 390px → ở đầu Hero → theme light → mở menu → đọc link active; sau scroll, điều kiện selector khác nên không được suy rộng mọi trạng thái đều lỗi.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** mobile/tablet menu ≤1030px; light, header chưa scrolled; Chrome local/production, Firefox/WebKit local.
- **SOURCE FILES AND LINE NUMBERS:** `src/styles/planet-hero.css:35`; `src/styles/responsive.css:49–51`; `src/styles/evolution.css:91–98`.
- **RUNTIME EVIDENCE:** `menu-320-light-settled.png`, `production-390-light-menu.png`; E/`extra-audit.json` axe; `final-validation.json`.
- **ROOT CAUSE:** `.site-header:not(.is-scrolled) .nav-link.is-active` có specificity cao hơn rule màu chữ light-menu.
- **CONTRIBUTING FACTORS:** rule desktop/hero white bị áp vào overlay nền light; test menu kiểm tra inert/focus/hit area nhưng không kiểm tra contrast.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** khó định vị mục hiện tại, đặc biệt người thị lực yếu; lỗi tương phản tồn tại production.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** giới hạn rule white hoặc đặt active state đúng theme/menu; thấp, cần tránh làm mất màu trắng trên Hero desktop.
- **REGRESSION TEST REQUIREMENTS:** open/closed, light/dark, top/scrolled, active/focus; computed contrast và axe, thêm kiểm tra focus không chỉ màu.

### AUD-03 — Selected HUD mất CTA/reset trên tablet

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** REPRODUCED BUG; P2; High; Verified.
- **USER-VISIBLE SYMPTOM:** chọn Lab nhưng nút reset bị cắt; ở 768px CTA cũng bị cắt một phần.
- **EXPECTED / ACTUAL:** actions nằm trong HUD và chạm/click được. Tại 768px, HUD x=402, width=327,61; actions x=676,20, right=1003,81; reset x=959,81. Ở 1024px, reset right≈1247px.
- **REPRODUCTION:** viewport 768×1024 hoặc 1024×768 → Nexus → chọn PhysicsLab → cuộn phần copy/HUD vào vùng đọc. Click reset bằng Playwright timeout vì nằm ngoài viewport.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** tái hiện hai kích thước tablet, hai theme ở Chrome; 768px cũng tái hiện Firefox/WebKit; production Chrome 768px. Không suy rộng chính xác mọi pixel giữa breakpoint khi chưa quét hết.
- **SOURCE FILES AND LINE NUMBERS:** `src/styles/main.css:694–705`; `src/styles/living-universe.css:154,202–204`; `src/modules/nexus.js:16,50`.
- **RUNTIME EVIDENCE:** `forensic-audit.json`, `tablet-768-clipped-hud.png`, `extra-audit.json`; lỗi click đầu tiên được giữ trong `browser-audit.json`.
- **ROOT CAUSE:** HUD chuyển `flex-direction:column` nhưng selected state vẫn `flex-wrap:wrap`; info vẫn `flex-basis:100%`. Trong HUD cao 225px ở grid tablet, actions chuyển sang cột ngang kế tiếp.
- **CONTRIBUTING FACTORS:** `.section` overflow clip làm `scrollWidth-innerWidth=0`; kiểm tra không tràn document không phát hiện controls bị clip.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** mất đường reset rõ ràng và một phần CTA. Có thể bỏ chọn bằng chính button Lab hoặc core, nên không chặn toàn bộ portal.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** xác lập flex/grid contract riêng cho HUD column, loại kế thừa row-only tại đúng scope; vừa, không sửa bằng nới viewport hoặc ẩn nút.
- **REGRESSION TEST REQUIREMENTS:** selected/unselected, mọi Lab, 760/768/1024/1030/1031px; bounding boxes nằm trong viewport và vùng clip; click thật CTA/reset ở cả hai theme.

### AUD-04 — Chất lượng video thấp hơn poster

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** DESIGN WEAKNESS / giới hạn media; P2; High cho kích thước, Medium cho nguyên nhân cảm nhận chi tiết; Verified mismatch.
- **USER-VISIBLE SYMPTOM:** Earth mềm hơn sau khi poster được video che phủ; hiện tượng tương tự có thể thấy ở các nền khác.
- **EXPECTED / ACTUAL:** chuyển poster/video có độ chi tiết gần nhau; thực tế nguồn 1276×720 thay nguồn 1920×1086, khác chi tiết và frame cảnh.
- **REPRODUCTION:** 1440×900 và 1920×1080 ở DPR1/DPR2; so ảnh poster, frame pause, đang play. Frame pause vẫn mềm.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** rõ nhất desktop/DPR cao; hai theme dùng chung media. So sánh chất lượng có kiểm soát thực hiện Chrome; Firefox/WebKit smoke phát media không chứng minh chất lượng pixel tương đương.
- **SOURCE FILES AND LINE NUMBERS:** `index.html:128–133`; `src/styles/planet-hero.css:67–81`; `src/modules/planet-hero.js:98–100`.
- **RUNTIME EVIDENCE:** `media-audit.json`, `mp4-metadata.json`, `planet-earth-poster-1440.png`, `planet-earth-paused-frame-1440.png`, `earth-1920-dpr1/2-*.png`.
- **ROOT CAUSE:** nguồn khác độ phân giải, video phải upscale để cover; mismatch này đã xác minh. Chưa tách contribution của encode, chất lượng render ban đầu và motion blur có sẵn.
- **CONTRIBUTING FACTORS:** opacity video=1 che poster sắc; shade làm giảm tương phản; 24fps khác nhịp refresh màn hình nhưng không tự nó gây spatial blur.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** làm giảm chất lượng phần Hero nổi bật nhất; đổi CSS filter không phục hồi thông tin đã thiếu trong source.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** đánh giá rendition phù hợp với kích thước/DPR, đồng bộ poster với frame nguồn; giữ budget tải. Vừa–cao nếu thay media vì framing, màu, loop và băng thông có thể đổi.
- **REGRESSION TEST REQUIREMENTS:** poster/paused/playing cạnh nhau; desktop/mobile, DPR1/2, network chậm, fallback, browser autoplay; không chỉ assert opacity/playback.

### AUD-05 — Tải media ban đầu quá lớn cho kích thước sử dụng

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** PERFORMANCE RISK, transfer đã đo; P2; High; Verified.
- **USER-VISIBLE SYMPTOM:** tốn dữ liệu, media chậm hiện trên kết nối hạn chế.
- **EXPECTED / ACTUAL:** asset tương xứng kích thước và chỉ tải cần thiết; thực tế ba PNG tổng 17.748.185 bytes được request từ HTML, video Earth 7.782.891 bytes; tổng CDP khoảng 26,3 MB trước Nexus.
- **REPRODUCTION:** browser context mới, tắt cache qua CDP, vào Hero; xem loadingFinished bytes và ba cutout requests. Slow network 1,6 Mbit/s +150ms latency: sau cửa sổ chờ 8s kể từ DOMContentLoaded, video vẫn readyState=0, poster giữ được.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** cả desktop/mobile và hai theme; byte đo Chrome. HTML eager áp dụng chung, chưa đo wire bytes trên các engine khác.
- **SOURCE FILES AND LINE NUMBERS:** `index.html:131–153`; `planet-hero.js:38–43,132–133`; `.planet-side` trong `planet-hero.css:164–186,287–289`.
- **RUNTIME EVIDENCE:** `media-audit.json`, `performance-audit.json`, `slow-network-save-data-8s.png`.
- **ROOT CAUSE:** ảnh 2048px eager không srcset/size variant; `display:none` không ngăn request ảnh; video preload auto khi warm.
- **CONTRIBUTING FACTORS:** hover/focus còn warm hành tinh chưa chọn; Save-Data không được đọc; MP4 có audio track khoảng 161KB/file dù muted. Không đo rằng cả ba MP4 luôn tải ở first load.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** chi phí dữ liệu, chờ mạng, decode memory/energy tiềm tàng. Không có đo pin hoặc GPU memory để định lượng phần sau.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** cutout rendition nhỏ hơn giữ alpha, tải đúng nhu cầu, cân nhắc Save-Data; loại audio nếu pipeline được duyệt. Vừa: không phá fallback, focus và rapid switching.
- **REGRESSION TEST REQUIREMENTS:** cold/warm cache, số tài nguyên unique, bytes thực, slow network, offline CDN, keyboard focus; so sắc nét silhouette trước/sau.

### AUD-06 — Burst long task khi vào Nexus

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** PERFORMANCE RISK; P3; Medium; hiện tượng Verified, attribution sâu Likely.
- **USER-VISIBLE SYMPTOM:** nguy cơ khựng ngắn lần đầu vào scene; chưa định lượng perceived jank trên điện thoại thật.
- **EXPECTED / ACTUAL:** scene xuất hiện không chặn main thread lâu; lượt đo phát sinh long task tại cửa sổ vào Nexus: 457/95ms ở desktop/mobile thường, 375/311ms khi CPU4×.
- **REPRODUCTION:** load local build → chờ Hero → scroll Nexus lần đầu; observer longtask ghi timestamp/duration trước/sau.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** đo Chrome 1440/390px, dark; cùng code hai theme nhưng chưa benchmark light. Không có RUM hoặc browser khác cho chỉ số này.
- **SOURCE FILES AND LINE NUMBERS:** `src/modules/nexus.js:89–97`; `src/three/nexus-scene.js:33–137,248–256`.
- **RUNTIME EVIDENCE:** `performance-audit.json`; chunk scene 553,69KB, gzip 138,45KB từ build.
- **ROOT CAUSE:** chỉ xác minh thời điểm xuất hiện trùng lần tải/mount scene. Phần nào là parse/evaluate, tạo context, shader compilation, canvas texture hay layout **chưa có CPU stack attribution**.
- **CONTRIBUTING FACTORS:** scene tạo geometry/material/label và render đầu đồng bộ; browser/GPU cache ảnh hưởng kết quả. Chưa coi đây là chứng minh Three.js tự thân không phù hợp.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** có thể ảnh hưởng scroll hoặc input lúc scene xuất hiện lần đầu.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** profile timeline rồi tối ưu burst đã xác định; không hạ chi tiết mù quáng hoặc preload toàn bộ vào critical path. Vừa–cao với warmup scheduling/context lifecycle.
- **REGRESSION TEST REQUIREMENTS:** nhiều lượt cold/warm, CPU throttle, trace main thread; giữ lazy loading, tâm logo, fallback và một render loop.

### AUD-07 — Chuyển Hero sang nội dung có ranh giới mạnh

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** DESIGN WEAKNESS; P3; Medium; Verified visual, không phải lỗi layout.
- **USER-VISIBLE SYMPTOM:** cinematic Hero và editorial Labs có cảm giác hai nhịp khác nhau, đặc biệt theme sáng.
- **EXPECTED / ACTUAL:** nhịp chuyển giúp người dùng nhận ra cùng một hành trình; nền đổi ngay tại mép section, chuyển serif display sang sans và ảnh render sang line-art.
- **REPRODUCTION / AFFECTED VIEWPORTS:** cuộn chậm qua Hero/Labs tại 390 và 1440px; ảnh hai theme. Trên Firefox/WebKit đã cuộn các section nhưng không có phép so sánh perceptual định lượng.
- **AFFECTED THEMES / BROWSERS:** light rõ hơn dark; đánh giá thị giác chính Chrome.
- **SOURCE FILES AND LINE NUMBERS:** `planet-hero.css:48–81,103–111`; `living-universe.css:1–41,109–117`; `premium.css:119–133`.
- **RUNTIME EVIDENCE:** `transition-390/1440-dark/light.png`, `motion-video/*.webm`.
- **ROOT CAUSE / CONTRIBUTING FACTORS:** hard boundary giữa full-screen dark scene và nền nội dung theo theme; scroll recede chỉ biến đổi Hero, không tạo chuyển tiếp ngôn ngữ artwork.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** ảnh hưởng cảm nhận liên tục, không cản đọc hoặc mở Lab; chưa có user study chứng minh giảm conversion.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** tinh chỉnh spacing, điểm kết thúc ảnh, motif và màu nhấn chung; thấp–vừa. Không tự thêm gradient, sticky scene hay WebGL cho lower sections.
- **REGRESSION TEST REQUIREMENTS:** scroll thật hai theme, nhanh/chậm, reduced motion, browser không hỗ trợ scroll timeline; nội dung luôn hiện.

### AUD-08 — Thẻ Lab mobile dành nhiều chiều cao cho artwork

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** DESIGN WEAKNESS; P3; Medium; Verified layout, giá trị tối ưu là giả thuyết thiết kế.
- **USER-VISIBLE SYMPTOM:** phải cuộn qua nhiều thẻ giống cấu trúc để so đủ năm môn.
- **EXPECTED / ACTUAL:** cân bằng nhận diện và khám phá nhanh; tại 390px mỗi thẻ khoảng 582px cao, riêng box artwork 250px, giữa các thẻ gap 24px.
- **REPRODUCTION / AFFECTED VIEWPORTS:** xem toàn danh sách 320/375/390/430px; không kết luận chiều cao lớn tự thân là sai.
- **AFFECTED THEMES / BROWSERS:** cùng layout hai theme; kích thước khoảng 582px cũng thấy ở Firefox/WebKit 390px.
- **SOURCE FILES AND LINE NUMBERS:** `living-universe.css:110–125,210–216`; `discovery.js:28–74`.
- **RUNTIME EVIDENCE:** `browser-audit.json` card rects; `chrome-320-dark-kham-pha-lab.png`, `chrome-390-light-kham-pha-lab.png`.
- **ROOT CAUSE / CONTRIBUTING FACTORS:** box artwork cố định, caption nhỏ trong SVG, category/status lặp và footer xếp cột trên mobile.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** tăng chiều dài danh sách nhưng CTA vẫn dễ chạm và môn vẫn rõ; chưa có bằng chứng hành vi để ép thu nhỏ mạnh.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** thử một tỷ lệ artwork/text gọn hơn ở mobile; thấp–vừa. Không bỏ mô tả hoặc giảm touch target để tiết kiệm chiều cao.
- **REGRESSION TEST REQUIREMENTS:** cả năm thẻ, chữ Việt, 320px và zoom/reflow; artwork không clip, CTA ít nhất chất lượng hiện tại, reading order giữ đúng.

### AUD-09 — Bio artwork chưa liền mạch giữa rung và strands

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** DESIGN WEAKNESS; P3; Medium; Verified hình học tách rời, không kết luận mô hình sinh học định lượng sai.
- **USER-VISIBLE SYMPTOM:** các rung và điểm đầu có cảm giác nổi tách khỏi hai đường xoắn ở một số frame.
- **EXPECTED / ACTUAL:** biểu tượng DNA nên có cấu trúc thị giác liền mạch; span rung được tính độc lập bằng cosine/abs, strands dùng path Bézier riêng, rung scaleX độc lập.
- **REPRODUCTION / AFFECTED VIEWPORTS:** nhìn BioLab ở 390/1440px, motion on/off và nhiều frame; theme light/dark.
- **AFFECTED BROWSERS:** source chung; quan sát ảnh Chrome, không phải nghiên cứu perceptual ba browser.
- **SOURCE FILES AND LINE NUMBERS:** `src/data/artwork.js:26–32`; `living-universe.css:96,106`.
- **RUNTIME EVIDENCE:** ảnh Labs của desktop/mobile; các mẫu ambient trong E/`e2e-evidence/motion/` chứng minh chuyển động, không chứng minh tính đúng sinh học.
- **ROOT CAUSE / CONTRIBUTING FACTORS:** hai nhóm dùng hệ hình học khác và hiệu ứng depth đơn giản; frame guide chung làm bố cục khoa học hơn nhưng không nối endpoints.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** giảm độ tinh tế biểu tượng; chưa có nhãn nucleotide hay lời giải nên không quy thành bài học sai.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** căn rung theo cùng hình học với strands và giảm tách rời; thấp–vừa. SVG/CSS phù hợp, Blender không có lợi thế đã chứng minh ở đây.
- **REGRESSION TEST REQUIREMENTS:** ảnh nhiều pha, frame reduce, cân stroke/contrast, vẫn nhận ra DNA ở mobile.

### AUD-10 — Hướng dẫn chọn quỹ đạo không khớp hit testing

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** REPRODUCED BUG, affordance/copy; P3; High; Verified.
- **USER-VISIBLE SYMPTOM:** làm theo “Chạm vào từng quỹ đạo” nhưng bấm đường orbit không đổi lựa chọn.
- **EXPECTED / ACTUAL:** vùng được mô tả có phản hồi; thực tế chỉ node/các mesh con và HTML button chọn được.
- **REPRODUCTION:** reduced motion để ổn định scene → click phần trống của vòng ngoài → selection rỗng; click vị trí node ChemLab → selection `chemlab`.
- **AFFECTED VIEWPORTS / THEMES / BROWSERS:** đường hit testing chung; tái hiện Chrome desktop 1440px, dark. Chưa chạy click orbit riêng trên mọi engine/mobile.
- **SOURCE FILES AND LINE NUMBERS:** `index.html:207,298`; `src/modules/nexus.js:62`; `src/three/nexus-scene.js:230–245`.
- **RUNTIME EVIDENCE:** E/`forensic-audit.json`, orbitClick và nodeClick.
- **ROOT CAUSE / CONTRIBUTING FACTORS:** raycaster intersect `nodes.map(item => item.node)`, không intersect orbit lines; copy dùng quỹ đạo như vùng tương tác thật.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** thao tác hụt, hiểu sai mô hình; vẫn có hàng button rõ và accessible nên mức P3.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** ưu tiên copy đúng “điểm/tên Lab”; thấp. Nếu muốn hit cả orbit phải xử lý vòng gần nhau, label, touch và camera; scope/rủi ro cao hơn, cần duyệt riêng.
- **REGRESSION TEST REQUIREMENTS:** hướng dẫn khớp hành vi, click/touch node, keyboard button, chọn/bỏ chọn; nếu sửa hit area thì test không chọn nhầm orbit.

### AUD-11 — Cascade nhiều lớp và tài liệu không còn phản ánh đầy đủ CSS

- **CATEGORY / SEVERITY / CONFIDENCE / STATUS:** VERIFIED FACT + technical debt; P3; High; Verified.
- **USER-VISIBLE SYMPTOM:** không phải mọi override gây lỗi; AUD-02/03 cho thấy state mới vẫn chịu quy tắc cũ.
- **EXPECTED / ACTUAL:** màu/layout có ownership rõ; thực tế token nền/teal định nghĩa trong tokens, planet-hero rồi living-universe; radius/layout/hover được ghi đè tiếp ở premium/evolution.
- **REPRODUCTION / AFFECTED VIEWPORTS:** lần theo import order và computed style, đặc biệt light-menu và selected-tablet; không có một viewport duy nhất cho nợ kỹ thuật.
- **AFFECTED THEMES / BROWSERS:** toàn bộ theme/component dùng cascade, không phải bug engine.
- **SOURCE FILES AND LINE NUMBERS:** `src/main.js:1–7`; `tokens.css:1–50`; `planet-hero.css:1–32`; `living-universe.css:1–33,154`; `premium.css:69,82,91,105,141`.
- **RUNTIME EVIDENCE:** cascade dẫn đến AUD-02/03; gradient hiện diện trong source trong khi README ghi không dùng gradient.
- **ROOT CAUSE / CONTRIBUTING FACTORS:** nhiều lớp nâng cấp giữ selector lịch sử, một số state không reset thuộc tính phụ thuộc flex direction; chưa có component ownership cho token/state.
- **USER IMPACT / RISK IF LEFT UNCHANGED:** sửa một điểm dễ hồi quy điểm khác; không chứng minh CSS hiện tại chậm chỉ vì dài.
- **POSSIBLE REMEDIATION / IMPLEMENTATION RISK:** consolidate theo component sau bugfix, giữ screenshot và computed invariants; vừa–cao nếu làm toàn cục. Xác nhận quyết định no-gradient rồi đồng bộ source/docs trong scope được duyệt.
- **REGRESSION TEST REQUIREMENTS:** visual/state matrix, hai theme, breakpoint edges, focus/hover/selected/reduced motion; không chỉ build.

## 7. Visual Consistency Assessment

Lower sections nhất quán hơn giả thuyết ban đầu: palette teal + màu môn, đường nét mảnh, circle/orbit motif, cách đặt eyebrow và font Việt có hệ thống. Labs → Nexus → FAQ → footer có cùng nhiệt độ màu và nhịp khoảng cách. Hero là ngoại lệ có chủ đích: ảnh vũ trụ, chữ Prata lớn và white CTA.

Light mode làm ngoại lệ rõ hơn vì Hero vẫn tối trong khi lower nền kem. Scroll recede và depth có ích nhưng chưa nối được ranh giới nền; sự khác biệt này là vấn đề art direction mức nhẹ, không phải lỗi theme toàn trang.

Pill buttons và category tags lặp khá nhiều, nhưng CTA chạm tốt và labels ngắn; không đủ cơ sở loại toàn bộ. Một số glow/tilt/card pulse chồng lớp khi hover làm tín hiệu hơi nhiều; ưu tiên phản hồi focus/selection hơn thêm hiệu ứng. Không có bằng chứng phải đổi logo, làm theme/menu icon khác thường hoặc tạo CTA phức tạp mới.

## 8. Hero Media and Planet Motion Findings

### Media thực tế

Kích thước WebP đo bằng Pillow; video dimensions từ HTMLVideoElement; codec/fps/duration/bitrate lấy từ MP4 `mdhd`, `stts`, `stsz`, `stsd`. FFmpeg kèm Playwright không hỗ trợ demux MP4 nên không dùng kết quả lỗi của nó làm chẩn đoán media hỏng.

| Planet | Poster | MP4 | Duration / FPS | Video payload bitrate | MP4 bytes |
|---|---|---|---|---:|---:|
| Earth | 1920×1086, 151.650B | 1276×720, AVC/H.264 | 10,0417s / 24 | ~6,066 Mbit/s | 7.782.891 |
| Venus | 1920×1086, 148.158B | 1276×720, AVC/H.264 | 10,0417s / 24 | ~7,352 Mbit/s | 9.396.638 |
| Mars | 1920×1086, 127.350B | 1276×720, AVC/H.264 | 10,0417s / 24 | ~6,977 Mbit/s | 8.926.359 |

Mỗi video có 241 video samples; bitrate ở đây là trung bình payload track, không phải thông số encoder hay peak bitrate. MP4 còn chứa AAC audio khoảng 161KB/track; không phát ra tiếng vì muted. Không nghe hoặc đánh giá nội dung audio.

Cutout Earth/Venus/Mars đều 2048×2048 PNG, lần lượt 6.925.305 / 5.327.460 / 5.495.420 bytes. Có alpha/cạnh cutout được dùng như hình cầu độc lập; không có sphere render hay texture rotation runtime ở Hero.

### Compositing và chuyển động

- Poster `background-size:cover`, center; video `object-fit:cover`, opacity chuyển .22s tới **1**, không phải overlay .5 hay playback .5 lịch sử.
- Playback rate thực **1**; computed filter `none`. Shade phủ nền rgba với alpha .62 áp cho cả nguồn poster/video.
- Khi video hiện, poster vẫn phía dưới nhưng không góp chi tiết vì video opaque. Pause video giữ `.is-playing`, nên có thể quan sát frame video tĩnh riêng; reduce-motion thì video bị ẩn và poster lộ ra.
- Ở 1920px, nguồn video rộng1276 phải phóng khoảng1,50× ở DPR1, khoảng3,01× theo device pixel ở DPR2. Poster cũng upscale trên DPR2 nhưng bắt đầu từ độ phân giải cao hơn.
- Side PNG chỉ translate/scale: trái 7s alternate, phải8,5s alternate với delay âm; không có tự quay bề mặt. Lighting bị đóng trong ảnh nên không đổi theo vị trí/tương tác.
- Hero Earth/Venus/Mars nền là pre-rendered video; không đủ dữ liệu nguồn để khẳng định quy trình tạo chúng là Blender hay mô phỏng quay vật lý chính xác.

Không thấy lỗi decode hệ thống trong smoke tests; một số dropped frames lúc tải có ghi trong mục12. Không có bằng chứng lỗi compositing đặc thù Safari. WebKit automation ở Windows không phải iPhone Safari.

| Hướng xử lý planet | Chất lượng / chi phí / bảo trì |
|---|---|
| Tinh chỉnh 2D | Phù hợp nhất cho side controls nhỏ; asset nhỏ, alpha/lighting nhất quán, ít thay kiến trúc; vẫn không có bề mặt quay |
| Pre-rendered animation | Thích hợp Hero có framing cố định; có thể nâng độ chi tiết nhưng tăng byte/decode; cần kiểm soát loop/poster/color |
| Hybrid | Có thể giữ nền video và cho side motion sâu hơn; tăng số pipeline và rủi ro lệch ánh sáng, chưa có nhu cầu chứng minh |
| Real-time 3D | Có camera/rotation thật và điều khiển được; thêm texture, GPU, fallback, disposal và QA mobile. Chưa được chứng minh cần cho portal hiện tại |

Blender chỉ đáng cân nhắc sau khi được duyệt tạo media pre-rendered có lighting/framing nhất quán; **chưa RECOMMENDED như điều kiện bắt buộc**. Không đề xuất WebGL thứ hai chỉ để side button trông mới.

## 9. Laboratory Artwork Assessment

| Lab | Điểm tốt | Giới hạn / đề xuất |
|---|---|---|
| ChemLab | Cấu trúc liên kết và các tâm gợi hóa học; màu teal, featured card rõ | Orbital quanh phân tử là biểu tượng lai, không biểu diễn phân tử cụ thể. Không gọi cấu trúc này là chất xác định; chỉ tinh chỉnh mật độ nếu cần |
| PhysicsLab | Sóng và con lắc dễ nhận ra; animation đủ phân biệt | Hai hiện tượng chồng nhau, không có units/axis labels. Hợp vai trò biểu tượng, không phải mô hình đo; không có lỗi khoa học định lượng được chứng minh |
| MathLab | Đồ thị và hình học giúp nhận ra môn; màu vàng phân biệt | Nhiều cạnh/crossings, graph trace nét đứt dễ phân tán ở kích thước nhỏ; refinement có ích hơn remake |
| BioLab | Double-strand/DNA gợi đúng lĩnh vực; màu xanh phù hợp | AUD-09: rung/strand chưa liền mạch, nên sửa có mục tiêu nếu duyệt; không cần thay bằng cell render chỉ vì muốn nhiều chi tiết |
| ITLab | Chip, circuit và code brackets rõ, bố cục sạch | Khái quát thiên hardware/code, chưa biểu diễn algorithms; điều này phù hợp metadata portal và không gây sai kiến thức |

Tất cả SVG viewBox360×260, vector sắc, cùng guide rings/caption/stroke. Caption 7 đơn vị SVG là chi tiết trang trí nhỏ, không phải thông tin thiết yếu bị bắt người dùng đọc. Artwork aria-hidden; tên/mô tả môn là text thật. Không thấy cần thay toàn bộ icon hoặc xây asset mới.

Ngôn ngữ nên giữ: line-art khoa học, độ dày nét tương tự, mỗi môn một accent, chuyển động phục vụ nhận diện. Cần tránh việc gán tên mô hình/vật chất cụ thể cho art trừ khi đã kiểm chứng khoa học. Motion của bảy nhóm artwork đã thay đổi thật trong test hiện có; pass này không phải chứng nhận độ chính xác khoa học.

## 10. Knowledge Nexus / Galaxy Findings

Scene đang chạy đúng đường WebGL thông thường, không phải fallback vô tình ở máy kiểm tra. Camera orthographic và plane tilt -0,9rad; spin .05rad/s tương đương chu kỳ nền khoảng126s, thêm dao động góc .16rad nên motion có chủ đích chậm. Có sphere lighting, halo/trail, core tick/dash, link pulse, 260 dust points. Không thể gọi scene hiện tại chỉ là vài vòng CSS.

Năm node được bố trí theo bán kính2,05–3,65 và góc lệch nhau; resize giữ logo HTML với tâm WebGL. Test tâm từ pixel thật ở DPR1/1,25 pass. Label sprite ẩn khi width canvas<520px, hàng button HTML giữ tên và thao tác, nên mobile nhận trải nghiệm ít label hơn một cách có chủ đích.

Chọn Lab cập nhật HUD, CTA, aria-pressed, opacity orbit/labels và scale world khoảng1,06. Click mesh/raycast và hàng button hoạt động; reset tablet có AUD-03. Fallback CSS vẫn chọn được Lab, motion pause có hiệu lực. Thử `WEBGL_lose_context.loseContext()` rồi `restoreContext()` thật: canvas 1→0→1, `.has-webgl` khôi phục. Canvas cũ detached nhưng browser vẫn phát restoration event cho nó trong lượt thử này; không được biến nghi vấn source ban đầu thành lỗi đã xác nhận.

Giá trị giáo dục hiện là **bản đồ điều hướng năm môn**, không phải graph các quan hệ tri thức thực. Links đều đi về core, radius không encode chương trình học hoặc dependency. Tăng particles không bổ sung ý nghĩa này. Có thể nâng copy giới thiệu hoặc preview nội dung đã được xác nhận; không tự dựng quan hệ liên môn, tiến độ học hay dữ liệu không tồn tại.

## 11. Light/Dark & Responsive Assessment

| Viewport | Local Chrome, hai theme | Production Chrome, hai theme |
|---|---|---|
| 320×720 | Đã duyệt Hero/Labs/Nexus/FAQ/footer; không tràn document | Smoke resize/scroll/Nexus, overflow0 |
| 375×812 | Đã duyệt cùng luồng; overflow0 | Smoke, overflow0 |
| 390×844 | Duyệt ảnh đầy đủ, menu và selection; overflow0 | Smoke, menu sáng/planet/transition có ảnh |
| 430×932 | Đã duyệt cùng luồng; overflow0 | Smoke, overflow0 |
| 768×1024 | Duyệt bổ sung sau diagnostic timeout; AUD-03 | Smoke và tái hiện AUD-03 |
| 1024×768 | Duyệt bổ sung; reset bị clip | Smoke, overflow0 không loại trừ clip |
| 1440×900 | Ảnh tất cả section, planet, hai theme | Tất cả section, planet, hai theme có ảnh |
| 1920×1080 | Duyệt bổ sung; media DPR1/2 riêng | Smoke, overflow0 |

Firefox157 và WebKit27.2 được smoke ở390/1440px, hai theme, selection/sections; bổ sung tái hiện ba lỗi01/02/03 ở390→768px. Không chạy toàn bộ 42 E2E trên hai engine này. Chrome159.0.8154.113 là engine cho bộ test mặc định và các phép đo chính.

Không phát hiện tràn ngang document trong matrix. Điều này không phủ nhận HUD clip. Việc side planets cố ý cắt một phần ra mép Hero không được báo thành horizontal overflow bug.

Header 84px ban đầu chiếm khoảng11,7% chiều cao720px; sau scroll76px. Touch controls44px và logo46px hợp lý. Có thể thu gọn header sau này, nhưng chưa có bằng chứng logo quá lớn gây không sử dụng được. Light mode lower sections có tương phản đọc tốt qua quan sát; chưa thể tuyên bố toàn bộ màu pass vì axe còn incomplete.

## 12. Motion and Performance Evidence

### Phương pháp và môi trường

Windows10.0.26300; Intel Core i5-12450HX,12 logical cores, RAM khoảng15,78GiB; Chrome159.0.8154.113 headless. Local production build; các tài nguyên CDN vẫn đi mạng thật. Browser cache tắt qua CDP; không có network throttle trong bốn lượt bảng dưới. Một lượt mỗi cấu hình, không phải median nhiều navigation hoặc dữ liệu người dùng.

Mỗi lượt: goto/load → chờ3,5s → đo Hero → lấy120 khoảng rAF → scroll Nexus/lazy mount → chờ800ms → lấy120 khoảng rAF → chọn PhysicsLab và mở FAQ dữ liệu. PerformanceObserver ghi LCP/CLS/longtask/Event Timing. CDP loadingFinished cộng encodedDataLength các request hoàn tất. Network byte gồm overhead/cách báo của CDP; không đồng nghĩa tổng tài nguyên dự án hoặc mọi byte range trong mọi browser.

| Viewport / CPU | LCP ms | CLS cuối lượt | rAF Hero median / P95 ms | rAF Nexus median / P95 ms | Long task quanh vào Nexus ms | Event Timing lớn nhất ms |
|---|---:|---:|---|---|---:|---:|
| 1440 /1× | 996 | .00159 | 8,4 /8,7 | 8,3 /8,5 | 457 | 32 |
| 390 /1× | 1068 | .00117 | 8,3 /8,7 | 8,3 /8,7 | 95 | 32 |
| 1440 /4× | 2136 | .00078 | 8,4 /16,7 | 16,6 /25,1 | 375 | 88 |
| 390 /4× | 2060 | .00071 | 8,3 /8,5 | 8,3 /8,5 | 311 | 72 |

Các khoảng rAF khoảng8,3ms cho thấy lịch callback tương ứng khoảng120Hz ở phần sample ổn định. **Không gọi đây là120FPS render được đảm bảo**, không phải GPU benchmark; long task khởi tạo xảy ra trước cửa sổ rAF ổn định. Không có khoảng>33,4ms trong các cửa sổ sample này, nhưng điều đó không loại trừ khựng lúc mount.

Hero LCP candidate cuối là video Earth. Video frames total/dropped ở thời điểm đo:108/3,104/0,89/1,88/0 theo thứ tự bảng. Chưa có evidence để quy softness thành lỗi decoder từ số drop này. Trình phát24fps không cần tạo120 video frame mới mỗi giây.

Lượt slow network riêng: download200.000B/s (~1,6Mbit/s), upload93.750B/s, latency150ms; spoof `navigator.connection.saveData=true`, không phải xác nhận header Save-Data của thiết bị thật. LCP quan sát6844ms, CLS~.00253; video readyState0 tại thời điểm snapshot, poster opacity1. Vì navigation còn tải, đây là **giá trị trong cửa sổ quan sát**, không phải LCP cuối phiên hoặc field percentile.

### Kết luận hiệu năng có giới hạn

- Initial transfer khoảng26,3MB ở cả390 và1440px. Desktop và mobile cùng nhận cutout nguồn2048px; tiết kiệm media là ưu tiên có số đo.
- Three.js được lazy load, chưa có `.nexus-canvas` ở Hero trong bốn phép đo. Chunk553,69KB/gzip138,45KB là warning build thật, không phải critical-path tải eager.
- CPU4× ảnh hưởng LCP và frame intervals desktop; mobile nhỏ hơn không phải bằng chứng điện thoại thật nhanh hơn desktop.
- Heap snapshot giá trị đơn không chứng minh leak; disposal geometry/material/texture và observer có trong source. Chưa làm soak test, GPU-memory profiling, pin hay nhiệt.
- Không có INP thực địa. Event Timing32–88ms chỉ mô tả hai nhóm tương tác đã thực hiện. Không gọi nó là INP.
- Firefox báo cảnh báo scroll-linked positioning; các warning unsupported `layout-shift`/`longtask` đến từ script observer của audit. Không gộp chúng thành lỗi ứng dụng.

### Verification thực thi

| Kiểm tra | Trạng thái / kết quả |
|---|---|
| `npm run build -- --outDir <E>/build --emptyOutDir false` | PASS;33 modules; warning poster relative và chunk>500KB |
| `node --test tests/static-lab-links.unit.mjs` | PASS3/3 |
| `npm run test:e2e -- --workers=2 --reporter=line` | PASS42/42, khoảng3,7phút; output/ảnh ngoài repo |
| Browser production preview và deployed | Đã chạy; lỗi độc lập được lưu trong register |
| axe-core4.14.1 | Đã chạy5 trạng thái;4 trạng thái không có violation tự động nhưng còn incomplete; light mobile menu có1 violation contrast |
| Lint/typecheck | NOT RUN: package không có script tương ứng |
| HIGH/BALANCED/LITE | NOT APPLICABLE: không còn mode trong code hiện tại |
| iOS Safari, điện thoại vật lý, RUM INP, GPU/energy | NOT RUN; xem mục21 |

Axe được tải vào E/`axe/` để phục vụ chẩn đoán, inject vào browser test; **không cài vào package.json/lockfile hoặc source**. Script performance sẵn có ghi output cố định vào repository nên audit dùng script tạm ngoài repo với phương pháp được mô tả ở trên.

## 13. Accessibility & Usability Findings

Điểm tốt có evidence từ E2E: skip link, button có tên, menu inert cho background, Escape trả focus, resize đóng menu đúng trạng thái, FAQ dùng aria-expanded/controls và mở bằng keyboard; nội dung không-JS vẫn dùng được; CTA/link HTTP(S) thống nhất và external links có noopener/noreferrer. Reflow/zoom có bài test hiện có, không tương đương kiểm thử mọi browser zoom/assistive technology.

Lỗi cần sửa: contrast AUD-02; thao tác reset bị clip AUD-03; chỉ dẫn orbit AUD-10. Hàng HTML button cho Nexus là giải pháp tốt cho keyboard/touch thay vì ép tương tác canvas.

Axe desktop có78 node contrast incomplete, mobile closed66; menu light còn2 contrast incomplete và1 skip-link incomplete ngoài violation đã xác nhận. Canvas, transparent compositing và trạng thái content khiến nhiều màu cần người kiểm tra. **Không tuyên bố WCAG compliance hoặc “axe pass toàn site”**. Chưa kiểm tra screen reader thật, Windows high contrast hay mọi forced-colors state.

## 14. Root Cause Analysis

| Chuỗi nhân quả | Mức bằng chứng |
|---|---|
| Reduced initial → `show()` không warm → resume chỉ sync/play → video không src → poster đứng | Source + runtime ba engine và production; High |
| Active-white selector mạnh hơn light-menu selector → computed white → contrast1,11 | Source + computed style + axe + ảnh production; High |
| Selected row flex rules + HUD column/grid225px → actions wrap ngang → clip → reset không click được | Computed flex direction/wrap/basis + bounding boxes + click timeout; High |
| Video720p thay poster1086p và cover/upscale → thiếu chi tiết tương đối | Kích thước xác minh, pause-frame quan sát; High cho mismatch, không chứng minh mọi blur do một nguyên nhân |
| 3 eager cutout2048px + Earth MP4 → cold transfer26,3MB | HTTP bodies + CDP + HTML; High |
| Lazy scene vào viewport → long task trong cùng cửa sổ | Quan hệ thời điểm có đo; causal breakdown shader/parse/context còn Likely |

Không xác nhận các nguyên nhân “WebGL bị tắt”, “quality LITE làm xấu toàn trang”, “Safari blur riêng” hay “legacy paused vẫn freeze sau reload”. Chúng không được dùng làm nền cho scope sửa.

## 15. Successful Design Elements to Preserve

- Logo chính thức đầy đủ, bản WebP256px nhỏ, core Nexus không cắt logo.
- Hero Earth/Venus/Mars, Prata display, planet switching có lede tiếng Việt và poster cục bộ.
- Hệ line-art vector, màu môn học, title Be Vietnam Pro đọc dấu Việt rõ.
- Năm Lab độc lập, metadata/URL dùng chung, link tĩnh khi JS tắt.
- Nexus orthographic giữ tâm, HTML control accessible và CSS fallback; cơ chế lazy load và visibility pause.
- Preference auto/reduce/allow, legacy running/paused migration, không gắn motion lifecycle vào button.
- FAQ thông tin/chính sách thực tế và kênh liên hệ đã xác nhận; không hứa thời gian hỗ trợ hay dữ liệu không có.
- Lower sections có typography/palette/motif thống nhất; layout ChemLab nổi bật trên desktop là quyết định có cấu trúc, không phải grid hỏng.

Không thêm EXA, không khôi phục bốn section đã bị loại, không invent URL hoặc nhập source các Lab khác vào Home.

## 16. Remediation Options and Tradeoffs

| Tiêu chí | A — Conservative Refinement | B — Selective Visual Remake | C — Full Home Remake |
|---|---|---|---|
| Cải thiện kỳ vọng | Cao với lỗi đã xác nhận/media, vừa với cảm nhận thị giác | Có thể cao cho thành phần được chọn, chưa có bằng chứng cần remake | Khó dự đoán; không giải quyết tự động lỗi state/media |
| Công sức | Nhỏ–vừa; bugfix trước, media và QA sau | Vừa–lớn; cần art direction/asset mới được duyệt | Lớn nhất; phải dựng lại cả UX và regression matrix |
| Hiệu năng | Có cơ hội giảm byte rõ, giữ lazy rendering | Tùy pipeline; art mới có thể nhẹ hoặc nặng hơn | Rủi ro thêm dependencies/scene/tải lớn |
| Regression | Thấp–vừa nếu scope tách nhỏ | Vừa–cao ở responsive/motion/media | Cao, mất các invariant đã có test |
| Bảo toàn brand | Mạnh nhất | Tốt nếu giới hạn thành phần | Rủi ro mất identity và quyết định đã chốt |
| Giá trị giáo dục | Giữ nội dung, làm chọn Lab rõ hơn | Có thể tăng nếu thêm thông tin đã xác nhận | Không đảm bảo tốt hơn nếu chủ yếu thay hình thức |
| Bảo trì | Tốt nếu consolidate đúng component | Cần quản lý pipeline cũ/mới | Có thể sạch hơn nhưng chi phí chuyển đổi lớn |

**Đề nghị A.** Giữ nền tảng, sửa01/02/03/10; ưu tiên asset sizing05 và fidelity04; profile06. Chỉ refinement có duyệt cho07/08/09. Chưa có thành phần nào bắt buộc significant redesign hoặc thay kiến trúc. Một media pipeline có variant kích thước có thể hữu ích; không cần thay framework hay motion controller.

B chỉ nên được duyệt sau khi bản A còn không đạt mục tiêu thị giác cụ thể. C chưa được evidence hiện tại hỗ trợ.

## 17. Prioritized Recommendations

1. **Bugfix:** AUD-02 và03 để đọc/chạm được; AUD-01 để lựa chọn motion có tác dụng; AUD-10 để hướng dẫn đúng hành vi.
2. **Media:** giảm cutout tải thừa trước; sau đó nâng/đồng bộ video có budget để tránh đổi nét tốt hơn nhưng dung lượng tệ hơn.
3. **Đo tiếp có mục tiêu:** CPU timeline cho lần mount Nexus; không thêm particle/quality selector trước khi biết điểm nóng.
4. **Refinement tùy duyệt:** transition light mode, tỷ lệ thẻ mobile, Bio rung/strand và mật độ Math.
5. **Maintenance:** gom ownership CSS cùng lúc chạm component, giữ state matrix; không làm đại refactor không được yêu cầu.

## 18. Claude Implementation Handoff

**Chỉ là đề xuất bàn giao. Owner phải duyệt scope trước; Claude chưa được phép bắt đầu từ báo cáo này.** Không có patch, component mới hoặc asset thay thế trong audit.

### Nhóm1 — Confirmed bug fixes

| Package | Mục tiêu / finding / source | Kết quả và ràng buộc | Acceptance / verification / Anti |
|---|---|---|---|
| C1 — Cold resume | AUD-01; `planet-hero.js:38–56,92,135–136` | Bật motion nạp đúng video hiện tại; giữ auto/reduce/allow, visibility và lazy loading | Source có warm hợp lệ; cold reduce→allow time tăng không đổi planet; all legacy/reload/rapid tests; Anti Balanced sau patch |
| C2 — Light menu contrast | AUD-02; `planet-hero.css:35`, `responsive.css:49–51` | Active state đọc được, focus vẫn rõ, desktop Hero giữ màu thích hợp | Axe+computed contrast top/scrolled hai theme; menu keyboard/resize; Anti Balanced qua ảnh và cascade |
| C3 — Tablet HUD | AUD-03; `main.css:694–705`, `living-universe.css:154,202–204` | Actions trong HUD ở selected state; không giấu reset/CTA, không nới canvas để che lỗi | Real clicks và bounds/clip ở760–1031px; năm Lab, hai theme; Anti Balanced, nâng High nếu refactor layout chung |
| C4 — Orbit copy | AUD-10; `index.html:207,298`, `nexus.js:62` | Hướng dẫn đúng node/tên Lab, hoặc proposal hit area riêng | Copy nhất quán hai vị trí và reset; click/touch/keyboard. Anti Balanced; chưa được tự mở rộng raycaster |

Các package C1–C4 độc lập về mục tiêu nhưng có regression chung. Không giao nhiều agent chỉnh cùng CSS đồng thời nếu chưa phân ownership. Báo cáo không khởi tạo delegation.

### Nhóm2 — Visual refinements và performance

| Package | Mục tiêu / nguồn | Phụ thuộc / rủi ro | Acceptance / checkpoint |
|---|---|---|---|
| R1 — Cutout/media loading | AUD-05; `index.html:131–153`, `planet-hero.js:38–43,132–133` | Cần quyền xử lý nguồn đang dùng; alpha/lighting/cache và fallbacks; không thêm dịch vụ trả phí | Byte cold giảm đo được so26,3MB; rendition đủ DPR; không eager tải tất cả video. Anti Balanced; High nếu đổi asset pipeline nhiều bước |
| R2 — Hero fidelity | AUD-04; poster public/assets, video data-src, `planet-hero.css:67–81` | Sau budget R1; cần giữ Earth/Venus/Mars, framing/loop/rate, không dùng filter giả sắc | Poster/paused/playing cùng tiêu chí đã duyệt; DPR1/2, desktop/mobile, CDN failure; Anti High cho media/compositing |
| R3 — Nexus startup profile | AUD-06; `nexus.js:89–97`, `nexus-scene.js:33–137` | Chưa chọn tối ưu trước CPU trace; không chuyển chi phí vào first paint | Trace attribution và nhiều lượt đo; giữ tâm core, theme, labels, context recovery, loop; Anti High |
| R4 — Rhythm/mobile | AUD-07/08; `planet-hero.css:48–111`, `living-universe.css:38–41,110–125,210–216` | Chỉ sau duyệt hướng thị giác; không đổi layout toàn site, không thêm gradient | Scroll hai theme, ảnh390/1440,320px và zoom; CTA/text đầy đủ. Anti Balanced |
| R5 — Artwork refinement | AUD-09; `artwork.js:26–32`, `living-universe.css:96,106`; Math tùy duyệt | Giữ SVG, strokes/accent/caption chung; không tự invent model khoa học | Multi-frame Bio liền mạch và frame reduce rõ; mọi Lab vẫn recognisable; Anti Balanced, High nếu thành simulation |
| R6 — Component CSS ownership | AUD-11; CSS import và selectors nêu ở register | Sau C2/C3; không xóa override hàng loạt hoặc đổi token toàn cục | Snapshot/state parity ngoài phần duyệt; source/docs thống nhất gradient policy. Anti High nếu scope nhiều component |

### Nhóm3 — Major redesign proposals

Chưa có package major redesign được khuyến nghị. Nếu owner muốn B/C, cần brief mới với mục tiêu học tập/điều hướng, phạm vi component, asset budget và tiêu chí giữ brand. Không coi đó là phần tiếp theo tự động của audit.

### Nhóm4 — Optional experiments

So sánh có kiểm soát cutout2D tốt hơn với pre-render ngắn; thử copy Nexus nêu rõ đây là bản đồ môn học; thử tỷ lệ artwork mobile gọn hơn. Chỉ làm khi được duyệt. Blender không được đánh dấu RECOMMENDED vì audit chưa chứng minh lợi thế hơn việc sửa pipeline2D hiện có. Không có lý do thêm real-time3D vào Hero lúc này.

## 19. Anti Independent Review Plan

Đây là kế hoạch, **chưa gửi yêu cầu hoặc gọi Anti**.

- Balanced: kiểm tra riêng từng C1/C2/C3/C4, đọc reproduction trước rồi tái hiện độc lập; không dựa vào ảnh sau sửa để tuyên bố root cause đã giải quyết.
- High: graphics/media R2, lifecycle/performance R3 và consolidate rộng R6. Yêu cầu before/after cùng browser/DPR/network và xem trace nếu tuyên bố tối ưu CPU/GPU.
- Checkpoint sau bugfix, sau media, rồi trước đề nghị phát hành. Mỗi checkpoint xác nhận scope đã được owner duyệt và chỉ xem diff liên quan.
- Review phải kiểm tra invariants motion, fallback, independent Lab URLs, đầy đủ logo và tiếng Việt; không reintroduce EXA/các section đã xóa.

## 20. Validation Criteria for Future Implementation

Các tiêu chí dưới đây là yêu cầu nghiệm thu tương lai, không phải test đã sửa trong audit:

1. Tái hiện bốn bug hiện tại trước sửa, kiểm tra lại sau sửa; thêm assertion phù hợp vào bộ test khi được phép implement.
2. C1: cold system reduce, saved true, legacy paused/running, explicit false; allow/reduce, repeated reload, planet switching, tab/section visibility. Dùng `playing/readyState/currentTime`, không chỉ `paused`.
3. C2: contrast và focus active/normal top/scrolled, overlay light/dark, 320–1030px; screenshot sau transition đã settle.
4. C3: every action nằm trong viewport **và vùng clip**; click thật tại760/768/1024/1030/1031px. `scrollWidth=viewport` riêng lẻ không đủ.
5. Media: poster-only/paused/playing, DPR1/2, playback1, loop, logo, cutout edge alpha; ảnh local và production cùng revision; CDN failure vẫn usable.
6. Performance: cold/warm runs cùng môi trường, đo byte giảm cụ thể; không nâng video resolution vô điều kiện. Có trace nếu khẳng định giảm long task. INP thực địa chỉ báo khi có dữ liệu thực địa.
7. Motion: một canvas Nexus, state không freeze sau reload, labels/buttons dùng được dưới reduced motion, thật context loss/restoration; không tạo loop phụ không quản lý.
8. All eight viewport sizes, hai theme; Chromium đầy đủ, Firefox/WebKit smoke/flow quan trọng; Safari vật lý riêng nếu cần hỗ trợ iOS release.
9. Run build/unit/E2E; axe và manual contrast đối với incomplete; console/assets/network; keyboard/touch/zoom; report FAIL và NOT RUN trung thực.
10. Owner duyệt development scope trước code; commit/push/deploy là quyền riêng, không được cấp bởi báo cáo này.

### Completion checks của audit này

- [x] Không sửa source ứng dụng, CSS/HTML/JS/SVG/assets.
- [x] Không đổi dependency/lockfile hoặc test/expectation hiện có.
- [x] Không commit/push/deploy, không tạo branch implementation.
- [x] Git bắt đầu clean; không có thay đổi người dùng bị ghi đè.
- [x] H1–H7 có kết luận evidence-based; có điều tra thêm ngoài giả thuyết.
- [x] Đã xem hai theme, responsive, Hero media, planet motion, năm artwork và Nexus.
- [x] Đã tách lỗi, design weakness, performance risk và giả thuyết root cause.
- [x] Có measurement và môi trường cho claim performance; không có INP/thiết bị vật lý giả.
- [x] Điểm tốt, ba option, Claude handoff và Anti plan đã ghi.
- [x] Screenshots/video/diagnostics/build/test output nằm ngoài repository.
- [x] Chỉ thêm báo cáo được cho phép: `docs/audits/EDULAB_HOME_CODEX_AUDIT.md`.

## 21. Limitations and Unverified Claims

**Ba giả thuyết chưa xác minh, không tính thành bug đã tái hiện:**

| ID | Giả thuyết | Cần gì để xác minh |
|---|---|---|
| U1 | Compression/source motion blur là phần chi phối softness hơn upscale | Source render/master hoặc encode comparison cùng frame, kiểm tra chi tiết có kiểm soát |
| U2 | iOS Safari có softness/compositing regression riêng | Thiết bị iPhone/iPad thật, cùng media/frame/DPR, thông tin Safari/device |
| U3 | Các loop/scene gây GPU-memory leak hoặc energy degradation trong phiên dài | Soak test, GPU/resource trace và đo năng lượng/thiết bị thực; heap đơn lẻ không đủ |

Những giới hạn khác không được ngụy trang thành kết quả pass:

- Chrome có đầy đủ matrix; Firefox/WebKit chỉ smoke và tái hiện lỗi chính, không full suite/mọi viewport. WebKit automation trên Windows **không tương đương physical iOS Safari**.
- Test visibility hiện có dùng override `document.hidden`/event; không phải đầy đủ vòng đời backgrounding của hệ điều hành. Không có phép đo pin, GPU utilization/draw-call cost hay bộ nhớ decoder dài hạn.
- Performance4 cấu hình, mỗi cấu hình một lượt; network/CDN/driver cache ảnh hưởng. Có long task nhưng chưa CPU stack attribution. Không có RUM/CWV percentile hay INP thực địa.
- Save-Data là browser-property spoof kèm CDP throttle, không phải một điện thoại bật chế độ tiết kiệm dữ liệu thật.
- Axe không chứng nhận accessibility toàn site; nhiều contrast checks incomplete. Chưa dùng screen reader/forced colors trên thiết bị thật.
- Chưa xác minh hoạt động học tập bên trong năm website Lab, trạng thái phát hành hoặc quyền sử dụng nguồn media CDN. Audit chỉ kiểm tra portal và đích URL đang cấu hình; không đưa kết luận pháp lý.
- Một số section screenshots gồm fixed header/back-to-top tại vị trí do browser chụp element dài; dùng viewport/settled-menu/transition PNG để nhận xét overlap. Không coi header xuất hiện giữa ảnh section dài là layout bug.
- Lượt diagnostic matrix đầu dừng ở768px khi reset không click được; lỗi giữ nguyên, sau đó script bổ sung đã duyệt các chiều rộng còn lại. Không sửa ứng dụng để làm diagnostic pass.
- Không có bằng chứng hiện tại cần full remake, real-time planet scene, Blender bắt buộc hay nhiều particle hơn. Đây sẽ là quyết định thiết kế mới, cần brief và phê duyệt riêng.

**TRẠNG THÁI: AUDIT COMPLETE — IMPLEMENTATION NOT AUTHORIZED**
