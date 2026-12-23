# ✏️ 스피드 스케치 (Speed Sketch)

> **Google AI Studio · Gemini API**로 만든 무료 5라운드 퀵드로우 게임
> 제시어를 보고 20초 안에 그리면 Gemini 비전이 그리는 중인 그림을 실시간으로 보고 정답을 외칩니다. 끝나면 AI 미술 평론가가 5장의 그림에 상을 줍니다.

**🔗 바로 플레이:** https://djai32521.github.io/Speed_Sketch/
**🧪 데모 모드(API 키 없이 모든 기능):** https://djai32521.github.io/Speed_Sketch/?demo

![스피드 스케치 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| ✏️ 5라운드 퀵드로우 | 라운드당 20초, 14개 제시어(태양·집·물고기·별·하트·나무·우산·사과·달·컵·안경·눈사람·자동차·꽃) 중 5개 |
| 👀 실시간 AI 추측 | 획을 그을 때마다 Gemini 비전이 캔버스 이미지를 보고 상위 3개 추측 + 확신도 + 한마디를 **구조화 출력(JSON)**으로 반환 |
| ⚡ 점수 | 맞히면 100점 + 남은 초 × 10 + 연속 보너스 |
| 🏅 AI 미술 평론가 | 게임이 끝나면 5장의 그림을 Gemini가 직접 보고 작품별 상 이름·코멘트, 총평, 화풍 별명 생성 |
| 🔌 키 없이 플레이 | 직접 구현한 오프라인 인식기($P 포인트 클라우드 방식)가 그림을 템플릿과 비교해 추측 |
| 🤖 자동 그리기(데모) | `?demo`에서 AI가 대신 손그림처럼 그려 주는 버튼 — 전체 흐름 체험용 |
| 🖊️ 입력 | 마우스·터치·펜(Pointer Events), 4색 펜, 되돌리기·지우기·건너뛰기 |
| 🔊 효과음 | 연필 사각거림·정답 차임·초읽기를 WebAudio로 합성 |
| 📱 모바일 / 🌐 한·영 | 반응형, `?lang=en` 또는 상단 버튼 |

## 사용 방법

1. 키 없이 **✏️ 그리기 시작**을 누르면 오프라인 인식기로 바로 플레이합니다.
2. Gemini 비전을 쓰려면 [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key → Create API key**로 무료 키를 발급합니다.
3. 오른쪽 위 **API 키** 버튼에 붙여넣고 모델을 고른 뒤 저장합니다. 기본 `gemini-4-neon`(빠름) · `gemini-4-carbon`(최고 성능) · `gemini-helium`(가벼움) · 직접 입력.
4. 큰 외곽선부터 그리고 특징 하나(꼭지·손잡이·바퀴)를 더하면 AI가 빨리 맞힙니다.

## 핵심 코드 — 캔버스를 이미지로 보내고 추측을 JSON으로 받기

```js
const png = canvas.toDataURL("image/png").split(",")[1];
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify({
    contents: [{ role: "user", parts: [
      { inline_data: { mime_type: "image/png", data: png } },
      { text: "그리는 중인 스케치를 보고 무엇인지 최대 3개 추측하세요." }
    ] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: { type: "OBJECT", properties: {
        guesses: { type: "ARRAY", items: { type: "OBJECT", properties: {
          label: { type: "STRING" }, label_en: { type: "STRING" }, confidence: { type: "NUMBER" } } } },
        comment: { type: "STRING" } } }
    }
  })
});
```

`label_en`(영어 단수 명사)을 제시어의 별칭 목록과 비교해 정답을 판정하므로, 한국어로 플레이해도 판정이 흔들리지 않습니다.

## 로컬 실행

```bash
git clone https://github.com/djai32521/Speed_Sketch.git
cd Speed_Sketch
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD
app.js       라운드·타이머·점수, 캔버스 드로잉, Gemini 비전 추측·평론, 자동 그리기, 효과음
pdollar.js   오프라인 인식기($P 포인트 클라우드 매칭 직접 구현)
words.js     제시어 14개와 인식 템플릿(획 좌표), 데모용 사전 생성 평론(한/영)
i18n.js      한국어/영어 UI 문구
styles.css   스케치북 스타일 (반응형)
```

## 시리즈: Google AI Studio 게임 31선

2번째 게임입니다. 전체 목록과 다른 게임은 블로그와 [GitHub 프로필](https://github.com/djai32521)에서 확인하세요.

## 라이선스

MIT

---

### English

**Speed Sketch** — a free five-round quick-draw game built with Google AI Studio (Gemini API). Draw the prompt within 20 seconds while Gemini vision looks at your unfinished canvas and calls out its top three guesses with confidence as structured JSON. When the AI names the word you score 100 + 10 per second left + streak bonus. At the end, a Gemini "art critic" looks at all five drawings and hands out funny awards. Without a key, a built-in offline recogniser ($P point-cloud matching) plays the guesser; `?demo` adds an auto-draw button and a pre-generated review. Korean by default, English via the toggle. Default model: `gemini-4-neon`.
