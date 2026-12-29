# 나는요, 마음 동물원

## 폴더
- public/ : 화면(index.html, style.css, app.js)과 동물 그림(img/)
- netlify/ : 서버 함수
- db/schema.sql : Neon 테이블

## 1. Neon (기록 저장)
1. neon.com에서 프로젝트를 만듭니다. 지역은 가까운 곳(싱가포르 등)을 고릅니다.
2. SQL Editor에 db/schema.sql 전체를 붙여 넣고 실행합니다.
3. Connect 버튼에서 연결 문자열(postgresql://...)을 복사합니다.

## 2. GitHub (코드 보관)
1. 새 저장소를 만듭니다(Private 권장).
2. 압축을 풀고, 폴더 '안의' 파일과 폴더를 모두 끌어다 올립니다.
   netlify.toml이 저장소 맨 위에 있어야 합니다.

## 3. Netlify (배포)
1. Add new project → Import an existing project → GitHub 저장소 선택
2. 환경 변수 3개를 추가합니다.

| 이름 | 값 |
|---|---|
| DATABASE_URL | Neon 연결 문자열 |
| TEACHER_PASSWORD | 선생님 공통 비밀번호 |
| SESSION_SECRET | 아무 글자나 32자 이상(남에게 알리지 않기) |

3. Deploy를 누릅니다. 환경 변수를 나중에 바꾸면 다시 배포해야 적용됩니다.

## 4. 수업 전
1. 학교 이름·학년·반과 선생님 비밀번호로 들어갑니다.
2. 명단에 '이름, 비밀번호'를 한 줄씩 저장합니다.
   - 일괄 등록: [명단·설정]에서 엑셀 양식을 내려받아 작성하고, 불러온 뒤 '명단 저장'을 누릅니다.
3. 학생에게 주소(QR코드)와 각자의 비밀번호를 알려 줍니다.

## 자동 삭제
- 학생을 등록한 지 1년이 지나면 그 학생의 글·그림·댓글이 삭제됩니다.
- netlify/functions/cleanup.mjs가 하루 한 번 실행되고, 교사가 로그인할 때도 정리합니다.
- Netlify의 Functions 화면에서 cleanup이 Scheduled로 보이는지 확인하세요.

## 주의
- 연결 문자열과 비밀번호는 GitHub에 올리지 않습니다.
- 실명 대신 성을 뺀 이름이나 별명을 쓰고, 학교의 개인정보 지침을 확인하세요.
- 명단에서 학생을 지우면 그 학생의 기록도 삭제됩니다. 활동이 끝나면 명단을 비우세요.
