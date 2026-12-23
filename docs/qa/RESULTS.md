# Test results, 23 December 2026

Production build, Google Chrome (headless), local server. Real footage in all three scenes.

| Check | Result |
| --- | --- |
| Unit tests, types, lint | 42 passed, clean |
| Both addresses. Interaction: markers, card, close-up, keyboard, navigation, language, form, WhatsApp text, touch panning | 22 of 22 passed |
| Layout: 360, 390, 820, 844 (landscape), 1280, 1440, 3440 px wide | No horizontal overflow, no console errors |
| Reduced motion | Still version with working markers |
| Scrolling the whole journey, 1440 px and 390 px | 60 fps average, worst frame 16.8 ms desktop, 83 ms phone size (one frame) |
| New pictures per second while scrolling slowly / normally | 60 / 60 (before frame blending: 22 / 28) |
| Film mode: starts with one gesture, pause, continue, skip, menu link, stops at the camp, desktop and phone size | Passed, about 23 s long |
| Layout shift | 0 |
| Loaded, video address `/` | One 60 fps video: 22.1 MB on desktop, 10.0 MB on phones, plus about 1 MB of stills; plays while it loads |
| Loaded, scroll address `/scroll` | 15.3 MB desktop, 3.9 MB phone after opening; about 40 MB and 10 MB for the whole journey |
| Film played three times, 1440 px | All 1388 pictures shown each time, no refresh later than 25 ms |

Speed was measured on a fast computer with a local server, not on a real phone or mobile network.

Not tested: Safari, a real iPhone, a real Android phone, Firefox, long-session memory. See CHECKLIST.md.
