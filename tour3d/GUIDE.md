# MARQUE walkthrough — how to make one for a new listing

This is the repeatable process. It uses only free tools, costs $0, and needs no account.
Everything runs in your browser and in files on your computer. Nothing is uploaded.

## The files in this folder

| File | What it is |
| --- | --- |
| `142-maple-hollow-demo.html` | The finished sample walkthrough. One file, works offline. Double-click it to open. |
| `builder.html` | The builder. One file, works offline. Double-click it to open in Chrome, Edge, Firefox or Safari. |
| `142-maple-hollow-project.json` | The demo project. Load it into the builder (top bar: **Load project**) to see how the demo is built or to use it as a starting point. |
| `demo-listing.json` | The demo's room, door and viewpoint list with photo file paths. Source for the demo. |
| `src/` | Builder and player source files. Only needed to change how the tour works. |
| `build.mjs` | Rebuilds the demo and the builder from `src/`. Run `node tour3d/build.mjs` from the repo root. |
| `WHAT-IT-IS.md` | Short honest note: what this product can and cannot do. Read this before writing any site copy. |

## The one hard rule

**For a real listing, the walkthrough must stay faithful to the real house.**

- Do not add, move or remove rooms, walls, doors or features.
- Do not add a room that is not in the home, and do not leave out a room or doorway you show in the tour.
- A door pin goes only on a real door or opening that you can see in that photo.
- If you are not sure about something, leave the pin out and use a note pin (for example: "Upper floor not shown").
- The 3D house model is drawn only from the room list and door list that you enter. It does not scan or guess.

A fictional demo house may be used for the sample. The demo in this folder is fictional: 142 Maple Hollow Road is not a real listing, and the photos are stock sample photos of different homes. It is marked **SAMPLE DEMO**.

## Before you start a new listing

1. Photos you own or have written permission to use. JPG, PNG or WebP only (the builder rejects HEIC).
   One photo = one viewpoint from one spot. 5 to 15 photos is normal. Use the agent's own listing photos.
2. The true list of rooms and outdoor spaces that have a photo.
3. The true list of doors and open passages that link them, and roughly how the rooms sit next to each other.
4. Listing details the seller and agent approved: address, price, facts line (beds, baths, size).
5. The written permission from the agent or seller (same rule as the rest of the MARQUE service).

## Step by step

Open `builder.html` by double-clicking it. Your draft saves in that browser automatically.
Use **Save project** at the top to keep a `.json` copy you can move to another computer or reopen later.

### Step 1 — Listing details

Fill in the listing title, address, price and facts line.

- **Badge:** leave it **empty for a real listing**. Use `SAMPLE DEMO — NOT A REAL LISTING` only for a demo.
- **Disclosure / footnote:** who supplied the photos, any limits the buyer should know.
- **Note under the floor plan:** for example "Simple plan from the listing details, not to scale."

### Step 2 — Rooms and doors

1. Click **Add room** for each real room and outdoor space that the tour will show.
2. Name each room. Mark a garden, patio or deck as **Outdoor space** (it gets low walls in the 3D house).
3. Arrange the rooms on the plan so they sit like the real home: drag a room on the plan, or type X, Y, Width and Depth. Two rooms that share a doorway **must touch**.
4. Click **Add door** for each real doorway or open passage. Pick Room A and Room B (they must touch), set the width and slide it to the right spot on the shared wall. Give it a label for your own reference.
5. The plan preview shows a warning if two rooms do not touch. Fix the plan or remove that door.

Do not add, split or merge rooms to make the plan look fuller. If the real home has three rooms and two doors, the plan has three rooms and two doors.

### Step 3 — Viewpoints and door links

1. Click **Add stop**. A new stop goes into the first room that has no stop yet; change the **Room** box if needed.
2. Click **Choose photo** and pick one listing photo. The builder resizes it to 1600 px and puts it inside the tour, so the tour is one file.
3. Give the stop a name (for example "Living room & kitchen"), a photo description for screen readers, and a short caption.
4. On the small plan, **drag the bronze dot** to where the camera stood for that photo. Set **Facing** (0° = toward the top of the plan). The bronze wedge shows where the camera looks.
5. **Pins on this photo:**
   - **Add door link** (arrow pin): use this only on a real door or opening you can see in the photo. Click the photo to place the pin (or drag the pin). Pick the stop it opens into and give it a short label. A door link moves the buyer to that stop.
   - **Add note pin** (i): shows a short note and stays on the same photo. Use it for things like "Stairs to the upper floor (not shown)" or "Glass doors to the patio (not in this demo)".
   - Click a pin to select it. A stop with no pins is fine; the arrows and room buttons still work.
6. Repeat for each photo. A room with two photos gets two stops; the buyer sees a small switch under the photo.

Only put a door pin where the photo shows a door or opening. Do not point a door pin at a wall.

### Step 4 — Check and export

1. Read **Check results**. Fix every item under "Fix these before export". Notes are not blocking.
2. Click **Preview tour**. It opens the tour in a new tab. Check it like a buyer would:
   - every stop loads and the count of stops is right;
   - every door pin sits on the correct door in the photo, and opens the right room;
   - every note pin shows the right words;
   - the floor plan matches the real layout;
   - click **3D house**: rooms, doors and labels match the plan; click a room to step inside.
3. Click **Download tour HTML**. You get one file, named `<address>-tour.html`, with the photos inside.
4. Send that file, or upload it to any web host (one file is all it needs). It works by double-click and offline.

### Before you send a real listing — checklist

- Every room in the tour exists in the real home.
- Nothing is added, moved or missing: no rooms, walls, doors or features.
- Every door pin sits on a real door or opening in the photo.
- Every photo is of this listing, and you have written permission to use it.
- The badge is empty for a real listing. `SAMPLE DEMO` only for a demo.
- You opened the preview and checked every stop and the 3D house, on a phone too.

## If something goes wrong

| Message | What to do |
| --- | --- |
| "These rooms do not touch" | Drag the rooms on the plan until they share a wall, or remove the door. |
| "Stop ... has no photo yet" | Select the stop and click **Choose photo**. |
| "Door pin ... does not open to a stop" | Select the pin and pick a stop in **Moves to**. |
| "That image could not be opened" | Use a JPG, PNG or WebP photo. HEIC is not supported. |
| The preview window did not open | Allow pop-ups for this page, or click **Download tour HTML** and open the file. |
| 3D button will not start | That browser has WebGL turned off. The photo tour still works. |

## The demo, and rebuilding

- Open `142-maple-hollow-demo.html` to see the finished sample: four rooms, six photo stops, three doors, a floor plan and the 3D dollhouse.
- The demo opens on the 3D dollhouse: a lit cutaway with rooms, walls, glass, furniture, lamps, a terrace and a pool. The furniture, lamps and pool are an **illustration for the fictional demo only**. They are switched on by two demo-only fields in `demo-listing.json`: `"dollhouse": true` (the staged model) and `"word": "MAPLE"` (the giant word behind the model). Leave both out for a real listing: a real tour gets the plain cutaway with rooms, walls and doors only.
- The demo's 3D controls are floating pills: **Corner / Top / Front** view angles, a **Choose a room** list that flies the camera to that room, and **Step inside** to open its photo stop. Drag to turn the model, scroll or pinch to zoom, or click a room.
- The 3D view is drawn by `src/dollhouse.js` with the bundled Three.js. All materials and textures are made in code from the MARQUE palette: no image files, no paid assets, nothing downloaded.
- The demo photos are the existing files in `samples/walk/` plus `samples/exterior.jpg` (stock sample photos of different homes).
- To change the demo's rooms, pins or wording, edit `tour3d/demo-listing.json` and run `node tour3d/build.mjs` from the repo root. That rewrites the demo HTML, the project JSON and the builder.
- To change how tours work, edit files in `tour3d/src/` and run the same build command.
- Do not publish the demo or the builder to the live site until Jayden has checked them.

## What is still needed from Jayden

- Check the demo on a phone and on a computer, then say if the wording and the 3D house view are right.
- Decide which package includes the walkthrough (prices stay as they are: $49 / $99 / $149) and approve the exact site wording (see `WHAT-IT-IS.md`).
- Run one real listing through the builder and compare the result with the real photos.
- Say where a public link should live, if the file should be hosted (for example a page on the MARQUE site).
