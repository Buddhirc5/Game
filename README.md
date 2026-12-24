# Christmas on Your Table

A browser AR greeting. Point a phone at a table and a Christmas tree grows out of a gift box. Decorate it, change the lights, open gifts, call Santa, take a photo. Without AR, the same scene plays in a 3D room.

Created by Branch TSM Department, Pan Asia Bank.

## Run it

```sh
npm install
npm run dev      # prints a QR code; open it on a phone on the same Wi-Fi and accept the certificate warning
npm run build    # output in dist/
npm test         # build first; browser tests at iPhone and Pixel sizes, with the production headers
```

The camera needs HTTPS. The dev server uses a self-signed certificate; Vercel provides a real one.

## Address options

| Option | What it does |
| --- | --- |
| `?mode=room` | Skips AR |
| `?debug=1` | Frame rate, draw calls, triangles, state, last error |
| `?skip=reveal` | Jumps to the finished tree |
| `?theme=newyear` | New Year theme: 2027 topper, fireworks, countdown in Colombo time |
| `?q=high`, `mid`, `low` | Locks the quality level |

## Things you can drop in

- **Logo:** `public/brand/logo.svg` or `logo.png`. Without one, the bank name shows as plain text.
- **Snow globe clips:** `public/video/clip-1.mp4` to `clip-4.mp4`, short H.264 files you own. Without them, a small animated story plays.
- **Text and greetings:** `src/i18n/index.ts`. Sinhala and Tamil are marked `NEEDS NATIVE REVIEW`.
- **Settings:** `src/app/config.ts` turns features on and off.

Rebuild after any change.

## How it is put together

- `src/stage/` holds the two places the scene can live: `ArStage` (8th Wall) and `RoomStage` (3D room). If AR fails for any reason, or no picture arrives within 10 seconds of camera access, the scene moves to the room.
- `src/scene/ChristmasScene.ts` is the whole scene, the same in both.
- `src/ui/` is the interface, `src/systems/` holds sound, touch, quality and capture.

## Privacy and security

- Camera pictures stay on the phone. Nothing is uploaded, and there are no accounts, cookies, analytics or outside requests.
- Two things are kept in the browser's local storage: the ornaments and the sound setting (plus language, song volume and best score).
- Headers are in `vercel.json`. The Content-Security-Policy has these exceptions for the AR engine:
  - `script-src 'wasm-unsafe-eval'`: the tracker is WebAssembly.
  - `connect-src data:`: the engine loads its WebAssembly from inside its own file.
  - `style-src 'unsafe-inline'`: the engine and the interface set inline styles.
  - `worker-src blob:`, `img-src` and `media-src` `blob:`: engine workers, and photos and clips made on the phone.
- 8th Wall files are copied unmodified from `@8thwall/engine-binary` to `/external/xr/` at build time and served as they are.

## Phone checklist

Automated tests use a fake camera. **AR tracking has not been confirmed on a real phone until someone does this:**

1. iPhone Safari and Android Chrome: open the site, tap the button. Check that the animated steps match what the phone really asks, then allow.
2. Move over a table until the snowflake ring appears, then tap. The tree should stay put as you walk around it.
3. Drag to move, pinch to resize, twist to turn. Tap the pin button to place it again.
4. Hang an ornament by dragging, change the lights, open a gift, call Santa.
5. Tap the red button. Take a photo with each style, save it, share it. Record a video, tap things while it records, stop it, play it, save it, share it.
6. Refuse the camera once: the help steps should appear, with a way into the 3D room.
   Also listen: the song should be soft, also with the iPhone ring switch on silent.
7. Open the link inside WhatsApp and Facebook.
8. Lock the phone and return: picture and sound should resume.
9. Play for five minutes and check the phone is not getting hot.
