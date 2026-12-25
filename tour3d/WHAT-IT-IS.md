# What the MARQUE walkthrough is — and what it is not

Short, honest note. Use this to keep the site's words true.

## What it is

- A **click-through walkthrough** of a listing, built from the photos the agent already has.
- The buyer opens one HTML file in a browser and **moves from room to room** by clicking bronze **door pins** that sit on real doors or openings in the photos. They can drag to look around and zoom on each photo, pick rooms from buttons, and use the back, forward and arrow keys.
- A **simple floor plan** shows the room the buyer is in, where the camera stood, and the direction it faced. Clicking a room jumps to it.
- A **3D house view** shows the same layout as a cutaway model with walls, door openings and room labels. Drag to turn it, scroll or pinch to zoom, and click a room to step into its photo.
- It is **made from the agent's photos and the room and door list Jayden enters in the builder**. It uses free tools only, costs $0, needs no account, and the finished tour works offline. Photos are embedded, so the tour is one file that can be sent, linked or uploaded.
- It is **faithful by design**: the tour shows only the rooms, doors, stops and pins that were added. Nothing is generated, moved, added or removed by the software.

## What it is not — do not claim these

- **Not a 3D scan** and not a measured model. The plan is a simple diagram, not to scale. The 3D house is drawn from the room and door list, not measured from the home.
- **Not a 360° panorama tour** and not a Matterport or Zillow 3D tour. Each stop is one flat photo with pan, tilt and zoom. There is no seamless wrap-around view and no free walking inside a room.
- **Not automatic.** The software does not detect rooms, walls or doors from photos. A person enters the room list and the door list, and places each pin. No AI is used to generate, stage or change anything.
- **No virtual staging, no editing of the home.** Furniture and features are not added, moved or removed. (The fictional demo's 3D illustration is dressed for the sample only and is never used for a real listing.)
- **No rooms without photos.** The upper floor or any area without a room and a photo is not shown; it can be marked with a note pin ("Upper floor not shown in this demo").
- **Needs WebGL for the 3D house view.** Current Chrome, Edge, Safari and Firefox support it. If WebGL is off, the photo tour and floor plan still work.
- **Not a legal survey** and not a replacement for the agent's floor plan or disclosures.
- **Not hosted by itself.** The file must be sent or uploaded. A public link needs a host (for example GitHub Pages).

## The demo, specifically

- **The demo's 3D view is an illustration, not a rendering of real rooms.** The sample cutaway has furniture, lamps, a pool and plants that were invented for the fictional demo to show what a finished dollhouse view can look like. They do not come from any photo or real home. The tour data turns this on with `"dollhouse": true` (demo only). Real listings leave that flag off and get the plain cutaway: rooms, walls, doors and labels only.
- **142 Maple Hollow Road is fictional.** It is not a real listing, property or offer.
- The photos are **stock sample photos of different homes**, used to show the work. They are not one real house.
- The demo plan, door positions and viewpoint positions are a **simple demo layout**, not to scale. The demo is marked **SAMPLE DEMO — NOT A REAL LISTING** on the tour. The demo also opens on the 3D dollhouse view first; if WebGL is missing it stays on the photo tour.
- The demo has four rooms (Front garden & entry, Living room & kitchen, Dining room & stairs, Primary bath) and six photo stops. Door pins are placed only on doors or openings visible in those sample photos. The Living room seating stop has no pins because that photo shows no door; the dining room links to the kitchen and living room through the opening and glass doors visible in its photo. The living room photo itself has no door pin for the dining room because no door is visible in it.

## Words the site may use now

- "Click-through walkthrough from your listing photos: move room to room, see the floor plan, and turn the 3D house model."
- "A 3D house model drawn from the room and door list you confirm — a simple plan view, not a scan."
- "One file. Works in a browser, on a phone or a computer. Opens offline."
- "Rooms and doors stay true to the listing: you confirm the room list, the door list, and every door pin."

## Words to avoid until the product changes

- "3D scan", "scanned home", "measured floor plan", "360° tour", "panoramas", "Matterport-style"
- "AI-generated 3D", "3D from photos automatically", "instant 3D"
- "Walk through every room" unless every room really has a stop
- Any claim that the demo is a real home or that the stock photos are one house

## Current status

- Built and tested locally in `tour3d/`. **Not published to the live site yet.** Wait for Jayden to check it.
- Prices on the site do not change with this: Graphics $49, Complete $99, Standard $149, one time per listing. Whether the walkthrough is included in a package, and which one, is Jayden's decision.
- The free-sample ban stays in place. Nothing in this builder offers a free sample.
