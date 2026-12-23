# Rehearsal: night shift

The README film. 1440 x 810, 22 seconds, loops through a fade to night.

## Story

1. The bay at dusk. "The shop is closed. Support is open."
2. Noa asks which size to pick. Three cells light up as the AI works, the reply
   lands, and the bike's headlight comes on with it.
3. Amir's battery is swollen. The safety rule lights orange, the safety steps go
   out at once, and the email is handed to a person.
4. One cell per email: 43 blue, 4 orange.
5. The photo shrinks into the dashboard's banner and the page builds around it.

## What is real

- The photo, the headline and Noa's exchange are the login page's.
- Amir's email and its next step are shortened from the sample data
  (`src/lib/demo.ts`). His name and the time are made up for the film.
- The ending is the real `App` on sample data. It is mounted behind the stage,
  because the kit resets every tag inside it. The banner is measured as the
  photo leaves, so the landing follows the app's layout.
- 43 and 47 are written in `index.tsx`. If the sample data changes, change them too.

## Checks

- The dashboard's own headline said "43 of 47" in the final render.
- The frames before and after the photo hands over to the real banner match,
  apart from the button that appears and the charts still growing.
- `film.mjs --gate` ends on one line, `loose list`, judged a false alarm: it reads
  the headline and its strip of cells as list rows.
- Expected warning: `loop seam`. The scene resets behind the night cover.
- The reduced-motion still shows the finished dashboard.

## Not checked

- A phone-width design. The scene is made for recording.
- A fresh-eye review by someone else.

## Recording

The film was rendered frame by frame at 1920 x 1080, 60 fps, by stepping the
kit's virtual clock (`installVirtualClock` in `kit/clock.ts`) and saving one
screenshot per step, then encoded with ffmpeg. `docs/media/night-shift.mp4` ends
on the dashboard. The looping `night-shift.webp` keeps the fade.

Encode the WebP with every frame whole (Pillow, `kmin=0, kmax=1`). ffmpeg's
`libwebp_anim` skips small changes between frames, which leaves blocky patches
in the sky.
