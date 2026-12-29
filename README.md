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
| `index.html` | Homepage: project index, 3D view, how each build works, specs, about, contact |
| `projects/` | One page per build, plus `project-template.html` |
| `css/site.css` | Colors, type, header and homepage |
| `css/page.css` | Project pages, 404 and thank-you |
| `js/site.js` | Project index, photo shutter, contact form |
| `js/assembly.js` | The 3D viewer and its scroll sequence |
| `js/models.js` | The four 3D models |
| `js/how.js` | The "how it works" simulations |
| `js/sound.js` | All interface sounds |
| `js/build.js` | The build shared by the 3D view and the diagrams |
| `js/page.js` | Sound switch and large photos on project pages |
| `vendor/` | GSAP, ScrollTrigger, Motion and a trimmed Three.js |
| `fonts/` | Geist and Geist Mono, with their license |

## Common edits

- **Words:** open the HTML file and type over them. Text still to be written is in `[square brackets]`.
- **Words in the diagrams:** the `INFO` list at the top of `js/how.js`.
- **Colors:** the variables at the top of `css/site.css`.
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

## Contact form

The form posts to Formspree. Its address is the form's `action` in `index.html`.
