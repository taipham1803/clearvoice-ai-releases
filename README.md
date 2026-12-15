# ClearVoice AI — website & releases

Public home of **ClearVoice AI** for iPhone and iPad (iOS 18+): on-device AI noise reduction and voice / music separation for audio and video.

- Website: https://taipham1803.github.io/clearvoice-ai-releases/
- Privacy policy: https://taipham1803.github.io/clearvoice-ai-releases/privacy/
- Terms of use: https://taipham1803.github.io/clearvoice-ai-releases/terms/
- Support: https://taipham1803.github.io/clearvoice-ai-releases/support/ · codedesigndev@gmail.com

## Site structure

Static HTML/CSS/vanilla JS, no build step, no trackers, system fonts only. Served by GitHub Pages from the repository root (`.nojekyll` disables Jekyll). All internal links are relative.

```
index.html            Landing page
privacy/  terms/  support/  guide/  attribution/
assets/site.css       Design system (dark clinical theme, light mode via prefers-color-scheme)
assets/site.js        Reveal animations, hero canvas fallback, before/after player, image fallbacks
assets/favicon.svg    Icon
sitemap.xml  robots.txt
```

## Media to supply (optional — the page degrades gracefully without them)

| Path | Spec | Fallback when missing |
| --- | --- | --- |
| `assets/hero.mp4` | Portrait iPhone screen capture, ~1206×2622 or 886×1920, H.264, muted, < 4 MB, loops | Animated canvas waveform (noisy → clean) |
| `assets/hero-poster.jpg` | First frame of hero.mp4 | Canvas |
| `assets/demo-noisy.m4a` / `assets/demo-clean.m4a` | Same clip, same length, 10–20 s, AAC | Player hidden, explanatory note shown |
| `assets/screens/iphone-1..5.jpg` | Portrait iPhone screenshots (1206×2622 or similar) | Styled placeholder card |
| `assets/screens/ipad-1..3.jpg` | Landscape iPad screenshots, 4:3 | Styled placeholder card |
| `assets/og.jpg` | 1200×630 social preview | — (link previews will have no image) |

Replace the App Store placeholder links `href="#app-store"` in `index.html` (3 occurrences) and `guide/index.html` (`../#app-store`) with the real App Store URL.

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```
