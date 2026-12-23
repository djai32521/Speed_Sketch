// 제시어 목록 + 오프라인 인식용 템플릿(정규화 좌표 0~1, 획 단위) + 데모용 사전 생성 AI 평론
(() => {
  const TAU = Math.PI * 2;
  const arc = (cx, cy, rx, ry = rx, a0 = 0, a1 = TAU, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const line = (x1, y1, x2, y2) => [[x1, y1], [x2, y2]];
  const poly = (...p) => p;
  const star = () => { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.17 : 0.4; p.push([0.5 + Math.cos(a) * r, 0.53 + Math.sin(a) * r]); } return p; };
  const heart = () => Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * TAU; return [0.5 + (16 * Math.sin(t) ** 3) / 40, 0.47 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 40]; });
  const rays = () => Array.from({ length: 8 }, (_, i) => { const a = (i * TAU) / 8; return line(0.5 + Math.cos(a) * 0.27, 0.5 + Math.sin(a) * 0.27, 0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42); });
  const petals = () => Array.from({ length: 6 }, (_, i) => { const a = (i * TAU) / 6; return arc(0.5 + Math.cos(a) * 0.14, 0.33 + Math.sin(a) * 0.14, 0.075, 0.075, 0, TAU, 14); });

  window.SK_WORDS = [
    { id: "sun", ko: "태양", en: "sun", emoji: "☀️", alias: ["sun", "sunshine"], strokes: [arc(0.5, 0.5, 0.2), ...rays()] },
    { id: "house", ko: "집", en: "house", emoji: "🏠", alias: ["house", "home", "hut", "cabin", "building", "cottage"], strokes: [poly([0.25, 0.47], [0.25, 0.85], [0.75, 0.85], [0.75, 0.47]), poly([0.18, 0.49], [0.5, 0.18], [0.82, 0.49]), poly([0.45, 0.85], [0.45, 0.66], [0.56, 0.66], [0.56, 0.85])] },
    { id: "fish", ko: "물고기", en: "fish", emoji: "🐟", alias: ["fish", "goldfish", "tuna", "salmon"], strokes: [arc(0.45, 0.5, 0.28, 0.16), poly([0.72, 0.5], [0.9, 0.34], [0.9, 0.66], [0.72, 0.5]), arc(0.29, 0.46, 0.025, 0.025, 0, TAU, 8)] },
    { id: "star", ko: "별", en: "star", emoji: "⭐", alias: ["star", "starfish"], strokes: [star()] },
    { id: "heart", ko: "하트", en: "heart", emoji: "❤️", alias: ["heart", "love"], strokes: [heart()] },
    { id: "tree", ko: "나무", en: "tree", emoji: "🌳", alias: ["tree", "oak", "bush", "plant"], strokes: [arc(0.5, 0.37, 0.25, 0.23), poly([0.45, 0.9], [0.45, 0.6], [0.55, 0.6], [0.55, 0.9])] },
    { id: "umbrella", ko: "우산", en: "umbrella", emoji: "☂️", alias: ["umbrella", "parasol"], strokes: [[...arc(0.5, 0.46, 0.33, 0.27, Math.PI, TAU), [0.17, 0.46]], line(0.5, 0.46, 0.5, 0.82), arc(0.44, 0.82, 0.06, 0.06, 0, Math.PI, 10)] },
    { id: "apple", ko: "사과", en: "apple", emoji: "🍎", alias: ["apple", "fruit"], strokes: [arc(0.5, 0.58, 0.27, 0.26), line(0.5, 0.32, 0.53, 0.17), arc(0.61, 0.23, 0.07, 0.035, 0, TAU, 12)] },
    { id: "moon", ko: "달", en: "moon", emoji: "🌙", alias: ["moon", "crescent"], strokes: [[...arc(0.55, 0.5, 0.32, 0.34, Math.PI * 0.55, Math.PI * 1.45, 22), ...arc(0.68, 0.5, 0.24, 0.27, Math.PI * 1.32, Math.PI * 0.68, 18)]] },
    { id: "cup", ko: "컵", en: "cup", emoji: "☕", alias: ["cup", "mug", "coffee", "teacup"], strokes: [poly([0.25, 0.25], [0.3, 0.8], [0.65, 0.8], [0.7, 0.25], [0.25, 0.25]), arc(0.71, 0.52, 0.13, 0.13, -Math.PI / 2, Math.PI / 2, 14)] },
    { id: "glasses", ko: "안경", en: "glasses", emoji: "👓", alias: ["glasses", "eyeglasses", "spectacles", "sunglasses", "goggles"], strokes: [arc(0.3, 0.52, 0.15, 0.13), arc(0.7, 0.52, 0.15, 0.13), line(0.45, 0.5, 0.55, 0.5), line(0.15, 0.48, 0.05, 0.4), line(0.85, 0.48, 0.95, 0.4)] },
    { id: "snowman", ko: "눈사람", en: "snowman", emoji: "⛄", alias: ["snowman", "snow man"], strokes: [arc(0.5, 0.7, 0.2, 0.19), arc(0.5, 0.39, 0.14, 0.13), poly([0.38, 0.25], [0.62, 0.25]), poly([0.44, 0.25], [0.44, 0.1], [0.56, 0.1], [0.56, 0.25])] },
    { id: "car", ko: "자동차", en: "car", emoji: "🚗", alias: ["car", "automobile", "vehicle", "taxi", "truck", "van"], strokes: [poly([0.1, 0.66], [0.1, 0.5], [0.28, 0.5], [0.36, 0.34], [0.66, 0.34], [0.76, 0.5], [0.9, 0.5], [0.9, 0.66], [0.1, 0.66]), arc(0.28, 0.68, 0.08), arc(0.72, 0.68, 0.08)] },
    { id: "flower", ko: "꽃", en: "flower", emoji: "🌼", alias: ["flower", "daisy", "sunflower", "blossom", "tulip", "rose"], strokes: [arc(0.5, 0.33, 0.07, 0.07, 0, TAU, 14), ...petals(), line(0.5, 0.48, 0.5, 0.92), arc(0.6, 0.74, 0.08, 0.035, 0, TAU, 12)] },
  ];

  // 데모 모드(사전 생성) — Gemini 미술 평론가의 수상 문구 예시
  window.SK_DEMO = {
    ko: {
      awards: {
        sun: ["☀️ 광합성 유발상", "선 여덟 개로 한여름 낮 열두 시를 만들었습니다. 보는 순간 선크림을 찾게 되네요."],
        house: ["🏠 내 집 마련상", "지붕 각도가 완벽해요. 부동산 시세보다 훨씬 따뜻한 집입니다."],
        fish: ["🐟 신선도 1등급상", "꼬리 삼각형 하나로 물살이 느껴집니다. 눈알의 위치가 아주 결연하네요."],
        star: ["⭐ 한붓그리기 장인상", "다섯 꼭짓점을 한 번에 이었습니다. 손목에 별자리가 새겨져 있는 듯."],
        heart: ["❤️ 심쿵 유발상", "좌우 균형이 거의 대칭입니다. 이 하트를 받은 AI는 잠시 처리 속도가 느려졌어요."],
        tree: ["🌳 그늘 제공상", "구름 같은 잎과 듬직한 기둥. 여름에 여기서 낮잠 자고 싶습니다."],
        umbrella: ["☂️ 장마 대비상", "손잡이의 갈고리가 포인트. 비 오는 날 현관에서 찾던 바로 그 우산입니다."],
        apple: ["🍎 한입 베어 물고 싶은상", "꼭지와 잎사귀 디테일 덕분에 토마토가 아니라 확실히 사과입니다."],
        moon: ["🌙 야간 근무상", "초승달 두 곡선의 간격이 절묘합니다. 늑대도 울다가 멈출 듯."],
        cup: ["☕ 카페인 충전상", "손잡이 곡선이 따뜻한 커피 온도를 말해 줍니다."],
        glasses: ["👓 시력 교정상", "두 렌즈 크기가 같아서 어지럽지 않아요. 안경다리까지 챙긴 섬세함!"],
        snowman: ["⛄ 녹지 않는 열정상", "모자까지 씌워 주다니, 이 눈사람은 봄까지 버틸 겁니다."],
        car: ["🚗 무사고 운전상", "바퀴 두 개가 정확히 땅에 붙어 있습니다. 연비가 좋아 보이네요."],
        flower: ["🌼 꽃가루 주의상", "꽃잎 여섯 장이 고르게 피었어요. 벌들이 줄 서겠습니다."],
      },
      miss: ["🫥 추상화 장려상", "AI는 못 알아봤지만, 현대 미술관이라면 걸어 줬을 작품입니다."],
      overall: "빠른 손과 과감한 선이 돋보이는 '스피드 미니멀리스트'입니다. 완벽한 모양보다 특징 하나를 먼저 그리는 전략이 정확했어요. 다음엔 시작하자마자 가장 큰 외곽선부터 그려 보세요 — AI가 더 일찍 알아챕니다.",
      artist: "스피드 미니멀리스트",
    },
    en: {
      awards: {
        sun: ["☀️ Photosynthesis Award", "Eight lines and it's high noon in July. I reached for sunscreen."],
        house: ["🏠 First Home Award", "The roof angle is perfect. Far cosier than current market prices."],
        fish: ["🐟 Grade-A Freshness Award", "One triangle tail and I can feel the current. The eye is very determined."],
        star: ["⭐ One-Stroke Master", "All five points in a single line. Constellations live in your wrist."],
        heart: ["❤️ Heart-Flutter Award", "Nearly perfect symmetry. The AI briefly slowed down after receiving it."],
        tree: ["🌳 Shade Provider Award", "Cloudy leaves and a sturdy trunk. I'd nap under it in summer."],
        umbrella: ["☂️ Monsoon-Ready Award", "That hooked handle is the key detail. Exactly the one you grab on rainy days."],
        apple: ["🍎 Take-A-Bite Award", "The stem and leaf make it unmistakably an apple, not a tomato."],
        moon: ["🌙 Night Shift Award", "The gap between the two curves is spot on. Even wolves would pause."],
        cup: ["☕ Caffeine Refill Award", "The handle curve practically tells me the coffee temperature."],
        glasses: ["👓 Perfect Vision Award", "Matching lenses, no dizziness — and you even added the arms!"],
        snowman: ["⛄ Never-Melting Award", "A hat too! This snowman will last until spring."],
        car: ["🚗 Accident-Free Driver Award", "Both wheels firmly on the ground. Looks fuel-efficient."],
        flower: ["🌼 Pollen Alert Award", "Six evenly bloomed petals. The bees will queue up."],
      },
      miss: ["🫥 Abstract Art Encouragement", "The AI didn't get it, but a modern-art museum might hang it."],
      overall: "A 'speed minimalist' with a fast hand and bold lines. Drawing one key feature first instead of a perfect shape was exactly right. Next time start with the biggest outline — the AI will catch on even sooner.",
      artist: "Speed minimalist",
    },
  };
})();
