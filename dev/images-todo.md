# Images still needed (for a session with access to the owner's machine)

Written Nov 29. Everything here goes in `img/<product>/<name>.webp`, then into the page as a `<figure class="shot glass">` (product pages) or `<figure class="fig">` (guides); copy an existing one for the markup, alt text and caption. Check every capture for personal file paths, user names, client names or client garments before publishing: use sample and demo files only.

**Capture:** the app window only, at 2880×1800 (a retina window) or at least 1600 wide, light theme. **Convert** (keeps pages fast):

```bash
python3 -c "from PIL import Image; im=Image.open('in.png').convert('RGB'); im.thumbnail((1600,1600)); im.save('img/sc3ne/NAME.webp','WEBP',quality=82,method=6)"
```

## Already on the site (from the product repos' `docs/`)

- R3mesher: `app-split` (hero), `densities`, `normal-bake`, `quads`, `uv-seam`; `app-wire` converted but unused.
- Cad3t: `fixtures` (hero), `booleans-fillets`, `uv`, `edge-profile`, `mesh-to-cad`.
- **Owner to confirm:** R3mesher's app screenshots show `W_SS_DRESS_v03.glb`. If that garment isn't theirs to show, replace `app-split` with the same view of SC3NE's procedural sample dress.

## Sc3ne: nothing yet (most needed)

Sc3ne's page has no pictures at all, and its repo has no screenshots.

1. `img/sc3ne/store.webp`, the hero: the store builder in 3D with rails, a mannequin and a table dressed. Goes after the spec strip, like R3mesher's and Cad3t's heroes; also set it as `"screenshot"` in the page's JSON-LD.
2. `library.webp`: the product library grid with several garments and their statuses.
3. `product.webp`: one garment in the product viewer, colourway panel open.
4. `plan.webp`: the same store in the 2D plan view.
5. `render.webp`: a finished Cycles render of a dressed store.
6. `poses.webp`: one garment worn, hanging and folded, side by side. Also goes in the guide `guides/3d-visual-merchandising-clo3d/`, under "1. One garment, several simulations".

2 to 5 go in a "See it" gallery section on `sc3ne/index.html`, copied from `r3mesher/index.html`'s `#see`.

## R3mesher: nice to have

- A topstitch bake before and after, on a garment the owner can show, for the guide `clo3d-garment-game-ready` ("5. Topstitching").
- The pattern-grid quads (the newer quad mode) with the UV layout beside it, for the guide `clo3d-quad-mesh` ("Option 4"). The current `quads.webp` may predate grid mode.

## Cad3t: nice to have

- A shop drawing (PDF view) and a cut list, for the page's gallery ("Ready to be made").
- A part exported as STEP and opened in another CAD program, for the guide `step-iges-stl-dxf`.

## After adding images

Bump `<lastmod>` for the changed pages in `sitemap.xml`, screenshot the page at 1440×900 and 390×844, and push to `main`.
