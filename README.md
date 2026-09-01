# PAL'MA — сайт-презентация виллы

Одностраничный сайт премиальной виллы + админка для самостоятельного
редактирования контента. Flask + SQLite + Jinja2, без сборщиков и фреймворков
на фронте.

ТЗ заказчика — `docs/TZ.md`. Карта материалов — `docs/ASSETS.md`. Задачи — `TASKS.md`.

---

## Запуск локально

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env        # заполнить SECRET_KEY и ADMIN_PASSWORD
python tools/convert_photos.py   # HEIC/JPEG исходники → WebP + AVIF
python app.py                    # → http://localhost:8020
```

Админка: `http://localhost:8020/admin/login`, пароль из `ADMIN_PASSWORD`.

---

## Что где

```
app.py                    весь backend: роуты, БД, админка
tools/
  convert_photos.py       конвертация исходников в WebP/AVIF под разные ширины
  extract_logo.py         вырезает логотип из растра с залитым фоном
  build_logo_svg.py       собирает SVG пальмового листа
  shots.py                скриншоты секций (проверка вёрстки)
  check_ui.py             проверка интерактива: лайтбокс, вкладки, форма
static/
  img/                    сгенерированные ассеты (не редактировать вручную)
  uploads/                загруженное через админку
templates/
  index.html              вся страница, 17 секций
  admin/                  админка
deploy/                   systemd, nginx, бэкап
assets/                   исходники и контактные листы, на сайт не идут
```

## Как устроены изображения

`tools/convert_photos.py` раскладывает каждый исходник в WebP и AVIF по
нескольким ширинам. Горизонтальные кадры — 640…2560, вертикальные — 480…1440
(вертикальный кадр никогда не занимает всю ширину экрана, большие версии
для него мёртвый вес).

При старте `build_image_index()` сканирует `static/img/` и запоминает, какие
ширины и пропорции реально существуют. Из этого собираются `srcset` и
атрибуты `width`/`height` — поэтому страница не скачет при загрузке (CLS = 0).

Загруженное через админку кладётся в `static/uploads/` и отдаётся как есть.

## Пустые блоки

Секция скрывается или показывает заглушку, если данных нет:

| Блок | Условие |
|---|---|
| Характеристики | скрыт, пока заполнено меньше 4 полей |
| Видео | заглушка, пока не задан `video_url` |
| Планировка | заглушка, пока не загружен ни один план |
| Локация | заглушка, пока не заданы координаты |
| WhatsApp / Telegram | кнопки скрыты, пока не заданы ссылки |

Всё заполняется в админке без правки кода.

---

## Проверка перед сдачей

```bash
python tools/shots.py                          # десктоп 1440×900
python tools/shots.py --width 390 --height 844 --tag m390   # мобильный
python tools/check_ui.py                       # интерактив и доступность
```

`shots.py` дополнительно проверяет, что нигде нет горизонтального скролла.

---

## Деплой

Готовые конфиги в `deploy/`. Порядок:

1. Код в `/var/www/palma`, окружение `python3 -m venv venv && pip install -r requirements.txt`.
2. `.env` с уникальным `SECRET_KEY` (не тем, что в dev) и своим `ADMIN_PASSWORD`.
3. `python tools/convert_photos.py` — один раз, чтобы собрать `static/img/`.
4. `deploy/palma.service` → `/etc/systemd/system/`, затем
   `systemctl enable --now palma`. Не забыть `mkdir -p /var/log/palma`.
5. `deploy/palma.nginx.conf` → `/etc/nginx/sites-available/palma`, заменить
   `ЗАМЕНИТЬ-НА-ДОМЕН`, слинковать в `sites-enabled`, `nginx -t && systemctl reload nginx`.
6. `certbot --nginx -d домен -d www.домен` — сертификат и редирект на HTTPS.
7. `deploy/backup.sh` в cron: `0 4 * * * /var/www/palma/deploy/backup.sh`.

`database.db` и `static/uploads/` при обновлении кода не трогать — в них весь
контент, внесённый через админку.
