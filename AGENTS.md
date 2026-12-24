# Notes for whoever works on this next

A playable wedding RSVP, as a public demo. Read `README.md` first.

- **Static only.** `next build` exports to `out/`. No server code, no database, no analytics: the title screen promises that answers stay on the device.
- **Nothing personal.** This began as a private wedding site. No real names, photos, dates or addresses of the couple, here or in the history.
- **Light and smoothness come before quantity.** More objects made the game worse. Better graphics means better light and fewer things to draw.
- **Tone.** Cute pictures, dry jokes for grown-ups, nothing vulgar. Curly apostrophes, no long dashes. Signs are read in a second: keep them under 18 characters a line.
- **Touch controls** (`flight.ts`): no finger owns the plane. Phones sometimes never report that a finger has left the screen, and an owner would then lock out every other touch.
- Keep `prefers-reduced-motion` working (`calm`).
- Check changes at 320x568, 390x844, 844x390 and 1280x800, in Chrome and Safari.

## Title picture

`app/village/poster.webp` (phones) and `poster-wide.webp` are photographs of the title screen, shown while the 3D loads and
faded into it. After a change to the scenery or the rabbit, take them again: open `/` at 460x844 and at 1760x800, hide the
`section` and the `picture`, and save each as WebP under 45 KB. `app/opengraph-image.jpg` is the same screen at 1200x630, with
the title and without the buttons.

## Publishing

The Vercel project is `wedding-rsvp-game`. It is published by hand, only when the owner asks: `vercel deploy --prod`.
Pushing to GitHub publishes nothing.
