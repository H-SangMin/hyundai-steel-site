# hyundai-steel-site
현대제철 미니 홈페이지
# 현대제철 소개 페이지 — Netlify 배포 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 사이트 본문 (문구는 파일 위쪽 `const DATA`에서 수정) |
| `404.html` | 없는 주소로 들어왔을 때 보이는 안내 페이지 |
| `netlify.toml` | Netlify 설정: 빌드 없이 그대로 배포, 보안·캐시 헤더 |
| `robots.txt` | 검색엔진 수집 허용 |

## 방법 1. 드래그 앤 드롭 (가장 쉬움)
1. https://app.netlify.com 에 로그인
2. **Sites** 화면 아래 "Drag and drop your site output folder here" 영역에
   이 폴더(또는 압축을 푼 폴더)를 끌어다 놓기
3. 1분 안에 `https://임의이름.netlify.app` 주소가 생성됨
4. **Site configuration → Change site name**에서 주소 이름 변경 가능

> zip 파일을 그대로 올리지 말고, 압축을 푼 **폴더**를 끌어다 놓으세요.
> 폴더 안 맨 위에 `index.html`이 바로 보여야 합니다.

## 방법 2. Netlify CLI
```powershell
npm install -g netlify-cli
netlify login
netlify deploy --dir . --prod
```
(이 폴더 안에서 실행)

## 방법 3. GitHub 연동
이 폴더를 GitHub 저장소에 올린 뒤 Netlify에서 **Add new site → Import an existing project**로
저장소를 고르면, 이후 push할 때마다 자동 배포됩니다. 빌드 명령은 비워 두고 publish 디렉터리는 `.`입니다.

## 배포 후 확인할 것
- `[확인 필요]`로 표시된 값(설립연도·매출·임직원 수·조강 생산능력, 주소·전화 등)을 실제 값으로 교체
- 문의 폼은 실제 전송이 없습니다. Netlify Forms를 쓰려면 `<form>`에 `data-netlify="true"`와 `name` 속성을 추가하고,
  index.html의 제출 코드에서 `fetch('/', { method: 'POST', ... })`로 전송하도록 바꿔야 합니다.
