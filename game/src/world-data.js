// LANTERNVALE world data: one hand-placed valley, 5200 x 3800 paces.
// Every landmark, road, resident and quest target lives here so the
// renderer, the minimap and the full map all read the same truth.

export const WORLD = { width: 5200, height: 3800, name: "Lanternvale" };

export const LANDMARKS = [
  { id: "village",  name: "Emberwick Village", x: 1150, y: 2350, icon: "⌂", kind: "village" },
  { id: "castle",   name: "Crownspire Castle", x: 2550, y: 620,  icon: "♜", kind: "castle" },
  { id: "windmill", name: "Galeheart Windmill", x: 3050, y: 1750, icon: "✣", kind: "windmill" },
  { id: "harbor",   name: "Saltmere Harbor",   x: 4250, y: 2950, icon: "⚓", kind: "harbor" },
  { id: "lighthouse", name: "Widow's Lantern", x: 4780, y: 2380, icon: "♖", kind: "lighthouse" },
  { id: "stones",   name: "The Listening Stones", x: 760, y: 1080, icon: "◆", kind: "stones" },
  { id: "shrine",   name: "Sunken Crown Shrine", x: 3980, y: 760, icon: "♛", kind: "shrine" },
  { id: "observatory", name: "Starfall Observatory", x: 1620, y: 560, icon: "☾", kind: "observatory" },
  { id: "bridge",   name: "Mistral Bridge",    x: 3380, y: 2620, icon: "═", kind: "bridge" },
  { id: "market",   name: "Crossroads Market", x: 2280, y: 2380, icon: "✦", kind: "market" },
  { id: "volcano",  name: "Mount Cindervault", x: 700,  y: 420,  icon: "▲", kind: "volcano" },
  { id: "falls",    name: "Veilwater Falls",   x: 1980, y: 1180, icon: "≋", kind: "falls" },
];

// The Crown Road: the one route that crosses the whole vale.
export const CROWN_ROAD = [
  [1150, 2350], [1650, 2420], [2280, 2380], [2820, 2180], [3050, 1750],
  [3220, 2150], [3380, 2620], [3820, 2820], [4250, 2950], [4620, 2680], [4780, 2380],
];
export const NORTH_ROAD = [
  [2280, 2380], [2380, 1850], [2480, 1200], [2550, 700],
  [3200, 680], [3980, 760],
];
export const WEST_TRACK = [
  [1150, 2350], [980, 1800], [760, 1120], [1050, 760], [1620, 560], [2150, 600], [2550, 620],
];

// The river Serein, from the falls to the sea.
export const RIVER = [
  [1980, 1180], [2250, 1520], [2580, 1900], [3050, 2280], [3380, 2620],
  [3780, 3000], [4200, 3300], [4700, 3520], [5200, 3620],
];

export const RESIDENTS = [
  { name: "Elder Marigold", role: "Village elder", x: 1240, y: 2280, hue: "#c94f6d",
    line: "The Crown Road went dark, child. Relight it, and the vale remembers its name." },
  { name: "Bram the Carter", role: "Wagon master", x: 1420, y: 2480, hue: "#3e7cb1",
    line: "Take my ember-wagon. She crosses the vale faster than any two feet." },
  { name: "Sister Wren", role: "Beacon keeper", x: 2980, y: 1660, hue: "#7d5ba6",
    line: "Three beacons, three old promises. Light them and the mist lifts." },
  { name: "Captain Yara", role: "Harbor captain", x: 4180, y: 2880, hue: "#2a9d8f",
    line: "Saltmere trades with every shore the lanterns can reach. Keep them burning." },
  { name: "Old Fenwick", role: "Stone listener", x: 820, y: 1160, hue: "#8a7b4f",
    line: "The stones hum when a sun shard is near. Listen with your feet." },
  { name: "Pell the Astronomer", role: "Observatory keeper", x: 1680, y: 640, hue: "#4361ee",
    line: "I charted the crown's fall. It sleeps where the river bends north." },
  { name: "Moss & Mabel", role: "Market twins", x: 2340, y: 2320, hue: "#e07a2f",
    line: "Shards, maps, hot cider! Everything a road-walker needs, half price twice." },
  { name: "The Ferryman", role: "Mistral Bridge toll", x: 3320, y: 2540, hue: "#5a6b7a",
    line: "No toll on the Crown Road. Not while someone still walks it lit." },
];

export const SUN_SHARDS = [
  { x: 860, y: 1980 }, { x: 1760, y: 2050 }, { x: 2620, y: 1580 },
  { x: 3560, y: 1980 }, { x: 4480, y: 1560 },
];

export const BEACONS = [
  { name: "Galeheart Beacon", x: 3180, y: 1620 },
  { name: "Mistral Beacon", x: 3520, y: 2480 },
  { name: "Widow's Beacon", x: 4660, y: 2240 },
];

// The quest chain that pulls the player across the whole map.
export const QUESTS = [
  { id: "elder", title: "The Darkened Road",
    text: "Speak with Elder Marigold in Emberwick Village",
    target: { x: 1240, y: 2280, label: "Elder Marigold" } },
  { id: "shards", title: "Five Fallen Suns",
    text: "Gather the 5 sun shards scattered across the vale",
    target: null },
  { id: "wagon", title: "Wheels of Ember",
    text: "Ride Bram's ember-wagon to Galeheart Windmill",
    target: { x: 3050, y: 1750, label: "Galeheart Windmill" } },
  { id: "beacons", title: "Three Old Promises",
    text: "Light the 3 road beacons (stand close, press E)",
    target: null },
  { id: "harbor", title: "Salt and Lanterns",
    text: "Cross Mistral Bridge and reach Saltmere Harbor",
    target: { x: 4250, y: 2950, label: "Saltmere Harbor" } },
  { id: "crown", title: "The Sunken Crown",
    text: "Climb to the Sunken Crown Shrine and raise the crown",
    target: { x: 3980, y: 760, label: "Sunken Crown Shrine" } },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id);
}

export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Deterministic scatter so every visit grows the same forest.
export function seededScatter(count, seed, area) {
  const points = [];
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    points.push({
      x: area.x + next() * area.w,
      y: area.y + next() * area.h,
      s: 0.7 + next() * 0.8,
      v: next(),
    });
  }
  return points;
}

export const FORESTS = [
  ...seededScatter(150, 1103, { x: 120, y: 900, w: 1500, h: 1500 }),
  ...seededScatter(110, 2207, { x: 2600, y: 900, w: 1300, h: 900 }),
  ...seededScatter(70, 3301, { x: 300, y: 2600, w: 1600, h: 1000 }),
  ...seededScatter(60, 4409, { x: 3900, y: 1100, w: 1100, h: 900 }),
];
export const PINES = seededScatter(90, 5511, { x: 3300, y: 180, w: 1700, h: 800 });
export const FLOWERS = seededScatter(260, 6613, { x: 200, y: 1300, w: 4600, h: 2200 });
export const ROCKS = seededScatter(80, 7717, { x: 150, y: 250, w: 4900, h: 3300 });
export const HOUSES = [
  { x: 1020, y: 2260, c: "#e8dcc3", roof: "#b5523c" }, { x: 1180, y: 2180, c: "#f2e6cf", roof: "#8c4a6e" },
  { x: 1320, y: 2320, c: "#e6d3ae", roof: "#3e7cb1" }, { x: 1080, y: 2480, c: "#f0dfc0", roof: "#c96f2e" },
  { x: 1280, y: 2560, c: "#e8dcc3", roof: "#7a9e43" }, { x: 940, y: 2400, c: "#f2e6cf", roof: "#b5523c" },
  { x: 4080, y: 2820, c: "#dfe9ec", roof: "#2a6f7a" }, { x: 4360, y: 2840, c: "#e8dcc3", roof: "#b5523c" },
  { x: 4200, y: 3080, c: "#f2e6cf", roof: "#3e7cb1" }, { x: 4460, y: 3060, c: "#e6d3ae", roof: "#8c4a6e" },
  { x: 2200, y: 2260, c: "#f0dfc0", roof: "#c96f2e" }, { x: 2400, y: 2480, c: "#e8dcc3", roof: "#7a9e43" },
];
