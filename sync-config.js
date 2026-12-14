/* 공유 메모 서버 설정 (Firebase Firestore) — 팔순 여행과 같은 프로젝트 · 컬렉션 사용 (문서 ID c51~ 로 구분)
   Firebase 콘솔 → 프로젝트 설정 → 웹 앱 구성값을 아래 firebase 에 붙여 넣으면 서버 저장 활성화.
   비워 두면 메모는 각 기기에만 저장됨. */
window.FAM_SYNC = {
  firebase: {
    apiKey: "AIzaSyApib_OWW2WomzxEyj1ELo-FMpV28JWvVw",
    authDomain: "jeffrey-family-trip.firebaseapp.com",
    projectId: "jeffrey-family-trip",
    storageBucket: "jeffrey-family-trip.firebasestorage.app",
    messagingSenderId: "369749148230",
    appId: "1:369749148230:web:041479ade24e22153a0047"
  },
  anonymousAuth: true,       /* Firestore 규칙에서 request.auth != null 요구 시 익명 로그인 사용 */
  collection: "fam80_trip_memos"
};
