우리 반 관찰일지 (찰칵 톡톡 + 관찰 노트)

실행 방법
1. 압축을 풀고 index.html 을 브라우저(크롬 권장)로 열어요.
2. 카메라·마이크는 https 주소 또는 localhost 에서만 켜져요.
   로컬에서 쓰려면 폴더에서 `python3 -m http.server 8000` 실행 후 http://localhost:8000 으로 접속하세요.

파일 구성
- index.html : 화면 뼈대
- style.css  : 디자인
- app.js     : 기능 (데이터 저장 코드는 파일 위쪽 DB 객체에 모여 있어요)

Firebase 연결하기
- app.js 의 DB 객체(all / get / put / del)를 Firestore 호출로 바꾸고,
  auth 객체와 login 동작을 Google 로그인으로 바꾸면 PRD 구조가 돼요.
- UID 상수는 로그인한 선생님의 uid 로 바꿔 teacherId 에 넣어요.
