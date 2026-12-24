# The Wedding RSVP Game

My brother asked me for a website to collect the RSVPs for his wedding. This is the version anyone can play.

**[Play it](https://wedding-rsvp-game.vercel.app)**, ideally on a phone, with the sound on.

![The bride crash-lands, a room for the night, the captain sails away, Provence, Paris by night, the boarding pass](docs/screens.jpg)

- Pick an animal and walk up the path. The bride crash-lands in her wedding dress, and the groom, a firefighter, puts out the plane.
- Go left to say yes: sign the register, choose a room, decide about brunch, then join the party.
- Go right to say no, and explain yourself to a duck.
- After a yes, take the bride's plane on a tour of France. There are six regions, it gets faster, and Grandma has a high score.

This is a demo. There is no server, no database and no tracking. Your name and scores stay in your browser.

## Run it

You need Node 22 or later.

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `out/`, which any web host can serve. `npm test` checks the scores, and has a robot pilot fly the course to make sure it can be done.

## How it is made

[Three.js](https://threejs.org), React and Next.js. There are no 3D models, textures or audio files: the characters, scenery, music and sound effects are all generated in code. The whole site is about 2 MB, and the plane game loads while you watch the crash.

| | |
|---|---|
| `app/village/village.tsx` | the screens, the dialogue and the RSVP steps |
| `app/village/game/` | the village: engine, characters, story, house, sound |
| `app/village/game/flight/rules.ts` | the plane game with no graphics, so it can be tested |
| `app/village/game/flight/world/` | the six regions you fly over |
| `lib/score.ts` | the leaderboard, kept on the device |

## Use it for your own wedding

- **Your names:** the `<h1>` and `NAMES` in `app/village/village.tsx`, and `app/layout.tsx` for the link preview.
- **Your jokes:** the dialogue is in `village.tsx`, `story.ts`, `guests.ts` and `flight.ts`. The road signs are in `flight/world/regions/`.
- **Your photo:** the picture on the wall of the house is painted in `app/village/game/portrait.ts`. A comment there shows how to use a photo instead.
- **Real answers:** `celebrate` and `sailAway` in `village.tsx` run when a guest says yes or no. Send the answer to your own form or database from there. The room and brunch choices pass through `answer`, just below.

## Licence

[MIT](LICENSE)
