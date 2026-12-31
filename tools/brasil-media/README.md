# Brazil portfolio videos: assets, validation and activation

The Brazil page (`brasil/index.html`) shows a title card ("Vídeo em breve") for each
portfolio concept until that concept's video, poster and captions exist, pass
validation and have a signed brand review. Each card is activated on its own.

Hosting: self-hosted MP4 on GitHub Pages, played by the browser's built-in player.
There is no third-party player, embed, script or tracking. The page CSP allows media
from the site itself only (`media-src 'self'`).

## Files to supply

Put the files in `brasil/media/` with exactly these names. Nothing else goes there.

| Project | Video | Poster | Captions |
|---|---|---|---|
| DEU ROSA! | `deu-rosa.mp4` | `deu-rosa-poster.jpg` | `deu-rosa.pt-BR.vtt` |
| YES PRA TUDO! | `yes-pra-tudo.mp4` | `yes-pra-tudo-poster.jpg` | `yes-pra-tudo.pt-BR.vtt` |

Do not use Git LFS: GitHub Pages does not serve LFS files.

## Specifications (enforced by `media.js`)

**Video**
- MP4 container, H.264 video (`avc1`, Baseline, Main or High profile, level 4.2 or lower,
  8-bit 4:2:0) and AAC audio (`mp4a`). HEVC, AV1 and VP9 are rejected.
- Exactly 9:16 (vertical) or 16:9 (horizontal), short side 720 to 1080 px.
  Recommended: 720×1280 (vertical) or 1280×720 (horizontal). Square pixels, no rotation flag.
- Fast start: the `moov` index before the media data (`-movflags +faststart`).
- Duration 5 to 120 s (warning above 60 s).
- Size 25 MB maximum (target 15 MB or less, about 2 to 3 Mbps).

Example encode from a master file:

```bash
ffmpeg -i master.mov -vf "scale=720:1280:flags=lanczos,setsar=1,format=yuv420p" -c:v libx264 -profile:v high -level:v 4.0 -preset slow -crf 23 -maxrate 3M -bufsize 6M -r 30 -c:a aac -b:a 128k -ar 48000 -movflags +faststart deu-rosa.mp4
```

For a horizontal video use `scale=1280:720`.

**Poster** (shown before play; the only media loaded with the page)
- JPEG, sRGB (not CMYK), same pixel size as the video.
- 150 KB maximum (target 100 KB or less).
- A representative frame with no third-party brand (see the review checklists).

```bash
ffmpeg -ss 00:00:03 -i deu-rosa.mp4 -frames:v 1 -q:v 4 deu-rosa-poster.jpg
```

**Captions**
- WebVTT, UTF-8, first line `WEBVTT`, in Brazilian Portuguese.
- Lyrics and dialogue, sound cues such as `[música]`, at most 2 lines of 42 characters per cue,
  in order, ending no later than the video.
- YES PRA TUDO!: caption English lines as spoken, adding a translation where the joke needs it.

## Brand review (required before activation)

Complete and sign `review-deu-rosa.md` or `review-yes-pra-tudo.md`: every item ticked
(`- [x]`), plus "Revisado por" and "Data da revisão". Activation is refused otherwise.

## Commands

```bash
node tools/brasil-media/media.js check
```

Shows each card's state and every missing or invalid item.

```bash
node tools/brasil-media/media.js activate deu-rosa
```

Validates everything again. If all checks pass, it replaces that card's title card with the
player, using the real width and height, and adds a line with the duration, file size and
captions note. If anything fails, the page is not changed.

When the last title card is replaced, the note "Os vídeos serão exibidos aqui somente após a
aprovação final da publicação." is removed too.

Then run the tests (`node --test tests/*.test.js`), which re-validate every active card, and
check the card on a phone and on desktop. Undo an activation with `git revert` or
`git checkout -- brasil/index.html`.

## What the player does

- Native controls, `preload="none"`, `playsinline`; no autoplay, loop or forced mute.
- No video bytes are transferred until the visitor presses play; only the poster loads.
- `width` and `height` plus CSS `aspect-ratio` reserve the space, so nothing shifts.
- Vertical videos display at most 320 px wide; horizontal videos use the full card width.
- Captions are on by default (`<track kind="captions" srclang="pt-BR" default>`).
- The player is named by `aria-label` and described by its card's disclaimer
  (`aria-describedby`), so screen readers announce the unofficial-concept notice.
- Browsers without MP4 support see a download link instead.
- Loaded with the page once a card is active: its poster (150 KB max) and its caption file
  (a few KB, because captions are on by default). The video itself loads only on play.
- Layout shift: the player adds none. Chrome reports a small shift (about 0.02) when the first
  caption appears inside its own player; it disappears with captions off, does not move the
  page, and falls in a separate window from the font-loading shift at page load (about 0.03 to
  0.05, which predates the player). Both are under the 0.1 "good" threshold.
