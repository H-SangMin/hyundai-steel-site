/**
 * 생활기상지수 프록시 (서버 함수)
 * - 브라우저 → /api/living-weather?areaNo=4427000000&areaNo=...
 * - 서버가 환경 변수 DATA_GO_KR_SERVICE_KEY 로 기상청 API를 호출하고 결과만 돌려줍니다.
 *   → 서비스 키가 브라우저(페이지 소스)에 노출되지 않습니다.
 * - 공공데이터포털 키가 "인코딩/디코딩" 두 종류로 나오는 경우 디코딩(Decoding) 키를 넣으세요.
 */
const BASE = 'https://apis.data.go.kr/1360000/LivingWthrIdxServiceV5';
const OPS = { uv: 'getUVIdxV5', air: 'getAirDiffusionIdxV5' };
const MAX_AREAS = 10;
const HOUR = 3600 * 1000;
const KST = 9 * HOUR;

const pad = (n) => String(n).padStart(2, '0');

/** 현재 시각을 한국 시간 YYYYMMDDHH 로 */
function kstStamp(ms) {
  const d = new Date(ms + KST);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}`;
}

/** 'YYYYMMDDHH'(한국 시간) → epoch ms */
function parseKst(s) {
  return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10)) - KST;
}

const kstDay = (ms) => new Date(ms + KST).toISOString().slice(0, 10);

async function callApi(op, areaNo, time, key) {
  const qs = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: '10', dataType: 'JSON', areaNo, time });
  const res = await fetch(`${BASE}/${op}?${qs}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${op} HTTP ${res.status}`);
  const data = await res.json();
  const header = data?.response?.header;
  if (header?.resultCode === '00') return data.response.body?.items?.item?.[0] ?? null;
  if (header?.resultCode === '99' || header?.resultCode === '03') return null; // 해당 지역 자료 없음
  const msg = header?.resultMsg || data?.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnAuthMsg || 'unknown';
  throw new Error(`${op} 오류: ${msg}`);
}

/** 발표 자료(h0, h3, ... 3시간 간격)에서 지금 값과 오늘 남은 시간의 최고값을 고름 */
function pick(item, now) {
  if (!item || !item.date) return null;
  const issued = parseKst(item.date);
  const hours = Object.keys(item)
    .filter((k) => /^h\d+$/.test(k) && item[k] !== '' && item[k] != null)
    .map((k) => +k.slice(1))
    .sort((a, b) => a - b);
  if (!hours.length) return null;
  const elapsed = (now - issued) / HOUR;
  const cur = hours.filter((h) => h <= elapsed).pop() ?? hours[0];
  const today = kstDay(now);
  const rest = hours
    .filter((h) => h >= cur && kstDay(issued + h * HOUR) === today)
    .map((h) => +item['h' + h]);
  const value = +item['h' + cur];
  return { value, max: rest.length ? Math.max(...rest) : value, issued: item.date };
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
  });

export async function GET(request) {
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!key) return json({ ok: false, error: '서버에 DATA_GO_KR_SERVICE_KEY 환경 변수가 없습니다.' }, 500);

  const areas = [...new Set(new URL(request.url).searchParams.getAll('areaNo'))];
  if (!areas.length || areas.length > MAX_AREAS || !areas.every((a) => /^\d{10}$/.test(a))) {
    return json({ ok: false, error: `areaNo는 10자리 숫자로 1~${MAX_AREAS}개까지 보낼 수 있습니다.` }, 400);
  }

  const now = Date.now();
  const time = kstStamp(now);
  try {
    const results = await Promise.all(
      areas.map(async (areaNo) => {
        const [uv, air] = await Promise.all([
          callApi(OPS.uv, areaNo, time, key),
          callApi(OPS.air, areaNo, time, key)
        ]);
        return [areaNo, { uv: pick(uv, now), air: pick(air, now) }];
      })
    );
    const issuedAt =
      results.flatMap(([, r]) => [r.uv?.issued, r.air?.issued]).filter(Boolean).sort().pop() ?? null;
    return json({ ok: true, issuedAt, areas: Object.fromEntries(results) }, 200, {
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600'
    });
  } catch (err) {
    console.error('[living-weather]', err.message);
    return json({ ok: false, error: '기상청 API 호출에 실패했습니다.' }, 502);
  }
}
