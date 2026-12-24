# Test results, 24 December 2026 (redesign)

Production build, Google Chrome (headless), local server; phones only as Chrome's emulation.

| Check | Result |
| --- | --- |
| Unit tests, types, lint | 63 passed, clean |
| `/scroll` and `/guesthouse` at 1440, 820, 390 and 360 px, both themes, EN and RU (six combinations) | No sideways overflow, no errors |
| Each of the 20 yurts opens its kind (family, shared, group), three screen sizes | 20 of 20 on each |
| Cards, close-up, keyboard, menu, language, form, WhatsApp text, touch | All passed |
| Tour galleries: arrows change the photo, no enlarging, same size; saddle card turns over | Passed, desktop and phone |
| Film: start, pause, continue, skip, menu link, stop at the camp | Passed |
| Film and the camp with the ribbon of flags, 1440 px | 60 fps, no dropped frames |
| Sound: loads only after a click, on and off, silent below the journey | Passed |
| Reduced motion | Still version with the new camp, no errors |
| Film files | 22 MB (HEVC), 20 MB (desktop), 9 MB (phone); plays while it loads |

Not tested: Safari, Firefox, a real iPhone or Android phone, a slow network.

## Earlier: 23 December 2026 (final refinement V5)

Production build, Google Chrome (headless), local server. Phone checks use Chrome's phone emulation (390 x 844 and 844 x 390, touch).

| Check | Result |
| --- | --- |
| Unit tests, types, lint | 49 passed, clean |
| Film: change between neighbouring frames, all 1156 | No jump at any join (horse, eye, paint, map, camp) |
| Film `/`: starts, pause, continue, skip, menu link, stops at the camp, desktop and phone size | 16 of 16 passed |
| Each of the 20 yurts opens its type; names apart; desktop, phone upright and sideways | 20 of 20 on each size |
| Interaction on `/scroll`: card, close-up, keyboard, focus return, navigation, language, form, WhatsApp text, touch panning | 22 of 22 passed |
| Photos: arrows, marks, large view, swipe, keys, tours and guests viewers, WhatsApp message with category | 40 of 40 passed |
| Film played once, 1440 px, double pixel density | 60 fps, none of 1156 frames dropped |
| Scrolling the whole journey, 1440 px and 390 px | 60 fps, worst frame 16.8 ms |
| Layout shift | 0 |
| Memory, journey passed five times on `/scroll` | 4.5 to 4.7 MB of script memory, same number of elements and listeners |
| Reduced motion | Still version, no video, 1.1 to 1.5 MB, yurts work |
| Film files | 13 MB (HEVC, large sharp screens), 12 MB (desktop), 6 MB (phone); plays while it loads |
| `/scroll` after opening | 12.5 MB desktop, 3.3 MB phone |

Sound (added later the same day):

| Check | Result |
| --- | --- |
| Unit tests with the new sound tests | 52 passed |
| Sound of the page recorded while the film played | Hoofbeats 0.02 to 0.03 s behind their picture; loudest moment -1.2 dB, no clipping |
| Button on and off, rest when off, silence below the journey, nothing downloaded before a click; desktop and phone size | Passed |
| Film with sound, 1440 px, double pixel density | 60 fps, none of 1156 frames dropped |

The sounds were checked by measurement; how they sound to the ear is for a person to judge.

Speed was measured on a fast computer with a local server, not on a real phone or mobile network.

On a phone held sideways the smallest click areas are 32 px wide, because all 20 yurts fit on the screen at once.

Not tested: Safari, a real iPhone, a real Android phone, Firefox. See CHECKLIST.md.
