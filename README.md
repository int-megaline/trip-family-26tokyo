# 도쿄 가족여행 · PWA

2026.12.19(토) ~ 12.22(화) · 3박 4일 · 인천 ↔ 나리타 · 아사쿠사 숙박

| 파일 | 역할 |
|---|---|
| `index.html` | 페이지 골격 (6개 탭, PWA 메타태그) |
| `styles.css` · `family.css` | 공통 디자인 (가족여행 사이트와 동일 디자인 시스템) |
| `tokyo.css` | 도쿄 여행 전용 추가 스타일 (4일 구성, 날씨 · 예산 차트, 마트) |
| `data.enc.js` | 여정 데이터 (AES-256-GCM 암호화 · 평문은 저장소에 없음) |
| `gate.js` | 가족 비밀번호 잠금 · 복호화 후 `app.js` 로드 |
| `qrcode.js` | 탑승권 QR 생성 (qrcode-generator 1.4.4 · MIT) |
| `app.js` | 렌더링, D-Day, 진행 일정 강조, 체크리스트 · 공유 메모, PWA 설치 |
| `manifest.json` / `sw.js` | PWA 앱 정보 / 오프라인 캐시 |
| `icons/` | 파비콘 · 앱 아이콘 |

## 수정 시
- `data.js` 수정 후 `sw.js`의 `VERSION` 값을 올리고 `index.html`의 `?v=` 값도 함께 변경
- 여정 데이터는 암호화 배포 — 평문 data.js 는 저장소 밖에서 관리 후 암호화해 data.enc.js 로 교체
