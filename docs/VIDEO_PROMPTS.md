# Промпты для трёх видео

Инструмент: Google Flow (Veo) или любой генератор «картинка → видео». Формат 16:9, 1080p, 8 секунд, без звука.
Стартовые кадры лежат в `media/stills/`. Загружайте их как первый (и, где указано, последний) кадр: тогда лошадь и озеро останутся теми же, что на сайте.

## 1. `muras-horse.mp4`

Первый кадр: `hero.jpg`. Последний кадр: `face.jpg`.

> One continuous cinematic shot, no cuts. A white-grey horse stands facing the camera in a high mountain pasture at golden hour, breathing, mane moving in the wind. It then pushes off and gallops straight toward the camera with natural, anatomically correct leg motion, muscles working, grass and dust thrown up by the hooves. The camera tracks backwards at the same speed, low to the ground, then lets the horse catch up until its head and eye fill the frame. Slow motion, 85mm lens, shallow depth of field, warm low sun, realistic. No rider, no saddle, no bridle, no text.

## 2. `eye-to-arrow.mp4`

Первый кадр: `face.jpg`. Последний кадр: `arrow-flight.jpg`.

> One continuous cinematic shot, no cuts. The camera pushes smoothly from the white horse's face into its dark brown eye. Mountains are reflected on the wet surface of the eye. The camera passes into the horizontal pupil; inside the darkness a wooden arrow with feather fletching appears and flies from left to right, lit by warm sun. The darkness opens into a green mountain valley rushing past behind the arrow in motion blur. Realistic, macro detail, golden hour, no people, no text.

## 3. `song-kol.mp4`

Сайт берёт из этого клипа только приземление стрелы (первые 2,9 секунды). Карту и юрточный лагерь рисует `npm run media:compose`.

Первый кадр: `arrow-flight.jpg` (им кончается второй ролик, поэтому склейки нет). Последний кадр: `song-kol.jpg`.

> One continuous cinematic shot, no cuts. The wooden arrow with feather fletching flies fast from left to right over a green mountain valley, the camera flying beside it. The arrow dips and strikes into the grass and trembles. Without stopping, the camera rises like a drone from the arrow over the meadow and reveals a wide alpine lake with snow-dusted mountains at sunset, then five white felt yurts, two clay houses and grazing horses on the shore. The movement slows down gently and the camera is completely still for the last second. Realistic, warm evening light, thin smoke from the yurt stoves, no people, no text.

## После генерации

1. Положите файлы с этими именами в `media/raw/`.
2. Запустите `npm run media:prepare`.
3. Проверьте метки юрт: если последний кадр `song-kol` отличается от `song-kol.jpg`, обновите `hotspot` в `src/data/accommodations.ts`.
