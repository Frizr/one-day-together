# Release checklist

## Local checks

- [x] Pulse CC0 source archive, native sprite layout and both font notices inspected.
- [x] Airport vertical slice exercised in Chromium using the real movement, reunion and exit inputs.
- [x] `npm run typecheck` / build compilation passed, `npm test` passed 25 tests, `npm run validate:assets` verified 33 assets, `npm run build` passed, and `npm run test:e2e` passed all four tests against the production subpath.
- [x] Keyboard and touch each completed all four chapters and the ending. The keyboard run checked checkpoint reloads, replay and optional keepsake; the touch run checked two pointers, cancellation, rotation, mute and Thai text. The collision/follow test passed three consecutive focused runs after changing test navigation to use rendered sprite position.
- [x] Reviewed desktop and 360×800 / 800×360 dialogue captures. Chromium loaded the local Thai font in the touch story test; Canvas fallback rendered without browser errors with WebGL disabled.
- [x] On the production subpath, the muted touch test transferred 376,737 bytes on initial load (368,037 encoded body bytes) and 419,216 bytes through the ending (408,116 encoded body bytes). Those measurements exclude music samples because that run verifies mute. The generic build contains about 1.50 MB of local music and sound; the unmuted keyboard run verified both music requests.
- [x] Verified with fictitious personal content: generic build excluded the message, voice and sprite override; private build emitted them, displayed text literally, and kept the transcript accessible when the recording failed.

Build baseline: fresh local workspace, no Git history, CI run, PR, merge or deployment. Node 24.16.0, npm 11.13.0, Chromium 159.0.8154.6 on Windows. Generic output was 2,873,569 raw bytes in 44 files; independently gzipping every file gives an estimate of 1,903,894 bytes, which is distinct from the actual browser transfer. Vite reports that the Phaser bundle exceeds the default per-chunk warning threshold (1.25 MB minified, 339 KB gzipped).

The generic production preview at `/` reached the title with 368,091 encoded response bytes and 376,791 transfer bytes including headers, with no HTTP or browser errors.

## Interaction and portrait update

- Café comparison: matched 1280×720 captures, sampled at approach and 100, 250, 450 and 650 ms after Interact, plus the first dialogue. The dialogue opened in 883 ms before and 1,103 ms after. The new timing includes pose settling and table service. Captures and the portrait sheet are under `.reanimate/interaction-motion/` (local only).
- Current generic build: 49 files, 2,883,210 raw bytes, or an estimated 1,907,839 bytes if every file is gzipped separately. The earlier network numbers above are from the previous build.
- Build/typecheck passed, 27 unit tests passed, and 38 assets validated. All 5 end-to-end tests passed in Chromium on the production subpath, including seated positions, photo booth, both input modes, reduced motion, and replay. A separate 800×360 Canvas 2D check confirmed that the dialogue docks beside the game and leaves the chairs visible.

## Custom photobooth update

- Build/typecheck, 28 unit tests, 39 asset checks, and all 6 Chromium end-to-end tests passed on the production subpath. The photo checks cover the live preview, normal capture, PNG download, a canceled retake, opening the same result from the apartment after reload, a touch retake after rotation, reduced motion, and legacy photo saves.
- The exported artwork is 356×695. The save stores the choices rather than a camera image or PNG blob.

## First anniversary intro build (superseded)

- First launch plays the terminal, text heart, and letter for one minute; **Surprise!** opens the airport through the warm splash. **Skip to menu** works throughout. Existing saves still open the title menu; replaying the intro can resume a checkpoint.
- Runtime checked in desktop Brave and Chromium at 1280×720, plus Chromium touch emulation at 360×800 and 800×360. The reduced-motion letter opens fully formed, with the splash omitted. Local captures are in `.reanimate/anniversary/`.
- Typecheck, 28 unit tests, and 39 asset checks passed. All 9 Chromium end-to-end tests passed on the production subpath in a dedicated run. An earlier run concurrent with motion capture missed a café cue and a rooftop cue; both full journeys passed on the rerun.
- `npm ci` and `npm run build` passed in a fresh temporary folder containing the Vercel upload allowlist. The generic `dist` had no local profile, private media, or QA captures. This was a local build, not a Vercel deployment.

## Fullscreen ASCII prologue

- The first visit in a tab opens on the prologue, including with a pre-existing save. **Surprise!** starts at the airport or asks for confirmation if replacing a save. The menu's **Continue** resumes the checkpoint. Reloading the same tab after the reveal returns to the menu. Reduce Motion shows the complete letter immediately.
- The eye, night flight, rose, and heart are drawn with code glyphs. The rose glyphs travel to matching points on the heart over 7.4 seconds. The letter remains until **Surprise!** is activated. No timer, progress bar, music controls, or track title appear on the intro.
- The original “A Kind Of Hope” recording is credited in Settings. Browser autoplay policy applies; a click or tap on the prologue retries playback. **Surprise!** fades the track before the game score starts. For the animated path, the lids cover the screen until Phaser reports the scene ready or offers its existing Retry control.
- Local root preview: verified 13 sampled frames each at 1280×720 and 390×844, including both ends and three points within the rose morph. In a separate 800×360 touch check, the lids held closed behind a delayed airport-map response and the game opened even when the intro music request failed.
- Bloom and title refinement: reviewed the recorded rose time-lapse and 23 ordered browser frames each at 1024×576 and 390×844. The sepals turn outward before the petals, the bloom keeps moving into the morph, and the centered title appears in the space cleared by the moving heart. A 390×844 browser check verified the title at low, intermediate and full opacity, and **Surprise!** reached the airport. See `.reanimate/anniversary/cinematic/v2/` for the frame sheet and 30 fps samples.
- The six gameplay browser tests passed in the full run. After fixing the intro test to observe audio source cleanup rather than a paused event that `load()` can cancel, all three intro browser tests passed in a focused rerun. Build, typecheck, 28 unit tests and 40 asset checks passed for the same runtime code.
- Checkpoint routing recheck: the animated intro with a café save kept the save intact until **Start over** was confirmed, then loaded the airport. With Reduce Motion, canceling preserved the exact save and **Continue** reopened the café.
- Build, typecheck, 28 unit tests and 40 asset checks passed. The full browser run passed all three intro tests and five gameplay tests. Its keyboard journey missed a transient photobooth status; after changing the test to observe all six countdown and shutter statuses, the full keyboard journey passed on rerun.

## Interactive ASCII prologue

- Reviewed the updated rose-to-heart sequence at 960×540 and 390×844. The local 360-frame clip is sampled at 30 fps; it does not measure real-device frame rate. Same-time comparisons at both sizes confirmed a visible response in the eye, flight, rose, morph, heart, and artwork behind the letter. See `.reanimate/anniversary/cinematic/v3/`.
- Brave (Chromium 158.0.8127.108) at 1280×720 with mouse and 390×844 with emulated touch confirmed that the finished artwork returns to the exact idle frame after the cursor leaves or touch ends, the letter stays in place, and Reduce Motion suppresses the response.
- Build, typecheck, 40 asset checks, 28 unit tests and all 9 Chromium end-to-end tests passed against the local production build, including the cursor leaving the viewport, saved-game confirmation, and complete keyboard and touch stories.

## Steadier ASCII prologue

- Brave (Chromium 158.0.8127.108) at 960×540 and 390×844: checked that the fully open rose and completed heart hold still, the bloom and morph still advance, and the heart dims without moving. Same-frame comparisons found a response in all six scenes; the glyph coordinates stayed fixed outside the iris. Reviewed the normal heart and the complete Reduced Motion letter.
- The eye no longer responds to pointer movement or touch. With Thai selected at 390×844 in Brave, the intro blinked and continued to the full Thai letter without input, then entered the airport when **เซอร์ไพรส์!** was tapped.
- Build, typecheck, 40 asset checks, and 28 unit tests passed. Eight Chromium end-to-end scenarios passed in the full run. The intro scenario initially sampled while a pointer highlight was still settling; after correcting the test inputs and allowing the slower fade to settle, that scenario passed three consecutive runs against the same application code.

## First anniversary ASCII artwork

- Brave/Chromium visual verification used matched timestamps at 960×540, 390×844, and 800×360. The eye at 5 s was pixel-identical to the previous build at each size. The new flight and butterfly-to-heart clips were sampled at 24 fps and reviewed as frame strips in `.reanimate/anniversary/first-year/`.
- The first-anniversary heading is localized in English and Thai. Brave touch emulation verified the Thai letter and airport handoff with Reduce Motion at 390×844 and 800×360. Build, typecheck, 40 asset checks, 28 unit tests, and all 9 Chromium end-to-end tests passed on the local production build. Vite still reports the existing bundle-size warning.

## Standalone butterfly and animated environments

- Checked the flight at 960×540, 390×844, and 800×360. Sampled the moon and plane bounds every 125 ms: the plane cleared the moon by at least 30.0, 125.4, and 14.0 logical pixels, respectively, with glyph padding included. The eye canvas at 5 s was pixel-identical at all three sizes.
- Reviewed the motion and composition of the standalone butterfly, opening rose, and completed heart in desktop and portrait captures. The animated cloud, water, tree canopy, meadow, and fireflies are confined to their own scene layers. See `.reanimate/anniversary/rebuilt/` for the comparison and filmstrips.
- Brave at 390×844 with emulated touch and Thai selected progressed through the animated scenes without input, showed the first-anniversary letter, and opened the airport after a tap.
- The last frame capture verified positive butterfly margins at all three viewport sizes. CPU draw-call time at p95 ranged from 9.4 to 13.2 ms in the isolated Brave harness; this is not a physical-phone frame-rate measurement. The two clips contain 930 sampled frames at 30 fps.
- Build, typecheck, 40 asset checks, and 28 unit tests passed. All nine end-to-end scenarios passed before the final butterfly framing adjustments; all three anniversary scenarios passed again after those adjustments.

## Photographic ASCII prologue

- Four attributed source plates (Morpho, rose, Phang Nga Bay, woodland path) are prepared as small PNG textures and converted to characters at runtime. The animated intro still works on its embedded artwork when the plates are unavailable. Brave touch emulation at 390×844 opened the Thai one-year letter and airport with normal loading, blocked artwork, and Reduce Motion. Reduce Motion requested no artwork.
- Brave drew 744 sequential frames at 24 fps for the visual review in `.reanimate/anniversary/art-direction/live/`. A 125 ms flight sweep measured positive moon clearance at 960×540, 390×844, and 800×360. The capture frame rate is not a device performance measurement.
- The butterfly-to-rose transition now separates the silhouettes: the butterfly banks up and right, the garden lighting warms, and the rose fades in with its stem in place. See `.reanimate/anniversary/rose-transition/` for the focused review.

## ASCII coast opening

- Fresh tabs start at the coast and reach the complete one-year letter and **Surprise!** after about 48 seconds. The eye scene and eyelid overlay are gone. The character density ramp and ordered dithering are based on the technique in [neethanwu/ascii-art](https://github.com/neethanwu/ascii-art).
- Brave rendered all five main phases at 960×540 (English) and 390×844 (Thai, emulated touch). `.reanimate/anniversary/ascii-coast/preview.mp4` shows the opening flight, sampled at 24 fps from the Canvas renderer. It does not measure real-device playback performance.
- Build, typecheck, 44 asset checks, 28 unit tests, and all 9 Chromium end-to-end tests passed against the local production build at `/one-day-together/`. Vite still reports the bundle-size warning.

## Rotating ASCII bouquet

- The flower shot now builds the view from nine procedural 3D blooms, leaves, stems, and folded paper. Each character cell shows the nearest visible surface and uses its shading to pick a glyph. The final pose feeds the existing heart morph.
- Brave checked the moving scene at 1024×576 and 390×844 and measured glyph margins and the morph seam at 800×360 as well. The 24 fps samples and reference comparison are in `.reanimate/anniversary/per-character/`.
- Validated 44 assets, 29 unit tests, build, typecheck, and all 9 Chromium end-to-end scenarios against the local production subpath. After removing the unused rose drawing, build, typecheck, and all three anniversary scenarios passed again.

## Moving heart and background characters

- The completed heart turns and pulses while a band of light sweeps across its glyphs. Small ASCII marks and pink hearts drift behind the subjects and fade before the letter. The bouquet's own rotation is unchanged.
- Brave verified the animated intro through the airport at 1024×576 in English and at 390×844 and 800×360 in Thai with touch emulation. See `.reanimate/anniversary/living-characters/` for the 24 fps samples and measurements.
- Typecheck, build, 44 asset checks, 29 unit tests, and all three anniversary scenarios passed. Five other end-to-end scenarios passed in the full run; the keyboard journey missed the rendered player color during the café walk and passed on an isolated rerun against the same build.

## Shared intro frame rate

- The intro Canvas and animated heading advance on one 30 fps timeline. A late display callback draws the current frame instead of replaying missed frames. Phaser stops updating and drawing once the hidden title scene is ready, then resumes at **Surprise!**. The letter and airport handoff retain their cue times. Wingbeats slowed from 2.75 to 1.8 cycles per second.
- The browser regression test counts renders during the flight, butterfly, bouquet, morph, heart, and letter reveal. It detected 61 renders in one second on the old flight and passed for all six phases with the shared clock. Typecheck, build, 44 asset checks, 29 unit tests, and all 10 end-to-end scenarios passed.
- Real-time measurements on Windows in Brave (muted, 1024×576 desktop and 390×844 touch emulation at DPR 3): before the change, the phase averages ranged from 35.3 to 48.1 draws/s. With the shared clock and hidden game paused, the average by phase was 26.0/25.7 (flight), 28.8/27.8 (butterfly), 30/30 (bouquet), 29.1/28.2 (morph), 30/30 (heart), and 28.6/30 (letter reveal). The 95th-percentile frame interval was 34.8–38.0 ms across those samples. These are Canvas draws on the desktop browser, not physical-phone display measurements.
- A separate startup trace taken alongside browser tests counted 30 flight draws per second for six consecutive seconds after the initial two seconds, where long main-thread tasks caused drops. With WebGL disabled, the hidden game's draw counter stayed fixed during the intro and began increasing again after entering the airport.

## Intro scene transitions

- The flight and butterfly overlap in their exit and entry, the bouquet rises into view during the butterfly's departure, and its rotation eases into the exact pose used for the heart morph. Captions fade across cuts, and the drifting glyphs change color gradually.
- The animated handoff keeps the letter visible while the airport prepares. The letter steps out before the dark layer fades, so the two screens' headings do not overlap. Input is enabled at the end of the fade. Reduce Motion reveals the ready game directly.
- The deployed baseline and the local preview were sampled in Brave at matching 960×540 timings, with a second local check at 390×844. At 16.83 s the warm subject crop had zero bright pixels on the deployed version and 25,404 locally. See `.reanimate/anniversary/scene-bridges/comparison.jpg`.
- All 10 end-to-end tests passed before the final handoff refinement. After separating the letter fade from the airport reveal, build and all four intro tests passed again. A Brave capture at 320 ms into the handoff showed the letter fully hidden and the airport visible while game input was still locked.

## Before sending the gift

- [ ] Play on the recipient's actual phone; confirm audio, portrait usability, dialogue readability, and the 8–15 minute pacing target. Review the Thai translation with a fluent speaker.
- [ ] Review approved names, date, preferences and final letter in `src/content/couple.local.json`. If a voice message is used, add its transcript and test with audio disabled.
- [ ] Confirm hosting and visibility. If the build contains personal media, verify access control with a signed-out browser before sharing the link. Avoid publishing `dist-private` to a public Pages site.
- [ ] Confirm that the first visit can start, finish and replay under the hosted URL and that paths work under its base.

The shared meal is one interaction. The optional three-ingredient minigame is outside this build; the café keepsake and apartment laptop do not gate progression.
