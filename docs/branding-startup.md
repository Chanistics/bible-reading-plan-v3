# Icons and Launch Screens

## Changes

- Existing P274 identity, app name, start URL and installed-app identity remain unchanged.
- Icon URLs contain a content hash. Manifest icons are 192, 512 and 1024 pixels; separate padded maskable icons are 512 and 1024 pixels. Apple touch icons are 152, 167 and 180 pixels. All derive from the 1254-pixel `assets/branding/logo-green-source.png` master without enlargement. This green/ivory color variant preserves the P274 mark and tagline; the earlier charcoal master `logo-highres.png` remains unchanged. Native launch screens and the in-app boot screen use the matching dark green background `#103e33`.
- The manifest stays at `manifest.json?v=2`. Its explicit `id` matches the previous implicit identity (`./index.html`). Do not change this URL to force icon updates.
- Nineteen screen-size/density profiles have separate portrait and landscape PNG launch screens: 38 images at actual display pixel dimensions. The logo occupies at most 220 CSS pixels, avoiding enlargement of a small icon across the screen. These files are palette-optimized to keep offline downloads smaller.
- Returning readers preload and decode the 1024-pixel green P274 logo before reading-plan setup. The logo remains visible for at least 700ms after decoding, then fades for 280ms over the ready dashboard. Reduced-motion preferences, image failures and initialization errors skip the decorative wait. A 10-second fallback prevents a permanent overlay if application scripts fail. `app-boot.js` is included in the offline release; first-time browser visitors still see the welcome screen.
- The welcome scene uses separate landscape and portrait assets. Built-in image generation returned native 1672x941 and 941x1672 PNG masters, not the requested 3840x2160/2160x3840. Neither is artificially enlarged. WebP delivery assets preserve these dimensions; they do not claim 4K detail.

## Files and Rebuild

`assets/branding/asset-index.json` lists every delivered file and its dimensions. The generated `branding.css` chooses the background orientation. Master photographs are `assets/branding/welcome-landscape-source.png` and `assets/branding/welcome-portrait-source.png`. `hero.png` and old root icons remain for compatibility but are no longer selected by the current UI.

`npm run build:branding` requires the Sharp image library (available in the bundled Codex Node runtime via `NODE_PATH`). It generates assets, updates manifest icons and the marked icon/launch blocks in `index.html`, and writes the asset index. Run `npm run build:release` afterward. Ordinary deployment and tests consume the committed images and do not need Sharp. Do not delete earlier published content-hashed assets while old clients might reference them.

The release manifest includes all delivered branding assets for offline use and verifies their hashes. `npm run test:branding` checks image headers, sizes, content hashes, manifest identity, launch media queries, release coverage and loading-screen recovery.

## Platform Limits

Updating page files is not the same as replacing an OS home-screen icon. The app supplies new icon URLs but cannot approve an identity-change prompt on the user's behalf. Chrome 144 detects icon metadata/URL changes; significant identity changes can require user review, while small visual differences may apply automatically. Safari gives `apple-touch-icon` precedence over manifest icons. Existing installed icons and native launch snapshots can remain cached by the OS. Do not delete an installed app or its site data merely to refresh an icon without protecting local reading progress first.

Sources: [Chrome update behavior, January 2026](https://developer.chrome.com/blog/improvements-to-web-app-updates), [WebKit icon precedence](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Apple launch images](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html).

Real iOS/Android installed-icon replacement and native launch behavior require device testing; metadata and pixel validation do not prove that an OS has replaced a cached icon.

## Generation Prompts

### Green/Ivory App Icon

Edited from `logo-highres.png` with the built-in image tool. Native output: 1254x1254 pixels, saved as `assets/branding/logo-green-source.png`. The output's subtly textured green differs slightly from the requested hex value; the surrounding launch background uses `#103e33` to match its edge. Original text, mark proportions and composition were visually checked.

Prompt: "Use case: precise-object-edit. Asset type: production square app icon master for the existing P274 Bible Reading Plan. Input image 1 is the EDIT TARGET, not a loose reference. Change COLORS ONLY. Replace the charcoal background with a uniform solid deep forest green #173E35. Change the large P274 lettering and the existing tagline to warm light ivory #FFF7E6. Preserve the exact original shapes of P274, typography, sizes, spacing, alignment, placements, proportions, margins and full composition. Preserve the exact tagline including its quotation marks: ‘To Behold His Beauty’. No redesign, no new icon, no illustration, no rounded frame, no cropping, no extra text, no gradients or decorative effects. Crisp clean antialiased edges, subtle existing letter texture may remain but background should be solid and flat. Keep the image square, at least 1254x1254 pixels or the highest supported native square resolution. This is the same brand mark with a green and ivory color change only."

### Welcome Backgrounds

Both backgrounds used the built-in image generation tool, with the previous `hero.png` as the edit target. No API/CLI fallback was used.

Landscape: "Use case: precise-object-edit. Asset type: high-resolution welcome background for the existing P274 Bible Reading Plan app. Input image 1 is the edit target and composition reference. Reconstruct this existing photograph at native 3840 by 2160 landscape resolution, or the highest supported landscape resolution, with much clearer genuine fine detail, not a blurred upscale. Preserve the scene and quiet mood: the open aged Bible with fine paper and a burgundy bookmark resting on a linen-covered wooden desk, daylight through a window, a modest vase in the distant background. Keep the open Bible clearly in focus and unobstructed in the center-right/lower-right so the left side has usable space for the app's existing text overlay. Neutral daylight, balanced natural wood and paper colors; avoid a strong yellow filter. Keep the real book legible as a book, crisp page edges, fine linen texture and faithful book proportions. No logos, no large text, no UI, no decorative orbs, no dark overlay, no added frame. This is a faithful resolution/format improvement of the existing backdrop, not a new theme."

Portrait: "Use case: precise-object-edit. Asset type: portrait mobile welcome background for P274 Bible Reading Plan. Image 1 is the edit target. Reconstruct the same quiet Bible-on-a-desk scene for a tall phone screen at native 2160x3840 or the highest supported portrait resolution, improving genuine detail rather than blurring or mechanically enlarging the old image. Open aged Bible, burgundy ribbon, natural linen and wooden desk, window daylight, modest background vase. Keep the ENTIRE open Bible clearly focused and fully inside the middle of the portrait image, with breathing room at the top and darker natural desk/linen space below where app UI can overlay. Preserve the existing scene, neutral natural daylight, restrained colors, crisp book/page edges, detailed textile, faithful proportions. No logos, no added text or typography, no interface, no frame, no artificial orbs, no dark overlay, no fake UI. This is a faithful high-resolution portrait derivative of the current backdrop."
