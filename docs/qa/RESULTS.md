# Test results, 23 December 2026 (visual refinement V4)

Production build, Google Chrome (headless), local server. Phone checks use Chrome's phone emulation (390 x 844, touch).

| Check | Result |
| --- | --- |
| Unit tests, types, lint | 48 passed, clean |
| Film `/`: starts, pause, continue, skip, menu link, stops at the camp, desktop and phone size | Passed |
| Interaction on `/scroll`: markers, card, close-up, keyboard, focus return, navigation, language, form, WhatsApp text, touch panning | Passed |
| Photos: arrows, marks, no auto-advance, large view, swipe, keys, tours and guests viewers, WhatsApp message with category | 40 of 40 passed |
| Film played once, 1440 px, double pixel density | 60 fps, 1748 refreshes, none dropped |
| Scrolling the whole journey, 1440 px and 390 px | 60 fps, worst frame 16.8 ms |
| Layout shift | 0 |
| Memory, journey passed five times on `/scroll` | 4.8 to 5.0 MB of script memory, same number of elements and listeners |
| Reduced motion | Still version, no video, about 1 MB, five working markers |
| Film files | 27 MB (HEVC, large sharp screens), 24 MB (desktop), 12 MB (phone); plays while it loads |
| `/scroll` after opening | 15.2 MB desktop, 3.9 MB phone |
| Firefox | First screen only, one screenshot |

Speed was measured on a fast computer with a local server, not on a real phone or mobile network.

Not tested: Safari, a real iPhone, a real Android phone, the full journey in Firefox. See CHECKLIST.md.
