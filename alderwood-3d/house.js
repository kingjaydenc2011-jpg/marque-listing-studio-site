// ---------- "Alderwood House" — a synthetic, illustrative sample property ----------
// This file is NOT a real listing and NOT a survey. The single-storey layout, every
// dimension, every finish and every piece of furniture below were invented for the
// MARQUE Monograph 3D prototype. Nothing here comes from a real property or a real floor plan.
// Units: metres. x grows east, y grows south (as on a drawing). See vendor/bigbangplanner/docs/FORMAT.md upstream.

// Small deterministic noise so the artwork and house always look the same on every load
const lcg = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const artPieces = {
  // Framed wall art drawn on a canvas with the Monograph palette (bone, terracotta, forest, sand)
  art(p, g, c) {
    const W = p.width || 1.2, H = p.height || 0.8, v = p.variant || 0;
    const pal = p.palette || ['#EFE7D8', '#BE7350', '#123C2F', '#D8C7AE'];
    const frame = c.mat(p.frame || '#3B3229', 'satin');
    c.box(g, -W / 2 - 0.035, 0, -0.04, W / 2 + 0.035, H + 0.07, 0, frame);
    const { texture } = c.drawnTexture(1024, Math.round(1024 * H / W), (gx, w, h) => {
      gx.fillStyle = pal[0]; gx.fillRect(0, 0, w, h);
      const rnd = lcg(97 + v * 31);
      for (let i = 0; i < 1600; i++) {                       // paper grain
        gx.fillStyle = `rgba(70,52,36,${(0.015 + rnd() * 0.035).toFixed(3)})`;
        gx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 1 + rnd() * 2.2);
      }
      if (v === 0) {                                          // terracotta arch + forest column
        gx.fillStyle = pal[1];
        gx.beginPath();
        gx.moveTo(w * 0.24, h * 0.84);
        gx.lineTo(w * 0.24, h * 0.48);
        gx.arc(w * 0.43, h * 0.48, w * 0.19, Math.PI, 0);
        gx.lineTo(w * 0.62, h * 0.84);
        gx.closePath(); gx.fill();
        gx.fillStyle = pal[2];
        gx.fillRect(w * 0.68, h * 0.16, w * 0.07, h * 0.68);
        gx.fillRect(w * 0.12, h * 0.84, w * 0.76, h * 0.022);
        gx.fillStyle = pal[3];
        gx.beginPath(); gx.arc(w * 0.80, h * 0.26, w * 0.055, 0, Math.PI * 2); gx.fill();
      } else if (v === 1) {                                   // low sun over a forest horizon
        gx.fillStyle = pal[3]; gx.fillRect(0, h * 0.0, w, h * 0.62);
        gx.fillStyle = pal[1];
        gx.beginPath(); gx.arc(w * 0.36, h * 0.56, h * 0.2, 0, Math.PI * 2); gx.fill();
        gx.fillStyle = pal[2]; gx.fillRect(0, h * 0.7, w, h * 0.3);
        gx.fillStyle = pal[0];
        gx.fillRect(0, h * 0.685, w, h * 0.012);
      } else {                                                // quiet stacked forms
        gx.fillStyle = pal[2]; gx.fillRect(w * 0.18, h * 0.22, w * 0.42, h * 0.56);
        gx.fillStyle = pal[1];
        gx.beginPath(); gx.ellipse(w * 0.64, h * 0.5, w * 0.17, h * 0.34, 0, 0, Math.PI * 2); gx.fill();
        gx.fillStyle = pal[0]; gx.fillRect(w * 0.14, h * 0.5, w * 0.72, h * 0.014);
        gx.fillStyle = pal[3];
        gx.beginPath(); gx.arc(w * 0.74, h * 0.22, w * 0.05, 0, Math.PI * 2); gx.fill();
      }
    });
    const canvas = new c.THREE.Mesh(new c.THREE.PlaneGeometry(W, H), new c.THREE.MeshStandardMaterial({ map: texture, roughness: 0.65 }));
    canvas.position.set(0, 0.035 + H / 2, 0.001); g.add(canvas);
  },
};

export default {
  name: 'Alderwood House — Illustrative Sample',
  description: 'Synthetic single-storey sample · invented layout, dimensions and finishes',
  credits: 'ILLUSTRATIVE SAMPLE: this house is fictional and was authored for the MARQUE 3D prototype; its layout, measurements and furniture are not a survey of any real property. Viewer engine: Big Bang Planner (MIT).',

  ceilingHeight: 2.75,
  sun: [-0.45, 0.85],                       // warm afternoon light from the south-west
  walk: { start: [1.5, 5.02], lookAt: [8.0, 5.02] },

  // ---------------------------------------------------------------------------
  // Walls: [x1, y1, x2, y2]. Outer walls 25 cm, partitions 10 cm. Openings cut them.
  // ---------------------------------------------------------------------------
  walls: [
    // Outer shell — warm bone plaster
    { rect: [0, 0, 16.25, 0.25], color: '#F0E7D8' },          // north
    { rect: [0, 9.0, 16.25, 9.25], color: '#F0E7D8' },        // south
    { rect: [0, 0.25, 0.25, 9.0], color: '#F0E7D8' },         // west
    { rect: [16.0, 0.25, 16.25, 9.0], color: '#F0E7D8' },     // east
    // North-row partitions
    { rect: [5.2, 0.25, 5.3, 4.4], color: '#F0E7D8' },        // primary suite | ensuite
    { rect: [8.0, 0.25, 8.1, 4.4], color: '#F0E7D8' },        // ensuite | bedroom 2
    { rect: [12.0, 0.25, 12.1, 4.4], color: '#F0E7D8' },      // bedroom 2 | bathroom
    // Hall walls
    { rect: [0.25, 4.4, 16.0, 4.5], color: '#F0E7D8' },       // north rooms | hall
    { rect: [0.25, 5.5, 16.0, 5.6], color: '#F0E7D8' },       // hall | living / dining / kitchen
  ],

  // ---------------------------------------------------------------------------
  // Doors and open passages. Every opening covers the full wall thickness.
  // ---------------------------------------------------------------------------
  doors: [
    { opening: [0, 4.6, 0.25, 5.4], type: 'swing', opensTo: 'east', hinges: 'north', color: '#2F4A3C', label: 'ENTRY' },
    { opening: [3.9, 4.4, 4.8, 4.5], type: 'swing', opensTo: 'north', hinges: 'west', color: '#7A5A3E' },      // primary bedroom
    { opening: [5.2, 1.9, 5.3, 2.8], type: 'swing', opensTo: 'east', hinges: 'north', color: '#7A5A3E' },      // primary -> ensuite
    { opening: [9.6, 4.4, 10.5, 4.5], type: 'swing', opensTo: 'north', hinges: 'east', color: '#7A5A3E' },     // bedroom 2
    { opening: [13.4, 4.4, 14.2, 4.5], type: 'swing', opensTo: 'north', hinges: 'east', color: '#7A5A3E' },    // bathroom
    { opening: [1.2, 5.5, 3.6, 5.6], type: 'opening' },                                                        // hall -> living
    { opening: [7.2, 5.5, 9.0, 5.6], type: 'opening' },                                                        // hall -> dining
    { opening: [10.4, 5.5, 13.0, 5.6], type: 'opening' },                                                      // hall -> kitchen
  ],

  windows: [
    // North wall
    { opening: [1.3, 0, 3.6, 0.25], sill: 0.75, height: 1.5 },        // primary bedroom
    { opening: [6.1, 0, 7.2, 0.25], sill: 1.55, height: 0.7 },        // ensuite, high window
    { opening: [9.2, 0, 11.1, 0.25], sill: 0.75, height: 1.5 },       // bedroom 2
    { opening: [13.5, 0, 14.6, 0.25], sill: 1.45, height: 0.75 },     // bathroom
    // West wall
    { opening: [0, 1.5, 0.25, 3.3], sill: 0.75, height: 1.5 },        // primary bedroom
    { opening: [0, 6.4, 0.25, 8.2], sill: 0.45, height: 1.9 },        // living room
    // East wall
    { opening: [16.0, 6.3, 16.25, 8.0], sill: 1.0, height: 1.2 },     // kitchen
    // South wall (terrace frontage)
    { opening: [1.0, 9.0, 4.4, 9.25], sill: 0, height: 2.4 },         // living, French window
    { opening: [7.0, 9.0, 9.8, 9.25], sill: 0, height: 2.4 },         // dining, French window
    { opening: [12.6, 9.0, 15.0, 9.25], sill: 0.95, height: 1.35 },   // kitchen
  ],

  // ---------------------------------------------------------------------------
  // Rooms: interior polygons from wall face to wall face, floor finish and card text
  // ---------------------------------------------------------------------------
  rooms: [
    { id: 'living', name: 'Living room', polygon: [[0.25, 5.6], [6.45, 5.6], [6.45, 9.0], [0.25, 9.0]],
      floor: 'wood', floorColor: '#B08054',
      text: 'Illustrative great room: a linen sofa faces wide garden glazing, with an oak floor and a terracotta-and-forest palette. Furniture and measurements are invented for this sample.' },
    { id: 'dining', name: 'Dining', polygon: [[6.45, 5.6], [10.05, 5.6], [10.05, 9.0], [6.45, 9.0]],
      floor: 'wood', floorColor: '#B08054',
      text: 'Open to the living room and kitchen under one continuous oak floor. Shown with an invented six-seat table.' },
    { id: 'kitchen', name: 'Kitchen', polygon: [[10.05, 5.6], [16.0, 5.6], [16.0, 9.0], [10.05, 9.0]],
      floor: 'terrazzo', floorColor: '#DDD3C2',
      text: 'Illustrative kitchen with an island, three stools, a stone worktop and a tall fridge. All fittings are invented.' },
    { id: 'hall', name: 'Entrance hall', polygon: [[0.25, 4.5], [16.0, 4.5], [16.0, 5.5], [0.25, 5.5]],
      floor: 'wood', floorColor: '#B08054',
      text: 'A long east–west entrance hall links the front door to every room in the house. The walkthrough starts here.' },
    { id: 'primary', name: 'Primary suite', polygon: [[0.25, 0.25], [5.2, 0.25], [5.2, 4.4], [0.25, 4.4]],
      floor: 'wood', floorColor: '#B08054',
      text: 'Illustrative primary bedroom: a king bed against the north wall, a wardrobe, a reading chair and a private door to the ensuite.' },
    { id: 'ensuite', name: 'Ensuite', polygon: [[5.3, 0.25], [8.0, 0.25], [8.0, 4.4], [5.3, 4.4]],
      floor: 'tile', floorColor: '#D8CDBD',
      text: 'Stone-toned ensuite with a bathtub under a high window, a walk-in shower and a wall-hung basin. Invented for this demo.' },
    { id: 'bed2', name: 'Bedroom 2', polygon: [[8.1, 0.25], [12.0, 0.25], [12.0, 4.4], [8.1, 4.4]],
      floor: 'wood', floorColor: '#AD7D52',
      text: 'Illustrative second bedroom with a double bed, wardrobe and a compact desk. Layout and furniture are invented.' },
    { id: 'bath', name: 'Bathroom', polygon: [[12.1, 0.25], [16.0, 0.25], [16.0, 4.4], [12.1, 4.4]],
      floor: 'tile', floorColor: '#D8CDBD',
      text: 'Illustrative family bathroom with a bathtub, separate shower, basin with mirror and a toilet. Invented for this demo.' },
    { id: 'terrace', name: 'Terrace (illustrative)', outdoor: true, polygon: [[1.5, 9.25], [14.5, 9.25], [14.5, 11.9], [1.5, 11.9]],
      floor: 'concrete', floorColor: '#C9BFAE',
      text: 'Illustrative terrace shown for atmosphere only. In this demo it is furniture placed on a slab and is not an outdoor survey.' },
  ],

  // ---------------------------------------------------------------------------
  // Furniture and fittings: centre (x, y), facing, sizes and Monograph palette colours
  // ---------------------------------------------------------------------------
  furniture: [
    // Living room
    { type: 'rug', x: 3.3, y: 7.45, width: 3.6, depth: 2.4, color: '#C7B39A' },
    { type: 'sofa', x: 3.3, y: 6.42, facing: 'south', width: 2.6, depth: 0.95, seats: 3, color: '#B7A48C', cushionColors: ['#BE7350', '#123C2F'] },
    { type: 'coffeeTable', x: 3.3, y: 7.5, width: 1.3, depth: 0.65, height: 0.4, color: '#6F4E35', finish: 'wood' },
    { type: 'armchair', x: 1.85, y: 8.25, facing: 'north', color: '#CFC3B2' },
    { type: 'armchair', x: 4.75, y: 8.25, facing: 'north', color: '#CFC3B2' },
    { type: 'lamp', x: 1.15, y: 8.45, height: 1.7, color: '#F3EAD8' },
    { type: 'bookshelf', x: 5.5, y: 5.75, facing: 'south', width: 1.1, depth: 0.3, height: 2.0, color: '#4C3A2C', finish: 'wood', shelves: 5, books: true },
    { type: 'plant', x: 6.1, y: 8.6, height: 1.35 },
    { type: 'art', x: 3.3, y: 5.63, facing: 'south', width: 1.3, height: 0.85, elevation: 1.5, variant: 0, frame: '#3B3229' },

    // Dining
    { type: 'rug', x: 8.25, y: 7.45, width: 3.0, depth: 2.1, color: '#BFB09A' },
    { type: 'table', x: 8.25, y: 7.45, width: 2.2, depth: 1.0, height: 0.75, color: '#6F4E35', finish: 'wood' },
    { type: 'chair', x: 7.5, y: 6.6, facing: 'south', color: '#4A3D32' },
    { type: 'chair', x: 8.25, y: 6.6, facing: 'south', color: '#4A3D32' },
    { type: 'chair', x: 9.0, y: 6.6, facing: 'south', color: '#4A3D32' },
    { type: 'chair', x: 7.5, y: 8.35, facing: 'north', color: '#4A3D32' },
    { type: 'chair', x: 8.25, y: 8.35, facing: 'north', color: '#4A3D32' },
    { type: 'chair', x: 9.0, y: 8.35, facing: 'north', color: '#4A3D32' },
    { type: 'sideboard', x: 9.5, y: 5.82, facing: 'south', width: 0.95, depth: 0.42, height: 0.72, color: '#6F4E35', finish: 'wood' },
    { type: 'plant', x: 6.85, y: 8.65, height: 1.2 },

    // Kitchen
    { type: 'counter', x: 14.45, y: 5.92, facing: 'south', width: 2.6, depth: 0.64, height: 0.9, color: '#E8E1D4', topColor: '#3D3A36', sink: -0.55, hob: 0.6 },
    { type: 'wallCabinet', x: 14.45, y: 5.775, facing: 'south', width: 2.4, depth: 0.34, height: 0.7, elevation: 1.5, color: '#E8E1D4' },
    { type: 'fridge', x: 15.64, y: 8.55, facing: 'west', width: 0.7, depth: 0.68, height: 1.85, color: '#D9DADB' },
    { type: 'bar', x: 11.9, y: 7.5, facing: 'south', width: 2.2, depth: 0.6, height: 1.05, color: '#D9CDBB', topColor: '#3D3A36' },
    { type: 'stool', x: 11.2, y: 8.1, facing: 'north', color: '#3D3A36' },
    { type: 'stool', x: 11.9, y: 8.1, facing: 'north', color: '#3D3A36' },
    { type: 'stool', x: 12.6, y: 8.1, facing: 'north', color: '#3D3A36' },
    { type: 'plant', x: 10.45, y: 8.6, height: 1.15 },

    // Entrance hall
    { type: 'rug', x: 7.0, y: 5.02, width: 4.0, depth: 0.6, color: '#B9A58D' },
    { type: 'art', x: 5.7, y: 4.53, facing: 'south', width: 1.1, height: 0.75, elevation: 1.55, variant: 1, frame: '#3B3229' },
    { type: 'art', x: 5.4, y: 5.47, facing: 'north', width: 1.1, height: 0.75, elevation: 1.55, variant: 2, frame: '#3B3229' },
    { type: 'art', x: 11.9, y: 4.53, facing: 'south', width: 1.2, height: 0.8, elevation: 1.55, variant: 0, frame: '#3B3229' },
    { type: 'plant', x: 15.6, y: 5.2, height: 1.25 },

    // Primary suite
    { type: 'rug', x: 2.65, y: 2.9, width: 3.2, depth: 1.7, color: '#C7B39A' },
    { type: 'bed', x: 2.65, y: 1.33, facing: 'south', width: 1.9, depth: 2.1, color: '#EFE7D9', headboard: '#5B4635' },
    { type: 'nightstand', x: 1.35, y: 0.47, facing: 'south', lamp: true, color: '#6F4E35', finish: 'wood' },
    { type: 'nightstand', x: 3.95, y: 0.47, facing: 'south', lamp: false, color: '#6F4E35', finish: 'wood' },
    { type: 'armchair', x: 1.05, y: 3.0, facing: 'east', width: 0.85, depth: 0.85, color: '#A9937A' },
    { type: 'lamp', x: 0.6, y: 2.15, height: 1.65, color: '#F3EAD8' },
    { type: 'wardrobe', x: 1.5, y: 4.1, facing: 'north', width: 2.2, depth: 0.6, height: 2.2, doors: 2, color: '#E6DDCF' },
    { type: 'plant', x: 4.6, y: 0.65, height: 1.2 },
    { type: 'art', x: 2.65, y: 0.28, facing: 'south', width: 1.5, height: 0.9, elevation: 1.6, variant: 2, frame: '#3B3229' },

    // Ensuite
    { type: 'rug', x: 6.65, y: 2.2, width: 1.2, depth: 0.6, color: '#CBB9A2' },
    { type: 'bathtub', x: 6.65, y: 0.62, facing: 'south', width: 1.6, depth: 0.7, color: '#F2EDE3' },
    { type: 'shower', x: 5.85, y: 3.93, facing: 'north', width: 0.9, depth: 0.9 },
    { type: 'washbasin', x: 7.75, y: 3.6, facing: 'west', width: 0.6, depth: 0.46, height: 0.85, color: '#E8E1D4' },
    { type: 'mirror', x: 7.985, y: 3.6, facing: 'west', width: 0.6, height: 0.8, elevation: 1.15 },
    { type: 'toilet', x: 7.655, y: 2.25, facing: 'west' },
    { type: 'plant', x: 7.65, y: 1.4, height: 1.0 },

    // Bedroom 2
    { type: 'rug', x: 10.1, y: 2.95, width: 2.2, depth: 1.8, color: '#C7B39A' },
    { type: 'bed', x: 10.2, y: 1.33, facing: 'south', width: 1.6, depth: 2.1, color: '#E9E1D3', headboard: '#6A5440' },
    { type: 'nightstand', x: 8.95, y: 0.47, facing: 'south', lamp: true, color: '#6F4E35', finish: 'wood' },
    { type: 'nightstand', x: 11.45, y: 0.47, facing: 'south', lamp: false, color: '#6F4E35', finish: 'wood' },
    { type: 'wardrobe', x: 8.42, y: 3.1, facing: 'east', width: 1.8, depth: 0.6, height: 2.2, doors: 2, color: '#DCD2C2' },
    { type: 'desk', x: 11.63, y: 3.45, facing: 'west', width: 1.4, depth: 0.7, height: 0.75, color: '#6F4E35', finish: 'wood', screens: 1 },
    { type: 'chair', x: 10.95, y: 3.45, facing: 'east', color: '#4A3D32' },
    { type: 'bookshelf', x: 9.05, y: 4.23, facing: 'north', width: 1.0, depth: 0.3, height: 1.8, color: '#4C3A2C', finish: 'wood', shelves: 4, books: true },
    { type: 'plant', x: 11.6, y: 1.1, height: 1.0 },
    { type: 'art', x: 10.2, y: 0.28, facing: 'south', width: 1.2, height: 0.8, elevation: 1.6, variant: 1, frame: '#3B3229' },

    // Bathroom
    { type: 'rug', x: 13.5, y: 2.6, width: 1.0, depth: 0.6, color: '#CBB9A2' },
    { type: 'bathtub', x: 15.05, y: 4.03, facing: 'north', width: 1.6, depth: 0.7, color: '#F2EDE3' },
    { type: 'washbasin', x: 12.65, y: 4.15, facing: 'north', width: 0.6, depth: 0.46, height: 0.85, color: '#E8E1D4' },
    { type: 'mirror', x: 12.65, y: 4.385, facing: 'north', width: 0.6, height: 0.8, elevation: 1.15 },
    { type: 'toilet', x: 15.655, y: 1.0, facing: 'west' },
    { type: 'shower', x: 12.6, y: 0.72, facing: 'south', width: 0.9, depth: 0.9 },
    { type: 'plant', x: 15.5, y: 2.2, height: 1.0 },

    // Terrace (illustrative outdoor slab)
    { type: 'armchair', x: 6.3, y: 10.5, facing: 'east', width: 0.85, depth: 0.85, color: '#CBBCA6' },
    { type: 'armchair', x: 9.7, y: 10.5, facing: 'west', width: 0.85, depth: 0.85, color: '#CBBCA6' },
    { type: 'coffeeTable', x: 8.0, y: 10.5, width: 1.4, depth: 0.7, height: 0.4, color: '#7A6A55', finish: 'wood' },
    { type: 'plant', x: 2.1, y: 9.7, height: 1.3 },
    { type: 'plant', x: 13.9, y: 9.7, height: 1.3 },
    { type: 'plant', x: 2.1, y: 11.4, height: 1.0 },
    { type: 'plant', x: 13.9, y: 11.4, height: 1.0 },
    { type: 'stool', x: 8.0, y: 11.35, facing: 'north', color: '#7A6A55', finish: 'wood' },
  ],

  pieces: artPieces,
};
