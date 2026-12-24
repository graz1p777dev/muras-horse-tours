# MURAS Horse Tours — Manual QA Checklist

> **Status:** Not yet executed. Complete each section on real devices and browsers before launch and before replacing demo content with live owner data.

## 1. Desktop (Chrome, Safari, Firefox)

- [ ] Verify layout at `1280x800`, `1440x900`, `1920x1080` and `2560x1440` with zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
- [ ] Scroll slowly and rapidly through the full cinematic journey (`#hero` through `#camp`):
  - [ ] No blank/black edges around the canvas at any aspect ratio.
  - [ ] Sequence transitions from hero to gallop, gallop to eye, eye to paint, and map to Song-Kol play continuously without jumping backwards.
  - [ ] At `#camp`, the final frame holds steady and every accommodation hotspot stays aligned with its yurt on window resize.
- [ ] Click each of the twenty yurts to open the detail dialog; verify photos, sleeping places, rooms, meals, amenities, the note that they are samples, and the WhatsApp booking link.
- [ ] Test every header navigation link (`#tours`, `#camp`, `#reviews`, `#about`, `#contact`) and confirm smooth scroll lands on the intended section without hiding headings behind the header.
- [ ] Toggle language between **EN** and **RU**:
  - [ ] All visible copy switches immediately with no untranslated remnants or layout clipping.
  - [ ] `<html lang>` updates to `"en"` or `"ru"`.
  - [ ] Reload the page and confirm the selected language persists without a React hydration warning in the console.
- [ ] Check browser console and network tab: zero runtime errors, zero hydration mismatches, no third-party tracking requests or unexpected cookies.

## 2. iPhone Safari (iOS)

- [ ] Test on a real iPhone (e.g., `390x844` / `430x932`) in Safari with both expanded and collapsed address bar.
- [ ] Confirm zero horizontal overflow across all sections from `360px` width upward.
- [ ] Scroll through the cinematic journey:
  - [ ] Frame playback stays responsive and uses the mobile frame set where configured.
  - [ ] No jump or stuck scroll when the Safari toolbar collapses or expands.
- [ ] At `#camp`, test horizontal touch drag/panning and tapping accommodation hotspots or the accommodation strip.
- [ ] Open the enquiry form in `#contact`:
  - [ ] Tapping `Name`, `Date`, `Guests`, `Service` and `Message` does **not** trigger Safari auto-zoom (inputs render at 16px+ font size).
  - [ ] Native date picker renders cleanly in dark mode (`color-scheme: dark`) and disables dates before today.
  - [ ] All interactive controls (buttons, links, inputs, hotspots, close buttons) have at least a `44x44px` hit target.
- [ ] Submit a valid enquiry and tap a `WhatsAppLink`: verify iOS opens WhatsApp (or `wa.me` in a new tab) with the full pre-filled message intact.

## 3. Android (Chrome)

- [ ] Test on an Android phone (including a narrow `360px` viewport) in Chrome.
- [ ] Verify smooth scrolling through `#hero` to `#camp` and into the document sections (`#tours` to `#contact`) with no horizontal scroll or sticky jitter.
- [ ] Open the mobile menu and an accommodation dialog: verify the Android system back gesture/button or close button dismisses cleanly without trapping scroll.
- [ ] Verify the `Guests` field opens the numeric keypad (`inputMode="numeric"`), `Date` opens the dark-themed date picker with `min` set to today, and `<select>` options are legible against the dark background.
- [ ] Confirm submitting the form and tapping direct WhatsApp links hand off cleanly to the WhatsApp app or web fallback with Cyrillic and multi-line text preserved.

## 4. Keyboard & Screen Reader Accessibility

- [ ] Press `Tab` from the top of the page: the skip link ("Skip to tours" / "Перейти к турам") becomes visible and moves focus to `#tours` when activated.
- [ ] Tab through the entire page in logical reading order; confirm every interactive element shows a clear, high-contrast gold `:focus-visible` outline.
- [ ] Open and close the mobile menu and accommodation dialog with keyboard only (`Enter`/`Space` to open, `Escape` to close); verify focus is managed sensibly and returns to the trigger on close.
- [ ] Test the enquiry form with keyboard only:
  - [ ] Submit empty/invalid values -> error messages appear beneath invalid fields, `aria-invalid="true"` and `aria-describedby` are set, and focus moves automatically to the first invalid field (`Name` -> `Date` -> `Guests`).
  - [ ] Correct an invalid field -> error clears as input is edited.
  - [ ] Switch language to **RU** and re-test validation -> error messages appear in Russian.
- [ ] Check colour contrast (WCAG AA) for body text, muted labels, error text (`--sunset` on dark brown), and buttons (`--brown-950` on `--gold`).

## 5. Reduced Motion (`prefers-reduced-motion: reduce`)

- [ ] Enable "Reduce Motion" in OS accessibility settings (macOS, iOS, Android, Windows) or emulate `prefers-reduced-motion: reduce` in DevTools.
- [ ] Reload the page and verify:
  - [ ] CSS transitions and animations are suppressed.
  - [ ] The cinematic journey presents static/accessible visuals without jarring scroll hijacking or motion sickness triggers.
  - [ ] All tours, accommodations, location details and the contact/booking flow remain fully accessible and usable.

## 6. Booking Links, Enquiry Form & Analytics

- [ ] Inspect every `WhatsAppLink` (header, tours, camp dialog, contact quick topics):
  - [ ] Uses `target="_blank"` and `rel="noopener noreferrer"`.
  - [ ] Default message matches the selected service in the active language (**EN** or **RU**).
  - [ ] Custom messages (e.g., specific accommodation) override the default cleanly.
- [ ] Test `NEXT_PUBLIC_WHATSAPP_NUMBER` unset vs. set:
  - [ ] Unset: links start with `https://wa.me/?text=` and the pending-number demo notice is visible.
  - [ ] Set (digits only, international format): links start with `https://wa.me/<digits>?text=`.
- [ ] Test special characters in the enquiry form (`Name` and `Message`): Cyrillic text, line breaks, `&`, `+`, quotes -> confirm the decoded text inside WhatsApp matches exactly.
- [ ] Verify validation edge cases in the UI:
  - [ ] Whitespace-only name rejected; 81-character name rejected.
  - [ ] Yesterday's date rejected; today's date accepted.
  - [ ] Guests `0`, `31`, decimal or empty rejected; `1` and `30` accepted.
  - [ ] `Message` stops at 500 characters (`maxLength={500}`) and is optional.
- [ ] Inspect `window.dataLayer` in DevTools after clicking WhatsApp links, changing the service dropdown, opening accommodations, and submitting the form:
  - [ ] `whatsapp_click` pushes `{ event: "whatsapp_click", service, source }`.
  - [ ] `service_selected` pushes `{ event: "service_selected", service }`.
  - [ ] `enquiry_submitted` pushes `{ event: "enquiry_submitted", service, guests }`.
  - [ ] `accommodation_interest` pushes expected non-personal fields.
  - [ ] Confirm **no personal data** (`name`, `date`, or `message` text) ever appears in `window.dataLayer`.

## 7. Demo Disclosures & Pre-Launch Content Check

- [ ] No price is shown except $120 per day for the private tour; everything else says that the price is on request.
- [ ] Placeholder reviews with `demo: true` visibly display the localized demo content label.
- [ ] Temporary/placeholder media displays the localized temporary visuals notice until replaced with final footage.
- [ ] Location section clearly states the map shows Song-Kol lake while `site.guestHouse` is `null`.
