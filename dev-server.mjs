/**
 * 로컬 확인용 서버: 정적 파일 + /api/living-weather
 * 실행: npm run dev  (또는 node dev-server.mjs) → http://localhost:8765
 * 서비스 키는 같은 폴더의 .env.local 에서 읽습니다. (.env.local 은 GitHub에 올라가지 않음)
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
try {
  process.loadEnvFile(join(root, '.env.local'));
} catch {
  console.warn('.env.local 이 없어 날씨 API는 "키 없음" 오류를 돌려줍니다.');
}
const { GET } = await import('./api/living-weather.js');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};
const port = Number(process.env.PORT) || 8765;

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === '/api/living-weather') {
      const r = await GET(new Request(url));
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(root, p));
    const rel = file.slice(root.length);
    // 폴더 밖, 숨김 파일(.env.local 등), 서버 코드는 내보내지 않음
    if (!file.startsWith(root) || rel.split(sep).some((s) => s.startsWith('.')) || rel.startsWith('api' + sep)) {
      throw new Error('blocked');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    const nf = await readFile(join(root, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(nf);
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
