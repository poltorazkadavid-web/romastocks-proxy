# romastocks-proxy

HTTPS-прокси для Telegram мини-приложения RomaStocks (биржа кланов Roma SMP).
Render даёт бесплатный `https://*.onrender.com`, прокси пересылает запросы на встроенный веб-сервер плагина.

Переменная окружения `TARGET` — `http://IP:порт` сервера Minecraft (порт из `web.port` в конфиге плагина).
