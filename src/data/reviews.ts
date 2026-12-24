import type { Review } from "@/types";

/**
 * GUESTS' REVIEWS
 *
 * Add:    copy the template below into the list and fill it in with the guest's own words, in both languages.
 * Edit:   change the text here.
 * Hide:   published: false.
 * Remove: delete the entry.
 *
 * Only genuine reviews, only with the guest's permission. A photo is optional: put the file
 * in public/media/images and write its address in `photo`.
 *
 * TEMPLATE, not a review:
 *   {
 *     id: "review-1",
 *     name: "GUEST NAME",
 *     country: { en: "COUNTRY", ru: "СТРАНА" },
 *     text: { en: "TEXT IN ENGLISH", ru: "ТЕКСТ ПО-РУССКИ" },
 *     photo: "/media/images/FILE.webp",
 *     published: false,
 *   },
 */
export const reviews: Review[] = [];
