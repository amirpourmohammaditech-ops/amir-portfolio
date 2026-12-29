# amirtechlab

The site at [amirtechlab.dev](https://amirtechlab.dev): plain HTML, CSS and JavaScript, with no build step.

## Preview it on your computer

The page uses JavaScript modules, which browsers block when you double-click a file, so start a small server in this folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## What's in here

| Path | What it is |
|---|---|
| `index.html` | Homepage: project index, 3D view, how each build works, specs, about, contact links |
| `projects/` | One page per build, plus `project-template.html` |
| `css/site.css` | Colors, type, header and homepage |
| `css/page.css` | Project pages, privacy, licenses and 404 |
| `css/no-script.css` | What people without JavaScript see |
| `js/site.js` | Project index, photo switching, opening demonstration |
| `js/assembly.js` | The 3D viewer and its scroll sequence |
| `js/load-3d.js` | Loads the 3D viewer when it is needed, or a photo instead |
| `js/models.js` | The four 3D models |
| `js/how.js` | The "how it works" simulations |
| `js/sound.js` | All interface sounds |
| `js/theme.js` | Light and dark mode |
| `js/plot.js` | Text movement |
| `js/build.js` | The build shared by the 3D view and the diagrams |
| `js/page.js` | Clips, 3D model and large photos on project pages |
| `js/intro.js` | Applies light mode and starts the opening text movement |
| `privacy.html`, `licenses.html` | Privacy and license pages |
| `vendor/` | GSAP, ScrollTrigger, Motion and a trimmed Three.js |
| `fonts/` | Geist and Geist Mono, with their license |

## Common edits

- **Words:** open the HTML file and type over them. Text still to be written is in `[square brackets]`.
- **Words in the diagrams:** the `INFO` list at the top of `js/how.js`.
- **Colors:** the variables at the top of `css/site.css`. Light mode has its own set just below. The 3D line drawing's colors are in `INK` in `js/assembly.js`.
- **Spacing:** use 8, 16, 24, 32 or 48px, and `--section` between sections.
- **Photos:** replace the file in `images/` and keep its name.
- **The hidden tabs:** Personal projects and Science experiments are hidden in `index.html`. Delete the word `hidden` from a tab's button to show it.
- **A new project:** copy `projects/project-template.html`, then add the project to a list in `index.html`. The steps are in a comment in each file.
- **A link to one build in 3D:** `index.html#inside-rt2`, or `ev2`, `rt1`, `ev1`.

## 3D models

The models are simplified and estimated from photos, not exported from CAD. Dimensions are in millimetres. Each part in `js/models.js` has a name, a label side, an exploded offset and a label anchor.

`vendor/three.custom.min.js` holds only the parts of Three.js 0.188 the site uses. Using another Three.js feature means exporting it from a new bundle.

## Motion and sound

- With "reduce motion" on, the scroll sequence becomes a "Take apart" button.
- Without WebGL, or with data saver on, a photo takes the place of the model.
- Sound is off until the visitor switches it on. Every sound is made in code, so there are no audio files.

## Privacy

The site has no accounts, forms, analytics, cookies or third-party requests. Keep it that way:

- Every page carries a Content-Security-Policy that blocks anything not served from this site, and blocks scripts from sending data at all. An embed or outside font will not load.
- Two settings are stored on the visitor's device, and only if they use them: sound, in `sessionStorage`, and light mode, in `localStorage`.
- `privacy.html` describes this. Update it if the site's behavior or host changes.
- Before adding photos or videos, remove their location, date and device details.

## Licenses

Third-party notices are in `vendor/LICENSES.txt` and `fonts/Geist-OFL.txt`, and listed on `licenses.html`. Update them when a library changes.
