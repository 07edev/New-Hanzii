# CLAUDE.md — Dự án học tiếng Trung (Hanzii-style)

## Tổng quan dự án
App học tiếng Trung dành cho người Việt, xây dựng bằng React Native + Expo Router.  
Mục tiêu: **clone đầy đủ trải nghiệm Hanzii Dict** — app từ điển Hán-Việt số 1 Việt Nam (1M+ downloads, 4.6★, 26k+ reviews).

---

## Stack kỹ thuật hiện tại (Frontend)
- **Framework**: React Native 0.81, Expo SDK 54, Expo Router 6 (file-based routing)
- **Language**: TypeScript
- **Storage**: AsyncStorage (local only — cần migration lên backend)
- **AI**: Groq API (`llama-3.3-70b-versatile`) — tạo mẫu câu, hội thoại, từ vựng
- **TTS**: expo-speech (zh-CN)
- **Animation**: react-native-reanimated 4, Animated API
- **SVG / Stroke**: react-native-svg + `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/{char}.json`

## Stack kỹ thuật cần thêm (Backend)
- **Runtime**: Node.js + Express (hoặc Fastify)
- **Database chính**: PostgreSQL — từ điển, user, deck, progress
- **Cache**: Redis — kết quả tìm kiếm hot, session
- **Auth**: JWT + Refresh Token (hoặc Supabase Auth để nhanh hơn)
- **File/Media**: Cloudinary hoặc S3 — audio phát âm, ảnh OCR
- **OCR**: Google Cloud Vision API hoặc Tesseract.js
- **Push notification**: Expo Notifications + server-side trigger
- **Hosting gợi ý**: Railway / Render (free tier có sẵn) hoặc VPS riêng
- **ORM**: Prisma (type-safe, dễ migrate)

---

## Cấu trúc thư mục hiện tại (Frontend)
```
myApp/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx        # Trang chủ — dashboard
│   │   ├── explore.tsx      # Tra cứu từ điển
│   │   ├── favorite.tsx     # Từ yêu thích
│   │   └── practice.tsx     # Luyện tập (Flashcard/Quiz/Stats)
│   ├── ai-lesson/
│   │   ├── index.tsx        # Tạo & chọn bài học AI
│   │   ├── [id].tsx         # Chi tiết bài học AI
│   │   └── review/[id].tsx
│   ├── character/[id].tsx   # Chi tiết chữ Hán
│   ├── settings.tsx
│   └── _layout.tsx
├── components/
│   ├── Flashcard.tsx            # Lật thẻ 2 chiều CN↔VI
│   ├── Quiz.tsx                 # Trắc nghiệm 4 đáp án theo chủ đề
│   ├── StatisticsScreen.tsx
│   └── StrokeOrderAnimation.tsx # Animation + luyện viết nét chữ
├── services/
│   ├── chineseAPI.ts            # Từ điển local, search score-based
│   ├── groqService.ts           # Groq AI API
│   ├── aiLessonService.ts
│   ├── statisticsService.ts     # Streak, quiz history, study time
│   ├── favoriteService.ts
│   ├── searchHistoryService.ts
│   └── settingsService.ts
├── data/
│   └── viet-han.json            # 700 từ vựng (ID 1–700)
└── types/
    └── character.ts             # Interface Character, QuizCategory
```

## Cấu trúc backend cần xây dựng
```
backend/
├── src/
│   ├── routes/
│   │   ├── auth.ts          # register, login, refresh token
│   │   ├── dictionary.ts    # search, word detail, radical
│   │   ├── deck.ts          # tạo/sửa/xóa deck, thêm từ vào deck
│   │   ├── srs.ts           # SRS review session, schedule next review
│   │   ├── progress.ts      # streak, stats, quiz history
│   │   ├── ocr.ts           # upload ảnh → trả về danh sách từ
│   │   ├── community.ts     # Q&A, bài đăng, bình luận
│   │   └── notification.ts  # push token, schedule notification
│   ├── middleware/
│   │   ├── auth.ts          # JWT verify
│   │   └── rateLimit.ts
│   ├── services/
│   │   ├── srsAlgorithm.ts  # SM-2 hoặc FSRS algorithm
│   │   ├── ocrService.ts
│   │   └── ttsService.ts    # cache audio file
│   └── prisma/
│       └── schema.prisma
├── .env
└── package.json
```

---

## Dữ liệu hiện tại
- **700 từ** trong `data/viet-han.json`: `id, character, pinyin, vietnamese, example?, category?`
- **20 chủ đề quiz**: animal, color, food, emotion, time, nature, place, family, job, clothing, hobby, technology, transport, body, study, number, health, shopping, daily
- Mapping ID → category cứng trong `chineseAPI.ts:getCharactersByCategory()`

## AsyncStorage Keys (local, sẽ migrate lên backend)
| Key | Service | Nội dung |
|-----|---------|---------|
| `@hanzii_statistics` | statisticsService | streak, quiz history, wordsLearned |
| `@hanzii_settings` | settingsService | autoPlaySound, speechRate, dailyGoal |
| `@hanzii_ai_lessons` | aiLessonService | lịch sử bài học AI |
| `@hanzii_favorites` | favoriteService | mảng ID/character yêu thích |
| `@hanzii_search_history` | searchHistoryService | lịch sử tìm kiếm |

---

## Design System
- **Background chính**: `#0d1117` (dark navy)
- **Card background**: `#1c1c1e` / `#1c1c2e`
- **Accent gradient**: `['#667eea', '#764ba2']` (tím-xanh)
- **AI gradient**: `['#667eea', '#764ba2', '#f093fb']`
- **Success**: `#11998e` / `#38ef7d`
- **Text chính**: `#FFFFFF`, phụ: `#8e8e93` / `#888`
- Border radius phổ biến: 12, 16, 20, 24

---

## So sánh tính năng: Hanzii Dict vs Dự án hiện tại

### 1. TỪ ĐIỂN & TÌM KIẾM
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Số từ vựng | 200,000+ | 700 | Cần backend + CC-CEDICT dataset |
| Ví dụ câu thực tế | 220,000+ | ~50% từ có ví dụ | Cần corpus data |
| Tìm theo chữ Hán | ✅ | ✅ | Có |
| Tìm theo Pinyin | ✅ | ✅ | Có |
| Tìm theo tiếng Việt | ✅ | ✅ | Có |
| Tìm theo tiếng Anh | ✅ | ❌ | Cần thêm trường `english` |
| Tìm bằng giọng nói | ✅ | ❌ | expo-speech recognition |
| Tìm bằng chữ viết tay | ✅ | ❌ | Cần handwriting recognition API |
| OCR camera | ✅ | ❌ | Google Vision API |
| Dịch câu dài / đoạn văn | ✅ | ❌ | Groq hoặc DeepL API |
| Giản thể / Phồn thể | ✅ | ❌ (chỉ giản thể) | Cần dataset phồn thể |
| Offline lookup | ✅ | ✅ (700 từ) | Bundle thêm CC-CEDICT offline |

### 2. TRANG CHI TIẾT TỪ
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Chữ Hán lớn + Pinyin | ✅ | ✅ | Có |
| Nghĩa tiếng Việt | ✅ | ✅ | Có |
| Phát âm TTS | ✅ | ✅ | Có |
| Audio người thật | ✅ | ❌ | Forvo API hoặc tự thu âm |
| Video phát âm | ✅ | ❌ | Cần media hosting |
| Animation nét viết | ✅ | ✅ | Có (hanzi-writer-data) |
| Luyện viết tay | ✅ | ✅ | Có (basic) |
| Số nét | ✅ | ❌ | Có trong hanzi-writer-data |
| Bộ thủ (radical) | ✅ | ❌ | Cần radical dataset |
| Phân tích cấu tạo chữ | ✅ | ❌ | Character tree |
| Nguồn gốc chữ / lịch sử | ✅ | ❌ | Cần etymology dataset |
| Cấp HSK (1-9) | ✅ | ❌ | Cần tag từng từ |
| Từ đồng nghĩa / trái nghĩa | ✅ | ❌ | Cần thêm vào dataset |
| Vai trò ngữ pháp | ✅ | ❌ | (danh từ, động từ...) |
| Ví dụ câu thực tế | ✅ | ❌ (chỉ 1 ví dụ đơn giản) | Cần corpus |
| Thêm vào deck | ✅ | ❌ (chỉ có favorites) | Cần deck system |

### 3. HỌC TẬP & LUYỆN TẬP
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Flashcard | ✅ | ✅ | Có (basic) |
| Spaced Repetition (SRS) | ✅ | ❌ | Cần SM-2 / FSRS algorithm |
| Quiz trắc nghiệm | ✅ | ✅ | Có |
| Bài kiểm tra nghe | ✅ | ❌ | Nghe audio → chọn chữ |
| Luyện viết (kiểm tra nét) | ✅ | ✅ | Có (basic tolerance check) |
| Luyện phát âm (AI check) | ✅ | ❌ | Cần speech-to-text + so sánh |
| Luyện theo HSK 1-9 | ✅ | ❌ | Cần HSK word list tagged |
| Deck cá nhân | ✅ | ❌ | Tạo/quản lý bộ thẻ riêng |
| Import/export deck | ✅ | ❌ | |
| Lộ trình học có câu chuyện | ✅ | ❌ | Story-based learning path |
| Mẹo nhớ bằng hình ảnh | ✅ | ❌ | Visual mnemonics |
| 30 phút học mỗi ngày | ✅ | ❌ | Daily lesson structure |
| Streak + phần thưởng | ✅ | ✅ (basic) | Cần gamification thêm |
| Widget màn hình chính | ✅ | ❌ | expo-widget |
| Widget màn hình khóa | ✅ | ❌ | |

### 4. LUYỆN THI HSK
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| 200+ đề thi thử HSK | ✅ | ❌ | Cần dataset đề thi |
| HSK 1-9 / HSKK / TOCFL / D4 | ✅ | ❌ | |
| Timer thi | ✅ | ❌ | |
| Giải thích đáp án chi tiết | ✅ | ❌ | |
| Thống kê điểm theo từng kỹ năng | ✅ | ❌ | |

### 5. AI
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Tạo bài học theo chủ đề | ✅ | ✅ | Có (Groq) |
| Sửa ngữ pháp AI | ✅ | ❌ | Grammar correction |
| Dịch có ngữ cảnh | ✅ | ❌ | Context-aware translation |
| Kiểm tra phát âm AI | ✅ | ❌ | |
| AI Voice (cảm xúc) | ✅ | ❌ | ElevenLabs hoặc TTS nâng cao |

### 6. TÀI KHOẢN & ĐỒNG BỘ
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Đăng ký / đăng nhập | ✅ | ❌ | Cần backend Auth |
| Đồng bộ nhiều thiết bị | ✅ | ❌ | Cần backend |
| Đăng nhập Google/Facebook | ✅ | ❌ | OAuth |
| Lịch sử học server-side | ✅ | ❌ (chỉ local) | |
| Premium / Subscription | ✅ | ❌ | In-app purchase |

### 7. CỘNG ĐỒNG
| Tính năng | Hanzii | Hiện tại | Ghi chú |
|-----------|--------|----------|---------|
| Forum / Q&A | ✅ | ❌ | 100k+ thành viên |
| Chia sẻ bài học | ✅ | ❌ | |
| Thảo luận chủ đề | ✅ | ❌ | |
| Tìm người học cùng | ✅ | ❌ | |

---

## Roadmap — Thứ tự ưu tiên thực tế

### Giai đoạn 1 — Nền tảng backend (làm trước khi làm gì khác)
1. **Setup backend** — Node.js + Express + PostgreSQL + Prisma + Railway deploy
2. **Auth system** — register/login JWT, đồng bộ dữ liệu local lên server
3. **Mở rộng từ điển** — Import CC-CEDICT (100k+ từ), thêm trường: `hsk_level, stroke_count, radical, synonyms, antonyms, english`
4. **API từ điển** — REST endpoints: search, word detail, radical lookup

### Giai đoạn 2 — Tính năng học tập nâng cao
5. **Deck cá nhân** — tạo/sửa/xóa deck, thêm từ từ kết quả tìm kiếm
6. **SRS (Spaced Repetition)** — thuật toán SM-2, schedule ôn tập, due cards
7. **HSK word lists** — tag cấp độ HSK 1-9 cho từng từ, lộ trình học theo HSK
8. **Thông tin từ chi tiết** — bộ thủ, số nét, nguồn gốc, từ đồng/trái nghĩa

### Giai đoạn 3 — Tính năng phân biệt
9. **OCR camera** — chụp ảnh/menu → nhận diện chữ Hán → tra từ
10. **Luyện nghe** — nghe TTS → chọn chữ đúng / điền pinyin
11. **Luyện phát âm AI** — ghi âm → so sánh với chuẩn
12. **Dịch câu / đoạn văn** — Groq context-aware translation
13. **Push notification** — nhắc học hằng ngày, SRS due reminders

### Giai đoạn 4 — Gamification & Community
14. **HSK mock exam** — đề thi có timer, giải thích đáp án
15. **Thống kê nâng cao** — biểu đồ tiến độ, phân tích điểm yếu
16. **Forum / Q&A** — cộng đồng người học
17. **Premium subscription** — in-app purchase (React Native IAP)
18. **Widget** — từ vựng ngày trên màn hình chính

---

## Quy tắc khi code
- Không thêm comment giải thích "what" — chỉ comment khi có WHY không rõ ràng
- Không tạo abstraction cho dưới 3 use case
- Mỗi service local dùng `@hanzii_` prefix cho AsyncStorage key
- Khi thêm từ vào `viet-han.json`: ID phải là string số tăng dần từ 701
- Khi thêm category mới: cập nhật `quizCategories` + `categoryMapping` trong `chineseAPI.ts`, `topicToCategoryMap` trong `aiLessonService.ts`, `suggestedTopics`
- Pinyin phải có dấu thanh điệu đầy đủ (ā á ǎ à — không dùng a1 a2 a3 a4)
- TTS luôn dùng `language: 'zh-CN'`, stop trước khi speak mới
- Groq response: parse JSON thủ công (strip ```json ... ```)
- Backend API response format: `{ success: boolean, data: T, error?: string }`
- Tất cả backend route cần auth middleware trừ: search, word detail, register, login

## Lệnh phát triển
```bash
# Frontend
cd myApp
npx expo start
npx expo start --android
npx expo start --ios

# Backend (sau khi setup)
cd backend
npm run dev        # nodemon
npm run migrate    # prisma migrate dev
npm run seed       # import CC-CEDICT data
```
