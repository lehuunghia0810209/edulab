// What Shin notices and says. First match wins, so put narrow targets before wide ones.
// Lines stay short, friendly and true; facts here follow the same accuracy rule as the rest of the site.
export const SHIN_ASSETS = { model: '/assets/shin/shin.glb', face: '/assets/shin/shin-face.webp' };

// `after` is what Shin does once the line is out: beats of a skit, see SHIN_SKITS.
const LAB_LINES = {
  chemlab: { clip: 'present', after: [{ for: 2.2, look: 'user' }, { for: 1.8, clip: 'shrug', look: 'user' }], lines: ['ChemLab đây! Có 118 nguyên tố đang chờ bạn làm quen.', 'Thử phản ứng ở đây thì không lo cháy bếp đâu.', 'Hóa học nè. Pha trộn thoải mái, mình đứng xa một chút…', 'Phản ứng nào cũng có câu chuyện riêng. Bạn mở đầu nhé?'] },
  physicslab: { clip: 'bounce', after: [{ for: 2.4, look: 'user' }, { for: 1.4, clip: 'wobble' }, { for: 1.2, look: 'user', mood: 'happy' }], lines: ['PhysicsLab đó! Newton mà thấy mình bay chắc sẽ nhíu mày.', 'Lực, sóng, điện, ánh sáng. Bạn muốn thử cái nào trước?', 'Vật lý vui nhất là lúc tự tay thử.', 'Mình rơi rất đẹp. Vật lý giải thích được, mình thì không.'] },
  mathlab: { clip: 'think', after: [{ for: 2.4, look: 'user' }, { for: 3.2, clip: 'tailcheck', look: 'tail' }], lines: ['MathLab nè. Đuôi mình cong thế này, bạn vẽ lại bằng đường nào nhỉ?', 'Toán mà nhìn thấy được thì dễ hiểu hơn hẳn.', 'Để mình nghĩ… à không, để bạn nghĩ mới vui.', 'Mình đếm được tới bốn chân. Phần còn lại nhờ bạn!'] },
  biolab: { clip: 'lean', after: [{ for: 2.4, look: 'user' }, { for: 3.1, clip: 'groom' }], lines: ['BioLab đây. Mỗi tế bào có nhân của bạn chứa gần 2 mét ADN đấy!', 'Thế giới sự sống ở ngay đây. Có cả họ hàng nhà mèo!', 'Nhìn thật gần, bạn sẽ thấy điều bất ngờ.', 'Mèo cũng là sự sống. Nghĩa là mình có liên quan!'] },
  itlab: { clip: 'notice', after: [{ for: 2.2, look: 'user' }, { for: 1.8, clip: 'paw' }], lines: ['ITLab! Chỉ với 0 và 1 mà làm được bao nhiêu chuyện.', 'Ở đây người ta bắt bug. Mình là mèo, mình bắt giỏi lắm.', 'Viết vài dòng lệnh rồi xem máy tính làm theo nhé.', 'Mình từng nằm lên bàn phím. Đó cũng tính là lập trình nhỉ?'] },
};
const lab = id => ({ id, selector: `[data-lab="${id}"], [data-shin="${id}"]`, ...LAB_LINES[id] });

export const SHIN_CONTEXTS = [
  { id: 'venus', selector: '.planet-side[data-planet="venus"]', clip: 'notice', lines: ['Sao Kim nóng khoảng 465 °C. Mình ngắm từ xa thôi nhé!', 'Sao Kim tự quay một vòng còn lâu hơn một năm của nó.'] },
  { id: 'mars', selector: '.planet-side[data-planet="mars"]', clip: 'lean', lines: ['Trên Sao Hỏa, hoàng hôn có màu xanh lam. Lạ ghê!', 'Sao Hỏa có ngọn núi lửa cao hơn Everest nhiều lắm.'] },
  { id: 'earth', selector: '.planet-side[data-planet="earth"]', clip: 'acknowledge', lines: ['Về nhà thôi! Khoảng 71% bề mặt Trái Đất là nước.', 'Trái Đất! Nơi duy nhất mình biết là có cá.'] },
  { id: 'theme', selector: '#theme-toggle', clip: 'acknowledge', lines: ['Sáng hay tối, bạn thích kiểu nào?'] },
  { id: 'start', selector: '.planet-primary-cta, .planet-scroll, .header-cta', clip: 'present', lines: ['Đi thôi! Năm phòng Lab ở ngay bên dưới.', 'Bấm vào đây, mình dẫn bạn đi xem.', 'Đi thôi, mình giữ chỗ cho bạn rồi!'] },
  { id: 'facebook', selector: 'a[href*="facebook.com"]', clip: 'wave', lines: ['Ghé Facebook chào chủ nhà một câu nhé!', 'Facebook của chủ nhà ở đây nè. Ghé chơi nhé!'] },
  { id: 'email', selector: 'a[href^="mailto:"]', clip: 'present', lines: ['Có góp ý hay thấy lỗi? Viết thư cho EduLab ở đây.', 'Viết ngắn viết dài đều được. Mình canh hộp thư cho!'] },
  { id: 'ownership', selector: '[data-faq-topic="Bản quyền"]', clip: 'acknowledge', lines: ['Phần này nói về bản quyền. Đọc nhanh thôi, dễ hiểu mà.'] },
  { id: 'information', selector: '.faq-item', clip: 'lean', lines: ['Bạn tò mò điều gì? Bấm vào câu hỏi để xem câu trả lời.', 'Tò mò là tốt. Mèo nào cũng nói vậy.'] },
  ...['chemlab', 'physicslab', 'mathlab', 'biolab', 'itlab'].map(lab),
  { id: 'galaxy', selector: '#nexus-viewport', corner: true, clip: 'lean', lines: ['Mỗi điểm sáng là một môn học. Chọn thử một điểm nhé!', 'Nhìn các sợi sáng kìa. Mình muốn vồ quá…'] },
  { id: 'credits', selector: '.footer-bottom', clip: 'acknowledge', lines: ['EduLab do REVENGER STUDIO thực hiện. Cảm ơn bạn đã xem tới đây!'] },
];

// Where Shin may land. The top edge of each match is a ledge.
// Free space decides whether, where and at what size: a spot that would cover text or a control is never used.
export const SHIN_PERCHES = [
  { selector: '.lab-card', poses: ['sit', 'stand', 'lie', 'walk', 'peek'] },
  { selector: '.lab-card-footer .btn', poses: ['sit'], inset: 48 },
  { selector: '.planet-primary-cta', poses: ['sit'], inset: 60 },
  { selector: '.section-string', poses: ['stand', 'sit', 'walk'], inset: 120 },
  { selector: '.galaxy-controls .nexus-node', poses: ['sit', 'stand'], inset: 40 },
  { selector: '.faq-item', poses: ['sit', 'lie', 'peek'] },
  { selector: '.site-footer', poses: ['sit', 'stand', 'lie', 'walk', 'peek'], inset: 90 },
  { selector: '.footer-bottom', poses: ['sit', 'lie', 'walk'], inset: 70 },
];

export const SHIN_SECTIONS = {
  'kham-pha-lab': { clip: 'present', lines: ['Năm phòng Lab, năm thế giới. Chọn một phòng nhé!'] },
  nexus: { clip: 'notice', lines: ['Đây là Knowledge Galaxy, nơi năm môn học nối với nhau.'] },
  faq: { clip: 'lean', lines: ['Thắc mắc về EduLab? Câu trả lời ở đây.'] },
  footer: { clip: 'wave', lines: ['Tới cuối trang rồi! Muốn quay lại Lab nào không?'] },
};

// Said when the visitor brings another planet to the front of the Hero.
export const SHIN_PLANETS = {
  earth: ['Nhìn từ đây, Trái Đất đẹp thật.'],
  venus: ['Sao Kim tự quay ngược chiều với hầu hết hành tinh khác.'],
  mars: ['Sao Hỏa đỏ là nhờ bụi có oxit sắt, giống như gỉ sắt.'],
};

export const SHIN_LINES = {
  hello: ['Chào bạn! Mình là Shin, bạn đồng hành ở EduLab.', 'Meo! Mình là Shin. Cứ dạo thong thả, mình đi cùng.'],
  morning: ['Chào buổi sáng! Mình là Shin. Hôm nay khám phá gì nào?'],
  evening: ['Buổi tối vui nhé! Mình là Shin, bạn đồng hành ở EduLab.'],
  late: ['Khuya rồi đó! Mình là Shin. Xem một chút rồi ngủ nhé.'],
  pet: ['Hihi, nhột!', 'Thích quá. Thêm một cái nữa đi!', 'Rừ… rừ…', 'Bạn vừa chạm vào mình đúng không?', 'Ngay đó… đúng chỗ đó…'],
  petMany: ['Chóng mặt rồi nè!', 'Để mình xoay một vòng cho bạn xem!'],
  boo: ['Ú òa!', 'Ú òa! Bạn có giật mình không?', 'Mình trốn kỹ ghê chưa!'],
  sleep: ['Zzz…', 'Khò… khò…'],
  light: ['Ối, sáng quá!', 'Chói mắt mèo rồi!'],
  dark: ['Tối thế này mình nhìn rõ hơn nhiều.'],
  idle: ['Bạn cứ xem thong thả, mình chờ.', 'Mình vừa thấy một ngôi sao nháy mắt.', 'Bạn đang nghĩ gì thế?'],
  touch: ['Mình ở ngay mép màn hình. Chạm vào mình khi cần nhé!'],
};

// Little scenes: each beat joins an action, a look, a face and, at the right moment, a line. `for` is in seconds.
// `on`: ledge, air or any. `energy`: how lively the visit must be (0 nobody around, 1 playing). `nudge`: when a paw hits the ledge.
export const SHIN_SKITS = [
  { id: 'tail', on: 'ledge', energy: [.25, 1], beats: [{ for: .8, look: 'tail', mood: 'curious' }, { for: 1.9, clip: 'tailcheck', look: 'tail' }, { for: 1.1, look: 'tail', mood: 'surprised' }, { for: 2.8, look: 'user', mood: 'shy', say: ['À… đuôi của mình.', 'Mình biết đó là đuôi mình mà.'] }] },
  { id: 'push', on: 'ledge', energy: [.3, 1], beats: [{ for: .8, look: 'down', mood: 'smug' }, { for: .7, look: 'user', mood: 'smug' }, { for: 2.2, clip: 'nudge', look: 'down', nudge: [.6, 1.1, 1.6] }, { for: 2.9, clip: 'innocent', look: 'user', say: ['Mình có làm gì đâu…', 'Nó tự rung đấy chứ.'] }] },
  { id: 'groom', on: 'ledge', energy: [0, .8], beats: [{ for: 1.4, clip: 'groom', look: 'down' }, { for: 3.4, look: 'user', mood: 'shy', say: ['Mèo nào cũng phải chải chuốt mà.', 'Đừng nhìn, mình đang chải lông.'] }] },
  { id: 'hum', on: 'ledge', energy: [.15, .8], beats: [{ for: 3.3, clip: 'hum', look: 'up', say: ['Là la la…', 'Tùng tùng, tùng tùng…'] }, { for: 1.2, look: 'user', mood: 'happy' }] },
  { id: 'stretch', on: 'ledge', energy: [0, .45], beats: [{ for: 2.3, clip: 'stretch', look: 'up' }, { for: 1.3, clip: 'shake' }, { for: 1.3, look: 'user', mood: 'happy' }] },
  { id: 'sneeze', on: 'any', energy: [0, 1], beats: [{ for: 1.35, clip: 'sneeze' }, { for: 3, look: 'user', mood: 'shy', say: ['Hắt xì! Chắc là bụi sao.', 'Hắt xì! Xin lỗi, mũi mình nhột.'] }] },
  { id: 'star', on: 'any', energy: [0, .6], beats: [{ for: 1.7, look: 'up', mood: 'curious' }, { for: 1.1, clip: 'notice', look: 'up' }, { for: 3, look: 'user', mood: 'guide', say: ['Mình vừa thấy một ngôi sao nháy mắt.', 'Trên kia rộng ghê. Bạn có thấy vậy không?'] }] },
  { id: 'wonder', on: 'any', energy: [0, .6], beats: [{ for: 2.7, clip: 'think', look: 'up' }, { for: 3.4, look: 'user', mood: 'curious', say: ['Mèo rơi hay tiếp đất bằng chân. Vì sao vậy nhỉ?', 'Bạn có bao giờ tự hỏi vì sao trời màu xanh không?', 'Nếu mình kêu meo ngoài vũ trụ, có ai nghe không nhỉ?'] }] },
  { id: 'catch', on: 'air', energy: [.3, 1], beats: [{ for: .7, look: 'up', mood: 'excited' }, { for: 2.9, clip: 'catch', look: 'up' }, { for: 2.4, clip: 'shrug', look: 'user', say: ['Hụt mất rồi!', 'Suýt nữa thì bắt được.'] }] },
  { id: 'swim', on: 'air', energy: [.3, 1], beats: [{ for: 2.9, clip: 'swim', look: 'right' }, { for: 2.6, look: 'user', mood: 'happy', say: ['Bơi trong không gian là phải thế này nè.', 'Mình bơi giỏi lắm, miễn là không có nước.'] }] },
  { id: 'show', on: 'air', energy: [.5, 1], beats: [{ for: 1.6, clip: 'spin' }, { for: 2.9, clip: 'dizzy', say: ['Ôi… sao có tới ba bạn thế này?'] }, { for: 1.3, clip: 'shake' }] },
];
// Scenes with a cause of their own.
export const SHIN_CUES = {
  dizzy: { id: 'dizzy', beats: [{ for: 2.8, clip: 'dizzy', say: ['Khoan… mình hoa mắt rồi!', 'Bạn xoay nhanh quá!'] }, { for: 1.3, clip: 'shake' }, { for: 1, look: 'user', mood: 'happy' }] },
  doze: { id: 'doze', beats: [{ for: 2.6, clip: 'yawn', look: 'up', mood: 'sleepy' }, { for: 4.3, clip: 'doze', look: 'down', mood: 'sleepy' }] },
  rouse: { id: 'rouse', beats: [{ for: .8, look: 'user', mood: 'sleepy' }, { for: 2.3, clip: 'stretch', look: 'up' }, { for: 2.8, look: 'user', mood: 'happy', say: ['Ơ, mình ngủ quên mất!', 'Bạn quay lại rồi!', 'Mình đâu có ngủ. Mình nhắm mắt suy nghĩ thôi.'] }] },
};
