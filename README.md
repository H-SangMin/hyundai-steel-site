# hyundai-steel-site
현대제철 미니 홈페이지

# 현대제철 소개 페이지

정적 페이지(`index.html`) + 기상청 생활기상지수를 가져오는 서버 함수 1개(`api/living-weather.js`)로 구성됩니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 사이트 본문 (문구·사업장 지역코드는 파일 위쪽 `const DATA`에서 수정) |
| `api/living-weather.js` | 서버 함수: 서비스 키로 기상청 API를 호출해 결과만 돌려줌 (키가 브라우저에 노출되지 않음) |
| `dev-server.mjs` | 내 PC에서 확인용 서버 (`npm run dev`) |
| `.env.example` | 서비스 키 설정 예시 — 복사해서 `.env.local`로 사용 |
| `vercel.json` | Vercel 배포 시 보안 헤더 |
| `netlify.toml` | Netlify용 설정 (Netlify에서는 서버 함수가 동작하지 않아 날씨 칸에 오류 문구가 표시됨) |
| `404.html`, `robots.txt` | 없는 주소 안내 페이지, 검색엔진 설정 |

## 서비스 키 (중요)
- 키는 **절대 `index.html`이나 GitHub에 넣지 않습니다.** `.env.local`은 `.gitignore`에 들어 있어 커밋되지 않습니다.
- 내 PC: `.env.example`을 `.env.local`로 복사하고 `DATA_GO_KR_SERVICE_KEY=`에 키를 넣습니다.
- 배포 서비스: 대시보드의 **Environment Variables**에 `DATA_GO_KR_SERVICE_KEY`를 추가합니다.

## 내 PC에서 확인
Node.js 22 이상이 필요합니다.
```powershell
npm run dev
```
브라우저에서 http://localhost:8765 을 엽니다. (`index.html`을 더블클릭해서 열면 날씨 칸만 "불러오지 못했습니다"로 나옵니다.)

## Vercel로 배포 (GitHub 연동)
1. https://vercel.com 에 GitHub 계정으로 로그인 → **Add New → Project**
2. `hyundai-steel-site` 저장소 **Import**
3. Framework Preset: **Other**, Build Command·Output Directory는 비워 둠
4. **Environment Variables**에 `DATA_GO_KR_SERVICE_KEY` = 서비스 키 추가
5. **Deploy** → 이후 `main`에 push할 때마다 자동 배포

## 생활기상지수 API 메모
- 사용 API: 기상청 생활기상지수 조회서비스 **V5** (`getUVIdxV5` 자외선지수, `getAirDiffusionIdxV5` 대기정체지수). V4는 폐기됨.
- 지역코드(areaNo)는 10자리 행정구역코드. 2026-07-01 행정구역 개편으로 바뀐 코드 사용:
  순천시 `1215000000`(전남광주통합특별시), 인천 제물포구(옛 동구) `2812500000`.
- 응답은 CDN에 30분 캐시되어 API 일일 호출 한도를 아낍니다.
