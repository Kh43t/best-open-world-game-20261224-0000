// HUD, minimap and the parchment world map. The map matches the world:
// same roads, same river, same landmarks, drawn from the same data.
import {
  WORLD, LANDMARKS, CROWN_ROAD, NORTH_ROAD, WEST_TRACK, RIVER,
} from "./world-data.js";

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.save();
  ctx.fillStyle = "rgba(24,18,40,0.72)";
  ctx.strokeStyle = "rgba(255,196,110,0.55)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function text(ctx, value, x, y, size, color, align = "left", weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillText(value, x, y);
  ctx.restore();
}

export function drawCompass(ctx, view, heading) {
  const cx = view.w / 2; const cy = 34;
  panel(ctx, cx - 210, 12, 420, 44, 22);
  const points = [["N", 0], ["NE", 45], ["E", 90], ["SE", 135], ["S", 180], ["SW", 225], ["W", 270], ["NW", 315]];
  for (const [label, deg] of points) {
    let rel = ((deg - heading + 540) % 360) - 180;
    if (Math.abs(rel) > 82) continue;
    const x = cx + rel * 2.35;
    const major = label.length === 1;
    text(ctx, label, x, cy, major ? 19 : 13, label === "N" ? "#ffb35c" : "#e9ddc4", "center", 700);
    ctx.fillStyle = "rgba(255,220,170,0.7)";
    ctx.fillRect(x - 1, cy + 13, 2, major ? 7 : 4);
  }
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(cx - 7, 14); ctx.lineTo(cx + 7, 14); ctx.lineTo(cx, 25);
  ctx.closePath(); ctx.fill();
}

export function drawQuestTracker(ctx, view, state) {
  const quest = state.quest;
  const x = 18; const y = 18; const w = 372;
  panel(ctx, x, y, w, quest ? 104 : 78);
  text(ctx, "✦ LANTERNVALE", x + 18, y + 24, 15, "#ffb35c", "left", 700);
  if (quest) {
    text(ctx, quest.title, x + 18, y + 50, 22, "#fff3da", "left", 700);
    wrapText(ctx, quest.text, x + 18, y + 76, w - 36, 16, "#e5d7ba");
    if (state.questDistance !== null && state.questDistance !== undefined) {
      text(ctx, `${Math.round(state.questDistance)} paces`, x + w - 16, y + 24, 15, "#ffd166", "right", 700);
    }
  } else {
    text(ctx, "The Crown Road burns bright again.", x + 18, y + 52, 17, "#fff3da");
  }
  // Progress pips for the six chapters.
  for (let i = 0; i < 6; i += 1) {
    const px = x + w - 118 + i * 18;
    ctx.beginPath(); ctx.arc(px, y + (quest ? 92 : 66), 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i < state.questIndex ? "#ffd166" : i === state.questIndex ? "#ff9a3c" : "rgba(255,240,210,0.28)";
    ctx.fill();
  }
}

function wrapText(ctx, value, x, y, maxWidth, size, color) {
  ctx.save();
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = value.split(" ");
  let line = ""; let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, ly, size, color);
      line = word; ly += size + 4;
    } else line = trial;
  }
  if (line) text(ctx, line, x, ly, size, color);
  ctx.restore();
  return ly;
}

export function drawStatusBars(ctx, view, state) {
  const x = 18; const y = view.h - 96;
  panel(ctx, x, y, 300, 78);
  // Lantern flame = stamina, hearts = courage, shards and coins counted.
  text(ctx, "♥♥♥", x + 16, y + 22, 20, "#ff7d9c", "left", 700);
  text(ctx, `◆ ${state.shards}/5`, x + 108, y + 22, 18, "#ffd166", "left", 700);
  text(ctx, `● ${state.coins}`, x + 196, y + 22, 18, "#ffe9a8", "left", 700);
  ctx.fillStyle = "rgba(255,240,210,0.18)";
  ctx.beginPath(); ctx.roundRect(x + 16, y + 42, 268, 13, 7); ctx.fill();
  const staminaGrad = ctx.createLinearGradient(x + 16, 0, x + 284, 0);
  staminaGrad.addColorStop(0, "#ff9a3c"); staminaGrad.addColorStop(1, "#ffd166");
  ctx.fillStyle = staminaGrad;
  ctx.beginPath();
  ctx.roundRect(x + 16, y + 42, Math.max(10, 268 * state.stamina), 13, 7);
  ctx.fill();
  text(ctx, state.riding ? "EMBER-WAGON · E to hop off" : "LANTERN FLAME", x + 16, y + 68, 11.5, "#cdbce8", "left", 700);
}

function mapPoint(rect, wx, wy) {
  return [
    rect.x + (wx / WORLD.width) * rect.w,
    rect.y + (wy / WORLD.height) * rect.h,
  ];
}

function drawMapBase(ctx, rect, detailed) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, detailed ? 18 : 14);
  ctx.clip();
  const land = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  land.addColorStop(0, "#cfe3c0"); land.addColorStop(0.55, "#9cc47e"); land.addColorStop(1, "#7fb069");
  ctx.fillStyle = land;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  const blob = (wx, wy, rx, ry, color) => {
    const [cx, cy] = mapPoint(rect, wx, wy);
    ctx.beginPath();
    ctx.ellipse(cx, cy, (rx / WORLD.width) * rect.w, (ry / WORLD.height) * rect.h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  };
  blob(4250, 420, 1150, 480, "rgba(238,243,246,0.85)");
  blob(4700, 1500, 600, 700, "rgba(232,203,141,0.75)");
  blob(760, 1650, 820, 820, "rgba(93,143,82,0.55)");
  blob(700, 420, 560, 400, "rgba(138,116,104,0.70)");
  blob(520, 2920, 380, 260, "rgba(95,168,196,0.85)");
  // Sea corner.
  ctx.beginPath();
  [[3560, 3800], [3980, 3260], [4520, 3180], [5200, 3300], [5200, 3800]].forEach(([wx, wy], i) => {
    const [px, py] = mapPoint(rect, wx, wy);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.fillStyle = "#3f8fae"; ctx.fill();
  const route = (points, width, style, dash) => {
    ctx.beginPath();
    points.forEach(([wx, wy], i) => {
      const [px, py] = mapPoint(rect, wx, wy);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  };
  route(RIVER, detailed ? 9 : 5, "#4da3c4");
  for (const road of [WEST_TRACK, NORTH_ROAD, CROWN_ROAD]) {
    route(road, detailed ? 7 : 4, "#b98a52");
    route(road, detailed ? 4.4 : 2.4, "#e3c284");
  }
  ctx.restore();
}

function drawMapMarkers(ctx, rect, state, detailed, time) {
  for (const place of LANDMARKS) {
    const [px, py] = mapPoint(rect, place.x, place.y);
    ctx.beginPath(); ctx.arc(px, py, detailed ? 11 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(38,28,52,0.88)"; ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = detailed ? 2 : 1.3; ctx.stroke();
    text(ctx, place.icon, px, py + 0.5, detailed ? 13 : 8.5, "#ffe9c4", "center", 700);
    if (detailed) {
      text(ctx, place.name, px, py + 24, 14.5, "#2e2440", "center", 700);
    }
  }
  for (const beacon of state.beacons) {
    const [px, py] = mapPoint(rect, beacon.x, beacon.y);
    ctx.beginPath(); ctx.arc(px, py, detailed ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = beacon.lit ? "#ffb35c" : "#8d99a6"; ctx.fill();
    ctx.strokeStyle = "#fff3da"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  state.shardsLeft.forEach((shard) => {
    const [px, py] = mapPoint(rect, shard.x, shard.y);
    ctx.save();
    ctx.translate(px, py); ctx.rotate(Math.PI / 4);
    const s = detailed ? 6.5 : 4.4;
    ctx.fillStyle = "#ffd166"; ctx.fillRect(-s / 1.4, -s / 1.4, s * 1.4, s * 1.4);
    ctx.restore();
  });
  // Quest route: a dotted golden thread from hero to objective.
  if (state.questTarget) {
    const [hx, hy] = mapPoint(rect, state.hero.x, state.hero.y);
    const [tx, ty] = mapPoint(rect, state.questTarget.x, state.questTarget.y);
    ctx.save();
    ctx.strokeStyle = "#ff8c42"; ctx.lineWidth = detailed ? 3.4 : 2.2;
    ctx.setLineDash([2, detailed ? 11 : 7]); ctx.lineCap = "round";
    ctx.lineDashOffset = -time * 26;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 1 + Math.sin(time * 4) * 0.22;
    ctx.beginPath(); ctx.arc(tx, ty, (detailed ? 13 : 8) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "#ff8c42"; ctx.lineWidth = 2.6; ctx.stroke();
    text(ctx, "✦", tx, ty, detailed ? 19 : 13, "#ff8c42", "center", 700);
    ctx.restore();
  }
  // The hero arrow, turned to the facing.
  const [hx, hy] = mapPoint(rect, state.hero.x, state.hero.y);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(Math.atan2(state.hero.vy, state.hero.vx) + Math.PI / 2);
  const s = detailed ? 13 : 9;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, s * 0.8); ctx.lineTo(0, s * 0.38); ctx.lineTo(-s * 0.72, s * 0.8);
  ctx.closePath();
  ctx.fillStyle = "#fff3da"; ctx.fill();
  ctx.strokeStyle = "#c94f6d"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  const [wx2, wy2] = mapPoint(rect, state.wagon.x, state.wagon.y);
  text(ctx, "♞", wx2, wy2, detailed ? 17 : 12, "#5d3a1a", "center", 700);
}

export function drawMinimap(ctx, view, state, time) {
  const w = 252; const h = 184;
  const rect = { x: view.w - w - 18, y: 18, w, h };
  panel(ctx, rect.x - 7, rect.y - 7, w + 14, h + 42, 18);
  drawMapBase(ctx, rect, false);
  ctx.save();
  ctx.strokeStyle = "rgba(255,220,170,0.75)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(rect.x, rect.y, w, h, 14); ctx.stroke();
  ctx.restore();
  drawMapMarkers(ctx, rect, state, false, time);
  text(ctx, `◈ ${state.regionName}`, rect.x + 4, rect.y + h + 18, 15, "#ffe9c4", "left", 700);
  text(ctx, "M · MAP", rect.x + w - 4, rect.y + h + 18, 12.5, "#cdbce8", "right", 700);
}

export function drawFullMap(ctx, view, state, time) {
  ctx.fillStyle = "rgba(16,12,30,0.66)";
  ctx.fillRect(0, 0, view.w, view.h);
  const rect = { x: 150, y: 74, w: view.w - 300, h: view.h - 168 };
  // Parchment sheet with a burnt-gold edge.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#f3e5c3";
  ctx.beginPath(); ctx.roundRect(rect.x - 22, rect.y - 22, rect.w + 44, rect.h + 76, 22); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#b98a52"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(rect.x - 22, rect.y - 22, rect.w + 44, rect.h + 76, 22); ctx.stroke();
  drawMapBase(ctx, rect, true);
  ctx.save();
  ctx.strokeStyle = "rgba(90,62,34,0.65)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 18); ctx.stroke();
  ctx.restore();
  drawMapMarkers(ctx, rect, state, true, time);
  text(ctx, "✦  THE VALE OF LANTERNVALE  ✦", view.w / 2, rect.y - 2, 25, "#4a3421", "center", 700);
  const questLine = state.quest
    ? `${state.quest.title} — ${state.quest.text}`
    : "The Crown Road burns bright again.";
  text(ctx, questLine, view.w / 2, rect.y + rect.h + 34, 17, "#5d4426", "center", 700);
  // Compass rose in the corner of the sheet.
  const rx = rect.x + rect.w - 46; const ry = rect.y + 52;
  ctx.save();
  ctx.translate(rx, ry);
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, i % 2 ? -24 : -38); ctx.lineTo(6, 0); ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "#c9a86a" : "#8a5a2b"; ctx.fill();
  }
  ctx.restore();
  text(ctx, "N", rx, ry - 52, 17, "#4a3421", "center", 700);
}

export function drawDialogue(ctx, view, dialogue) {
  if (!dialogue) return;
  const w = 760; const h = 118;
  const x = (view.w - w) / 2; const y = view.h - h - 26;
  panel(ctx, x, y, w, h, 18);
  ctx.beginPath(); ctx.arc(x + 52, y + 52, 34, 0, Math.PI * 2);
  ctx.fillStyle = dialogue.hue || "#c94f6d"; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, dialogue.name.charAt(0), x + 52, y + 54, 30, "#fff3da", "center", 700);
  text(ctx, dialogue.name, x + 104, y + 30, 21, "#ffd166", "left", 700);
  text(ctx, dialogue.role, x + 104 + dialogue.name.length * 11.4 + 12, y + 31, 14, "#cdbce8", "left", 600);
  wrapText(ctx, `“${dialogue.line}”`, x + 104, y + 62, w - 132, 18, "#fff3da");
  text(ctx, "E · continue", x + w - 18, y + h - 18, 13, "#cdbce8", "right", 700);
}

export function drawPrompt(ctx, view, prompt) {
  if (!prompt) return;
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(prompt).width + 52;
  const x = (view.w - w) / 2; const y = view.h - 168;
  panel(ctx, x, y, w, 42, 21);
  text(ctx, prompt, view.w / 2, y + 22, 17, "#fff3da", "center", 700);
}

export function drawToast(ctx, view, toast, time) {
  if (!toast) return;
  const age = time - toast.at;
  if (age > 4.2) return;
  const alpha = age < 0.3 ? age / 0.3 : age > 3.5 ? (4.2 - age) / 0.7 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "700 21px Georgia, serif";
  const w = Math.max(380, ctx.measureText(toast.text).width + 90);
  const x = (view.w - w) / 2; const y = 92;
  panel(ctx, x, y, w, 56, 16);
  text(ctx, toast.title, view.w / 2, y + 19, 13, "#ffb35c", "center", 700);
  text(ctx, toast.text, view.w / 2, y + 40, 20, "#fff3da", "center", 700);
  ctx.restore();
}

export function drawTitleScreen(ctx, view, time) {
  const shade = ctx.createLinearGradient(0, 0, 0, view.h);
  shade.addColorStop(0, "rgba(20,14,40,0.30)");
  shade.addColorStop(0.55, "rgba(20,14,40,0.06)");
  shade.addColorStop(1, "rgba(16,10,32,0.72)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, view.w, view.h);
  const cx = view.w / 2;
  text(ctx, "✦  A  N  O  P  E  N  -  W  O  R  L  D  A  D  V  E  N  T  U  R  E  ✦", cx, 118, 16, "#ffd9a0", "center", 700);
  ctx.save();
  ctx.font = "700 96px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(60,20,60,0.85)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
  const titleGrad = ctx.createLinearGradient(0, 140, 0, 235);
  titleGrad.addColorStop(0, "#fff6dc"); titleGrad.addColorStop(0.55, "#ffd166"); titleGrad.addColorStop(1, "#e8930c");
  ctx.fillStyle = titleGrad;
  ctx.fillText("LANTERNVALE", cx, 188);
  ctx.restore();
  text(ctx, "— The Sunken Crown Road —", cx, 252, 27, "#ffe9c4", "center", 600);
  text(ctx, "Cross a living vale on foot or by ember-wagon. Relight the Crown Road.", cx, 296, 19, "#f3e5c3", "center", 600);
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, cx - 215, 520, 430, 62, 31);
  text(ctx, "▶  PRESS ENTER OR CLICK TO WALK THE ROAD", cx, 552, 18, "#fff3da", "center", 700);
  ctx.restore();
  text(ctx, "WASD move · Shift sprint · E talk / ride / light · M map · Space lantern pulse · H help", cx, 622, 16, "#e5d7ba", "center", 600);
  text(ctx, "6 quests · 12 landmarks · 8 residents · 1 wagon · a whole vale to cross", cx, 652, 15, "#cdbce8", "center", 600);
}

export function drawHelpOverlay(ctx, view) {
  ctx.fillStyle = "rgba(16,12,30,0.72)";
  ctx.fillRect(0, 0, view.w, view.h);
  const w = 640; const h = 452;
  const x = (view.w - w) / 2; const y = (view.h - h) / 2;
  panel(ctx, x, y, w, h, 20);
  text(ctx, "How to walk the Crown Road", view.w / 2, y + 44, 27, "#ffd166", "center", 700);
  const rows = [
    ["W A S D / arrows", "Walk the vale (mouse click sets a waypoint)"],
    ["Shift", "Sprint — watch your lantern flame"],
    ["E", "Talk · ride the wagon · light a beacon"],
    ["M / Tab", "Open the parchment map of Lanternvale"],
    ["Space", "Lantern pulse — reveals shards nearby"],
    ["1 – 6", "Fast-travel to a lit landmark (once discovered)"],
    ["H / Esc", "Help · pause"],
  ];
  rows.forEach(([key, what], i) => {
    text(ctx, key, x + 56, y + 102 + i * 42, 18, "#ffb35c", "left", 700);
    text(ctx, what, x + 252, y + 102 + i * 42, 17, "#fff3da", "left", 600);
  });
  text(ctx, "Follow the golden thread on the map. The vale is yours to cross.", view.w / 2, y + h - 34, 16, "#cdbce8", "center", 600);
}

export function drawVictoryScreen(ctx, view, state, time) {
  const shade = ctx.createLinearGradient(0, 0, 0, view.h);
  shade.addColorStop(0, "rgba(26,16,48,0.42)");
  shade.addColorStop(1, "rgba(16,10,32,0.80)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, view.w, view.h);
  const cx = view.w / 2;
  // Confetti sparks drift over the shrine.
  for (let i = 0; i < 90; i += 1) {
    const px = ((i * 149.3 + time * (18 + (i % 5) * 7)) % view.w);
    const py = ((i * 83.7 + time * 42) % view.h);
    ctx.fillStyle = ["#ffd166", "#ff8fab", "#8ce8c8", "#a8c8ff"][i % 4];
    ctx.save();
    ctx.translate(px, py); ctx.rotate(time * 2 + i);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  text(ctx, "♛", cx, 150, 74, "#ffd166", "center", 700);
  text(ctx, "THE CROWN IS RAISED", cx, 228, 52, "#fff3da", "center", 700);
  text(ctx, "Every lantern on the Crown Road burns again, from Emberwick to Saltmere.", cx, 278, 20, "#f3e5c3", "center", 600);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  const stats = [
    ["Quests complete", "6 / 6"],
    ["Sun shards", `${state.shards} / 5`],
    ["Beacons lit", `${state.beaconsLit} / 3`],
    ["Coins gathered", `${state.coins}`],
    ["Road time", `${mins}:${String(secs).padStart(2, "0")}`],
  ];
  panel(ctx, cx - 250, 318, 500, 196, 18);
  stats.forEach(([label, value], i) => {
    text(ctx, label, cx - 208, 352 + i * 36, 18, "#e5d7ba", "left", 600);
    text(ctx, value, cx + 208, 352 + i * 36, 19, "#ffd166", "right", 700);
  });
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.2);
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, "ENTER — keep wandering the vale    ·    R — walk the road anew", cx, 566, 18, "#fff3da", "center", 700);
  ctx.restore();
}

export function drawWeatherAndNight(ctx, view, state, time) {
  if (state.night > 0.03) {
    ctx.fillStyle = `rgba(18,20,58,${state.night * 0.34})`;
    ctx.fillRect(0, 0, view.w, view.h);
    // The hero's lantern cuts a warm pool through the dark.
    const hx = state.heroScreen.x; const hy = state.heroScreen.y - 70;
    const pool = ctx.createRadialGradient(hx, hy, 10, hx, hy, 330);
    pool.addColorStop(0, `rgba(255,196,110,${state.night * 0.34})`);
    pool.addColorStop(1, "rgba(255,170,80,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(hx - 340, hy - 340, 680, 680);
  }
  if (state.rain > 0.03) {
    ctx.save();
    ctx.strokeStyle = `rgba(190,220,245,${0.5 * state.rain})`;
    ctx.lineWidth = 1.6; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 170; i += 1) {
      const rx = ((i * 211.7 + time * 260) % (view.w + 120)) - 60;
      const ry = ((i * 137.3 + time * 620) % (view.h + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 21);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(70,90,130,${0.16 * state.rain})`;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
  // Soft vignette keeps the eye on the road.
  const vignette = ctx.createRadialGradient(
    view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95,
  );
  vignette.addColorStop(0, "rgba(20,12,36,0)");
  vignette.addColorStop(1, "rgba(20,12,36,0.30)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, view.w, view.h);
}

export function drawObjectiveBeacon(ctx, sx, sy, time, label) {
  const bob = Math.sin(time * 3) * 8;
  const pillar = ctx.createLinearGradient(0, sy, 0, sy - 340);
  pillar.addColorStop(0, "rgba(255,180,80,0.55)");
  pillar.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = pillar;
  ctx.fillRect(sx - 5, sy - 340, 10, 340);
  ctx.save();
  ctx.translate(sx, sy - 118 + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(-13, -13, 26, 26);
  ctx.strokeStyle = "#fff3da"; ctx.lineWidth = 2.6;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  if (label) {
    ctx.font = "700 15px Georgia, serif";
    const w = ctx.measureText(label).width + 24;
    panel(ctx, sx - w / 2, sy - 176 + bob, w, 30, 15);
    text(ctx, label, sx, sy - 160 + bob, 15, "#ffe9c4", "center", 700);
  }
}

export function drawEdgeArrow(ctx, view, angle, label) {
  const cx = view.w / 2; const cy = view.h / 2;
  const ex = cx + Math.cos(angle) * (view.w * 0.40);
  const ey = cy + Math.sin(angle) * (view.h * 0.36);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-12, -14); ctx.lineTo(-5, 0); ctx.lineTo(-12, 14);
  ctx.closePath();
  ctx.fillStyle = "#ffb35c"; ctx.fill();
  ctx.strokeStyle = "#fff3da"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();
  if (label) text(ctx, label, ex, ey + 34, 14, "#ffe9c4", "center", 700);
}
