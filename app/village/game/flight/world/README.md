# The world under the plane: guide for region artists

Read the code: `app/village/game/flight/course.ts` (the way, floor heights, stage lengths),
`flight/world/types.ts` (the format of a region), `flight/world/world.ts` (how tiles are made), `flight/world/noise.ts`.
A region is ONE file, `flight/world/regions/<id>.ts` (you may add helper files next to it, prefixed with the id).
Shared helpers you think others need: put them in your own file.

## The journey
The guest leaves the wedding party at sunrise in a tiny patched-up red plane and flies round France, one-thumb arcade
controls, camera 7 units behind and a little above, portrait phone, field of view about 63 degrees. One closed loop of
2816 units: bay (sunrise), vineyards (morning), provence (noon), alps (afternoon), clouds (sunset above a sea of clouds),
paris (night), back to the bay. About 30 s per region at 11 to 20 units/s; the plane is about 1.5 units wide.
It must feel like a journey through a picture book: each region has a silhouette and a colour chord you recognise in
half a second, a build-up (d = 0 to 30%), one or two big WOW sights in the middle, and a way out that prepares the
next region. Never two identical screens in a row. Small, funny, grown-up wedding jokes hidden on the ground.

## How to build
- `land({d,u,x,z,floor,length})` gives heights; `paint` gives colours `a`/`b` and patterns (tufts, rows, specks);
  `props` are repeated things (instanced: thousands are cheap); `sights` exist once (any Object3D, may move);
  `furnish(tile)` places them, tile by tile (32 units long, 224 wide). `d` can be slightly below 0 or above `length` near borders.
- Ground points are 2 units apart along the way and 1.5 (middle) to 9 (far edge) across, so shapes in `land` need to be broad.
- u is positive to the right. |u| < 5.5 is levelled to `floor` by the engine and blends until |u| = 15. The ground
  ends at |u| = 112; put tall things and hills at 15 to 90. The skyline (degrees above the horizon, by direction) is what lies beyond.
- KEEP CLEAR for the plane and the camera: nothing solid within |u| < 6.5 from the ground up to 9 above `floor`
  (over the party island nothing at all). Things that go ACROSS the way (bridge, viaduct arch, cables, bunting, a rock arch)
  are great drama: opening at least 13 wide and 9 high. Avoid tall opaque things on the inside of |u| < 12 that would hide what comes.
- The planet curves away (bend) and haze takes the exact sky colour, so things rise from the horizon. Nothing pops.
- Colours: soft, saturated, warm, same family as the village (kit.ts `Build`, gradients with `to`, rounded shapes). No pure
  grey or black. The game pieces (gold rings, champagne, red balloons, white gulls, dark drones) must stay readable
  against your ground and sky: keep the middle of the picture calmer and lighter or darker than they are.
- Light: `sky.light` best comes from behind the camera (bearing 140 to 220) so that nothing ahead is a black shape.
  Shadows are real within about 36 units.
- Props use `Build(...).merge()`; keep small ones at 60 to 250 triangles, big ones up to about 900; sights up to 6000.
  `leafy` sways in the wind, `glow` is not lit (lamps, windows).

## Budget per region (shadow pass included)
At most 70 draws and 300k triangles in any 5 s, no long task at 6x CPU, unpacked chunk under 60 KB.
Now: about 30 draws, 125k. Keep `most` honest: count what can be in view (8 tiles).

## Look
Region starts: bay -64, vineyards 256, provence 640, alps 1088, clouds 1600, paris 2144.
Look at least every 60 units of your regions, at the borders, in portrait first, then 844x390 and 1280x800, and at real
speed (several frames per place).
