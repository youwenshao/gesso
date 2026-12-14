# Gesso

A phone-usable facial measurement instrument. Take a frontal photo and a profile photo in the browser. Gesso computes image-plane angles and ratios with MediaPipe Face Landmarker, then lays out three educational bundles from the regions you marked. A bring-your-own-key chat can explain that JSON. It does not replace the measurement table.

The live site is [gesso.dedededaemon.dev](https://gesso.dedededaemon.dev).

## What a result means

Outputs are degrees and ratios on the photo you took. A phone picture has no millimeter scale, and Safari cannot read an iPhone TrueDepth scan. Hairline position is a point you place. Jaw and cheek widths are mesh proxies, labeled as proxies. Population percentiles are not shown: the norm registry ships empty, and equal facial thirds are not treated as a target.

Gesso does not produce an attractiveness score, a lesion judgment, a dose, or a treatment plan. Tier 3 and 4 names stay hidden until you acknowledge that they are high-risk clinical options.

## Privacy

Photos and scan history stay in this browser (IndexedDB). Nothing in the measurement pipeline is uploaded. The API key stays in `localStorage`.

Anthropic is called directly from the browser. OpenAI is sent through the same-origin `/api/chat` Worker, which forwards the request and does not store the key or the body. The chat request contains the measurement JSON and your message, not the photo. The screen says so before the first send.

## Develop

```bash
npm install
npm test
npm run dev
```

Production deploy (after `npx wrangler login` if needed):

```bash
npm run deploy
```

## Layout

- `packages/schema` — shared types, landmark index, empty norm registry
- `packages/metrics` — frontal and profile geometry
- `packages/recommend` — tier catalog and the three bundles
- `apps/web` — capture, report, consultation, and the OpenAI proxy Worker
