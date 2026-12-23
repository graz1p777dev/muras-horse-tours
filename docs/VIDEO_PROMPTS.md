# Промпты для видео

Инструмент: Google Flow (Veo) или любой генератор «картинка → видео». Формат 16:9, 1080p, 8 секунд, без звука.
Стартовые кадры лежат в `media/stills/`. Загружайте их как первый (и, где указано, последний) кадр: тогда лошадь и озеро останутся теми же, что на сайте.

## 1. `muras-horse.mp4`

Первый кадр: `hero.jpg`. Последний кадр: `face.jpg`.

> One continuous cinematic shot, no cuts. A white-grey horse stands facing the camera in a high mountain pasture at golden hour, breathing, mane moving in the wind. It then pushes off and gallops straight toward the camera with natural, anatomically correct leg motion, muscles working, grass and dust thrown up by the hooves. The camera tracks backwards at the same speed, low to the ground, then lets the horse catch up until its head and eye fill the frame. Slow motion, 85mm lens, shallow depth of field, warm low sun, realistic. No rider, no saddle, no bridle, no text.

## 2. `eye-to-arrow.mp4`

Первый кадр: `face.jpg`. Имя файла осталось от прежней версии; сайт берёт только путь до глаза (первые 2,9 секунды).

> One continuous cinematic shot, no cuts. The camera pushes smoothly from the white horse's face into its dark brown eye. Mountains are reflected on the wet surface of the eye. The horse keeps moving with the rhythm of its gallop until the dark pupil fills the whole frame. Realistic, macro detail, golden hour, no people, no text.

Карту и юрточный лагерь рисует `npm run media:compose`, отдельное видео для них не нужно.

## После генерации

1. Положите файлы с этими именами в `media/raw/`.
2. Запустите `npm run media:smooth`.
3. Порядок остальных команд описан в [MEDIA.md](MEDIA.md).
