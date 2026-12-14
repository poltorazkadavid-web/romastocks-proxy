// HTTPS-прокси для мини-приложения RomaStocks на Render.
// Render даёт бесплатный https://<имя>.onrender.com, а этот сервер пересылает
// запросы на встроенный веб-сервер плагина: http://IP:ПОРТ майнкрафт-сервера.
// Переменная окружения TARGET, например: http://123.45.67.89:8080
const http = require('http');

const TARGET = (process.env.TARGET || '').replace(/\/$/, '');
const PORT = process.env.PORT || 10000;
const ALLOWED = /^\/(api\/[a-z]+)?$|^\/index\.html$/;

if (!TARGET) console.warn('TARGET не задан: укажите http://IP:порт сервера в переменных окружения Render');

http.createServer((req, res) => {
  const path = (req.url || '/').split('?')[0];
  // /health отвечает сам прокси: плагин пингует его, чтобы бесплатный Render не засыпал
  if (path === '/health') { res.writeHead(200, {'Content-Type': 'text/plain'}); return res.end('ok'); }
  if (!TARGET) { res.writeHead(503, {'Content-Type': 'text/plain; charset=utf-8'}); return res.end('Прокси не настроен (TARGET)'); }
  if (!ALLOWED.test(path)) { res.writeHead(404); return res.end(); }

  const url = new URL(TARGET + req.url);
  const headers = {...req.headers, host: url.host};
  delete headers['x-forwarded-host'];
  const up = http.request(url, {method: req.method, headers, timeout: 20000}, r => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  up.on('timeout', () => up.destroy(new Error('timeout')));
  up.on('error', () => {
    if (res.headersSent) return res.end();
    const json = path.startsWith('/api/');
    res.writeHead(502, {'Content-Type': json ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8'});
    res.end(json ? JSON.stringify({ok: false, error: 'Сервер Minecraft недоступен, попробуйте позже'})
      : '<meta charset="utf-8"><body style="background:#06060b;color:#ccc;font-family:sans-serif;text-align:center;padding-top:30vh">Сервер Minecraft сейчас недоступен 😴<br>Попробуйте позже</body>');
  });
  // тело запроса не больше 32 КБ
  let size = 0;
  req.on('data', c => { size += c.length; if (size > 32768) { up.destroy(); req.destroy(); } });
  req.pipe(up);
}).listen(PORT, () => console.log('RomaStocks proxy :' + PORT + ' -> ' + (TARGET || '(нет TARGET)')));
