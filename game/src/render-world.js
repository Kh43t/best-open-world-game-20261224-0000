// Painterly oblique renderer: a tilted valley floor under a living sky,
// so the horizon, the landmarks and the road ahead always pull forward.
import {
  WORLD, LANDMARKS, CROWN_ROAD, NORTH_ROAD, WEST_TRACK, RIVER,
  FORESTS, PINES, FLOWERS, ROCKS, HOUSES,
} from "./world-data.js";

export function makeProjector(view, camera) {
  const scale = view.w / 1480;
  const horizon = view.h * 0.545;
  // Logistic ground plane: far north compresses toward the horizon,
  // near south opens up — roads converge, landmarks pull you forward.
  const groundT = (wy) => 1 / (1 + Math.exp(-((wy - camera.y) - 373) / 526));
  return {
    scale,
    horizon,
    groundT,
    x(wx, wy) {
      const wyRef = wy === undefined ? camera.y : wy;
      const converge = 0.52 + groundT(wyRef) * 0.62;
      return view.w / 2 + (wx - camera.x) * scale * converge;
    },
    y(wy) { return horizon + groundT(wy) * (view.h - horizon) * 1.04; },
    depth(wy) { return 0.48 + groundT(wy) * 1.02; },
    onScreen(wx, wy, pad = 260) {
      const sx = this.x(wx, wy); const sy = this.y(wy);
      return sx > -pad && sx < view.w + pad && sy > horizon - pad && sy < view.h + pad;
    },
  };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return [0, 1, 2].map((i) => Math.round(lerp(c1[i], c2[i], t)));
}
function rgb(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// dayPhase 0 = dawn, 0.5 = noon, 1 = deep night (wraps).
export function skyPalette(dayPhase) {
  const stops = [
    { at: 0.00, top: [70, 62, 120], mid: [232, 140, 110], low: [255, 205, 140], sun: [255, 190, 110] },
    { at: 0.22, top: [74, 144, 210], mid: [150, 200, 235], low: [225, 242, 245], sun: [255, 240, 190] },
    { at: 0.50, top: [62, 138, 205], mid: [140, 198, 232], low: [220, 240, 238], sun: [255, 246, 205] },
    { at: 0.72, top: [86, 70, 140], mid: [238, 138, 96], low: [255, 196, 120], sun: [255, 168, 84] },
    { at: 0.86, top: [26, 28, 66], mid: [74, 62, 120], low: [150, 96, 110], sun: [240, 240, 255] },
    { at: 1.00, top: [70, 62, 120], mid: [232, 140, 110], low: [255, 205, 140], sun: [255, 190, 110] },
  ];
  let a = stops[0]; let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (dayPhase >= stops[i].at && dayPhase <= stops[i + 1].at) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = (dayPhase - a.at) / Math.max(0.0001, b.at - a.at);
  return {
    top: mixColor(a.top, b.top, t), mid: mixColor(a.mid, b.mid, t),
    low: mixColor(a.low, b.low, t), sun: mixColor(a.sun, b.sun, t),
    night: dayPhase > 0.80 && dayPhase < 0.97 ? 1 : dayPhase > 0.74 ? (dayPhase - 0.74) / 0.06 : 0,
  };
}

export function drawSky(ctx, view, camera, time, dayPhase) {
  const pal = skyPalette(dayPhase);
  const grad = ctx.createLinearGradient(0, 0, 0, view.h * 0.62);
  grad.addColorStop(0, rgb(pal.top));
  grad.addColorStop(0.55, rgb(pal.mid));
  grad.addColorStop(1, rgb(pal.low));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  // Stars fade in with the night.
  if (pal.night > 0.05) {
    ctx.fillStyle = `rgba(255,250,230,${0.85 * pal.night})`;
    for (let i = 0; i < 130; i += 1) {
      const sx = ((i * 173.3) % view.w);
      const sy = ((i * 97.7) % (view.h * 0.42));
      const tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
      ctx.globalAlpha = pal.night * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun (or moon) travels the sky with the day.
  const sunT = dayPhase < 0.8 ? dayPhase / 0.8 : (dayPhase - 0.8) / 0.2;
  const sunX = lerp(view.w * 0.10, view.w * 0.90, sunT);
  const sunY = view.h * 0.46 - Math.sin(sunT * Math.PI) * view.h * 0.34;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, rgb(pal.sun, 0.95));
  glow.addColorStop(0.18, rgb(pal.sun, 0.45));
  glow.addColorStop(1, rgb(pal.sun, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath(); ctx.arc(sunX, sunY, pal.night > 0.5 ? 24 : 34, 0, Math.PI * 2);
  ctx.fillStyle = rgb(pal.sun); ctx.fill();
  if (pal.night > 0.5) {
    ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 20, 0, Math.PI * 2);
    ctx.fillStyle = rgb(pal.top); ctx.fill();
  }

  drawCloudBand(ctx, view, camera, time, pal);
  drawFarMountains(ctx, view, camera, pal);
  return pal;
}

function drawCloudBand(ctx, view, camera, time, pal) {
  ctx.save();
  for (let i = 0; i < 9; i += 1) {
    const drift = (time * (4 + i)) % (view.w + 420);
    const cx = ((i * 311 - camera.x * 0.06 + drift) % (view.w + 420)) - 210;
    const cy = 42 + (i % 4) * 44 + Math.sin(time * 0.3 + i) * 4;
    const s = 0.7 + (i % 3) * 0.35;
    ctx.fillStyle = rgb(mixColor([255, 255, 255], pal.mid, 0.35), 0.82);
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * 1.5 * s, r * 0.62 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFarMountains(ctx, view, camera, pal) {
  const horizon = view.h * 0.545;
  const layers = [
    { par: 0.045, base: horizon, amp: 150, color: mixColor(pal.top, [90, 96, 150], 0.55), seed: 7 },
    { par: 0.09, base: horizon + 16, amp: 108, color: mixColor(pal.mid, [70, 92, 110], 0.6), seed: 19 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(-40, view.h);
    for (let sx = -40; sx <= view.w + 40; sx += 36) {
      const wx = sx + camera.x * layer.par;
      const peak = Math.abs(Math.sin(wx * 0.004 + layer.seed)) * layer.amp
        + Math.sin(wx * 0.011 + layer.seed * 2) * 22;
      ctx.lineTo(sx, layer.base - peak);
    }
    ctx.lineTo(view.w + 40, view.h);
    ctx.closePath();
    ctx.fillStyle = rgb(layer.color, 0.92);
    ctx.fill();
    // Snow caps on the tallest silhouettes.
    ctx.fillStyle = "rgba(255,252,246,0.85)";
    for (let sx = -40; sx <= view.w + 40; sx += 36) {
      const wx = sx + camera.x * layer.par;
      const peak = Math.abs(Math.sin(wx * 0.004 + layer.seed)) * layer.amp
        + Math.sin(wx * 0.011 + layer.seed * 2) * 22;
      if (peak > layer.amp * 0.82) {
        const py = layer.base - peak;
        ctx.beginPath();
        ctx.moveTo(sx - 13, py + 15); ctx.lineTo(sx, py); ctx.lineTo(sx + 13, py + 15);
        ctx.lineTo(sx + 4, py + 10); ctx.lineTo(sx, py + 15); ctx.lineTo(sx - 5, py + 10);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

function groundBlob(ctx, proj, cx, cy, rx, ry, color) {
  ctx.beginPath();
  const ryPx = Math.max(8, (proj.y(cy + ry) - proj.y(cy - ry)) / 2);
  ctx.ellipse(proj.x(cx, cy), proj.y(cy), rx * proj.scale * 0.82, ryPx, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawGround(ctx, view, proj, time, pal) {
  const horizon = view.h * 0.545;
  const meadow = ctx.createLinearGradient(0, horizon, 0, view.h);
  meadow.addColorStop(0, rgb(mixColor([126, 184, 92], pal.low, 0.28)));
  meadow.addColorStop(0.5, "#6fae57");
  meadow.addColorStop(1, "#4e8a44");
  ctx.fillStyle = meadow;
  ctx.fillRect(0, horizon, view.w, view.h - horizon);
  // Biomes live on the valley floor only, never over the sky.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizon, view.w, view.h - horizon);
  ctx.clip();
  groundBlob(ctx, proj, 4250, 420, 1500, 620, "rgba(233,238,242,0.92)");
  groundBlob(ctx, proj, 4700, 1500, 780, 900, "rgba(227,192,126,0.85)");
  groundBlob(ctx, proj, 760, 1650, 1050, 1050, "rgba(76,125,70,0.55)");
  groundBlob(ctx, proj, 2900, 1300, 1150, 760, "rgba(127,180,94,0.55)");
  groundBlob(ctx, proj, 1500, 3200, 1700, 720, "rgba(134,185,95,0.55)");
  groundBlob(ctx, proj, 700, 420, 720, 520, "rgba(107,90,82,0.80)");

  // The sea takes the south-east corner, breathing with the tide.
  ctx.beginPath();
  const seaPts = [[3560, 3800], [3980, 3260], [4520, 3180], [5200, 3300], [5200, 3800]];
  seaPts.forEach(([wx, wy], i) => {
    const sx = proj.x(wx, wy); const sy = proj.y(wy);
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  const sea = ctx.createLinearGradient(0, horizon, 0, view.h);
  sea.addColorStop(0, "#3f8fae"); sea.addColorStop(1, "#1d5f86");
  ctx.fillStyle = sea; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3;
  ctx.beginPath();
  seaPts.slice(1, 4).forEach(([wx, wy], i) => {
    const sx = proj.x(wx, wy); const sy = proj.y(wy) + Math.sin(time * 1.4 + i * 2) * 3;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.stroke();
  // Lake Mirrorheart in the west woods.
  groundBlob(ctx, proj, 520, 2920, 430, 300, "#4d9db8");
  groundBlob(ctx, proj, 520, 2900, 380, 255, "#63b3c9");
  ctx.restore();
}

function strokeRoute(ctx, proj, points, width, style, dash) {
  ctx.beginPath();
  points.forEach(([wx, wy], i) => {
    const sx = proj.x(wx, wy); const sy = proj.y(wy);
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.strokeStyle = style;
  ctx.lineWidth = width * proj.scale;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawRiverAndRoads(ctx, proj, time) {
  strokeRoute(ctx, proj, RIVER, 58, "#2f7ea6");
  strokeRoute(ctx, proj, RIVER, 42, "#4da3c4");
  strokeRoute(ctx, proj, RIVER, 16, "rgba(190,235,250,0.5)", [26, 34]);
  for (const road of [WEST_TRACK, NORTH_ROAD, CROWN_ROAD]) {
    strokeRoute(ctx, proj, road, 38, "#a97e4e");
    strokeRoute(ctx, proj, road, 29, "#cfa96b");
    strokeRoute(ctx, proj, road, 4, "rgba(255,244,214,0.75)", [18, 22]);
  }
  // Lantern posts line the Crown Road, lit from dusk.
  ctx.save();
  for (let i = 0; i < CROWN_ROAD.length - 1; i += 1) {
    const [ax, ay] = CROWN_ROAD[i]; const [bx, by] = CROWN_ROAD[i + 1];
    const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 260);
    for (let sIdx = 0; sIdx <= steps; sIdx += 1) {
      const t = steps === 0 ? 0 : sIdx / steps;
      const wx = lerp(ax, bx, t) + 44; const wy = lerp(ay, by, t) + 30;
      if (!proj.onScreen(wx, wy, 80)) continue;
      const sx = proj.x(wx, wy); const sy = proj.y(wy); const d = proj.depth(wy);
      ctx.strokeStyle = "#4a3421"; ctx.lineWidth = 3 * d;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 30 * d); ctx.stroke();
      const flicker = 0.85 + 0.15 * Math.sin(time * 7 + wx);
      const g = ctx.createRadialGradient(sx, sy - 36 * d, 1, sx, sy - 36 * d, 26 * d);
      g.addColorStop(0, `rgba(255,196,96,${0.95 * flicker})`);
      g.addColorStop(1, "rgba(255,160,60,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy - 36 * d, 26 * d, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd98a";
      ctx.fillRect(sx - 4 * d, sy - 42 * d, 8 * d, 11 * d);
    }
  }
  ctx.restore();
}

export function drawTree(ctx, sx, sy, d, variant, time) {
  const sway = Math.sin(time * 1.1 + sx * 0.05) * 2 * d;
  ctx.fillStyle = "rgba(30,50,26,0.30)";
  ctx.beginPath(); ctx.ellipse(sx + 8 * d, sy + 3 * d, 26 * d, 8 * d, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d4028";
  ctx.fillRect(sx - 4 * d, sy - 34 * d, 8 * d, 36 * d);
  const greens = variant > 0.75 ? ["#d9822b", "#e89b3c", "#c96a24"]
    : variant > 0.5 ? ["#3f7d3a", "#55a047", "#6fbc57"] : ["#2f6b3c", "#43884a", "#5da356"];
  greens.forEach((color, i) => {
    ctx.beginPath();
    ctx.arc(sx + sway + (i - 1) * 16 * d, sy - (52 + i * 17) * d, (30 - i * 5) * d, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  });
  ctx.fillStyle = "rgba(255,240,190,0.35)";
  ctx.beginPath(); ctx.arc(sx + sway - 12 * d, sy - 78 * d, 13 * d, 0, Math.PI * 2); ctx.fill();
}

export function drawPine(ctx, sx, sy, d) {
  ctx.fillStyle = "rgba(24,44,40,0.32)";
  ctx.beginPath(); ctx.ellipse(sx + 7 * d, sy + 3 * d, 20 * d, 7 * d, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a3421";
  ctx.fillRect(sx - 3 * d, sy - 22 * d, 6 * d, 24 * d);
  for (let i = 0; i < 3; i += 1) {
    const w = (30 - i * 7) * d; const top = sy - (38 + i * 26) * d;
    ctx.beginPath();
    ctx.moveTo(sx - w, top + 30 * d); ctx.lineTo(sx, top); ctx.lineTo(sx + w, top + 30 * d);
    ctx.closePath();
    ctx.fillStyle = ["#24503e", "#2c6249", "#357354"][i]; ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(sx - 8 * d, sy - 104 * d); ctx.lineTo(sx, sy - 118 * d); ctx.lineTo(sx + 8 * d, sy - 104 * d);
  ctx.closePath(); ctx.fill();
}

export function drawHouse(ctx, sx, sy, d, house, time) {
  ctx.fillStyle = "rgba(40,30,20,0.30)";
  ctx.beginPath(); ctx.ellipse(sx + 10 * d, sy + 4 * d, 52 * d, 13 * d, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = house.c;
  ctx.fillRect(sx - 42 * d, sy - 52 * d, 84 * d, 52 * d);
  ctx.fillStyle = "rgba(0,0,0,0.10)";
  ctx.fillRect(sx + 14 * d, sy - 52 * d, 28 * d, 52 * d);
  ctx.beginPath();
  ctx.moveTo(sx - 52 * d, sy - 50 * d); ctx.lineTo(sx, sy - 92 * d); ctx.lineTo(sx + 52 * d, sy - 50 * d);
  ctx.closePath(); ctx.fillStyle = house.roof; ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  ctx.moveTo(sx - 52 * d, sy - 50 * d); ctx.lineTo(sx, sy - 92 * d); ctx.lineTo(sx, sy - 50 * d);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(sx - 9 * d, sy - 32 * d, 18 * d, 32 * d);
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(sx - 32 * d, sy - 40 * d, 13 * d, 13 * d);
  ctx.fillRect(sx + 20 * d, sy - 40 * d, 13 * d, 13 * d);
  ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 2 * d;
  ctx.strokeRect(sx - 32 * d, sy - 40 * d, 13 * d, 13 * d);
  ctx.strokeRect(sx + 20 * d, sy - 40 * d, 13 * d, 13 * d);
  // Chimney smoke curls up and drifts.
  ctx.fillStyle = "rgba(250,248,244,0.55)";
  for (let i = 0; i < 3; i += 1) {
    const rise = (((time * 14 + i * 16 + sx) % 48) + 48) % 48;
    ctx.beginPath();
    ctx.arc(sx + 26 * d + rise * 0.35 * d, sy - 84 * d - rise * d, (5 + rise * 0.16) * d, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTower(ctx, sx, sy, d, w, h, body, roof) {
  ctx.fillStyle = body;
  ctx.fillRect(sx - w / 2, sy - h, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(sx + w * 0.12, sy - h, w * 0.38, h);
  ctx.beginPath();
  ctx.moveTo(sx - w * 0.68, sy - h); ctx.lineTo(sx, sy - h - w * 0.95); ctx.lineTo(sx + w * 0.68, sy - h);
  ctx.closePath(); ctx.fillStyle = roof; ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(sx - 4 * d, sy - h * 0.72, 8 * d, 12 * d);
}

export function drawLandmark(ctx, place, sx, sy, d, time) {
  ctx.fillStyle = "rgba(35,28,20,0.32)";
  ctx.beginPath(); ctx.ellipse(sx + 12 * d, sy + 5 * d, 74 * d, 16 * d, 0, 0, Math.PI * 2); ctx.fill();
  if (place.kind === "castle") {
    ctx.fillStyle = "#cfc4b4";
    ctx.fillRect(sx - 92 * d, sy - 118 * d, 184 * d, 118 * d);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(sx + 30 * d, sy - 118 * d, 62 * d, 118 * d);
    for (let i = -4; i <= 4; i += 1) ctx.fillRect(sx + i * 21 * d - 7 * d, sy - 134 * d, 14 * d, 18 * d);
    drawTower(ctx, sx - 104 * d, sy, d, 52 * d, 176 * d, "#ddd2bf", "#7d3b5e");
    drawTower(ctx, sx + 104 * d, sy, d, 52 * d, 176 * d, "#ddd2bf", "#7d3b5e");
    drawTower(ctx, sx, sy - 60 * d, d, 64 * d, 210 * d, "#e7dcc8", "#93406b");
    ctx.fillStyle = "#4a3421";
    ctx.beginPath();
    ctx.moveTo(sx - 20 * d, sy); ctx.lineTo(sx - 20 * d, sy - 44 * d);
    ctx.quadraticCurveTo(sx, sy - 62 * d, sx + 20 * d, sy - 44 * d);
    ctx.lineTo(sx + 20 * d, sy); ctx.closePath(); ctx.fill();
    // Banners snap in the wind.
    for (const bx of [-104, 0, 104]) {
      const wave = Math.sin(time * 5 + bx) * 5 * d;
      ctx.fillStyle = "#c94f6d";
      ctx.beginPath();
      ctx.moveTo(sx + bx * d, sy - (bx === 0 ? 330 : 226) * d);
      ctx.lineTo(sx + bx * d + 34 * d, sy - (bx === 0 ? 322 : 218) * d + wave);
      ctx.lineTo(sx + bx * d, sy - (bx === 0 ? 312 : 208) * d);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#ffd98a";
    for (const [wx, wy] of [[-60, -84], [-24, -84], [24, -84], [60, -84], [0, -150]]) {
      ctx.fillRect(sx + wx * d, sy + wy * d, 10 * d, 15 * d);
    }
  } else if (place.kind === "windmill") {
    ctx.beginPath();
    ctx.moveTo(sx - 44 * d, sy); ctx.lineTo(sx - 24 * d, sy - 150 * d);
    ctx.lineTo(sx + 24 * d, sy - 150 * d); ctx.lineTo(sx + 44 * d, sy);
    ctx.closePath(); ctx.fillStyle = "#efe3cb"; ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 150 * d); ctx.lineTo(sx + 24 * d, sy - 150 * d);
    ctx.lineTo(sx + 44 * d, sy); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx - 34 * d, sy - 148 * d); ctx.lineTo(sx, sy - 190 * d); ctx.lineTo(sx + 34 * d, sy - 148 * d);
    ctx.closePath(); ctx.fillStyle = "#b5523c"; ctx.fill();
    const hubX = sx; const hubY = sy - 158 * d;
    for (let i = 0; i < 4; i += 1) {
      const ang = time * 0.55 + i * Math.PI / 2;
      const ex = hubX + Math.cos(ang) * 104 * d; const ey = hubY + Math.sin(ang) * 104 * d;
      ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 6 * d;
      ctx.beginPath(); ctx.moveTo(hubX, hubY); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = "rgba(255,248,230,0.92)";
      ctx.beginPath();
      ctx.moveTo(hubX + Math.cos(ang) * 34 * d, hubY + Math.sin(ang) * 34 * d);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + Math.cos(ang + Math.PI / 2) * 26 * d, ey + Math.sin(ang + Math.PI / 2) * 26 * d);
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(hubX, hubY, 10 * d, 0, Math.PI * 2);
    ctx.fillStyle = "#8a5a2b"; ctx.fill();
    ctx.fillStyle = "#6b4423"; ctx.fillRect(sx - 11 * d, sy - 38 * d, 22 * d, 38 * d);
  } else if (place.kind === "lighthouse") {
    for (let i = 0; i < 5; i += 1) {
      const w = (58 - i * 5) * d; const y0 = sy - i * 42 * d;
      ctx.fillStyle = i % 2 ? "#c94f4f" : "#f4ead8";
      ctx.fillRect(sx - w / 2, y0 - 42 * d, w, 42 * d);
    }
    ctx.fillStyle = "#33404f"; ctx.fillRect(sx - 26 * d, sy - 238 * d, 52 * d, 14 * d);
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(sx - 17 * d, sy - 266 * d, 34 * d, 28 * d);
    ctx.beginPath();
    ctx.moveTo(sx - 26 * d, sy - 266 * d); ctx.lineTo(sx, sy - 300 * d); ctx.lineTo(sx + 26 * d, sy - 266 * d);
    ctx.closePath(); ctx.fillStyle = "#33404f"; ctx.fill();
    // The great beam sweeps the coast.
    const beamAng = Math.sin(time * 0.45) * 0.5;
    const grad = ctx.createLinearGradient(sx, sy - 252 * d, sx + Math.cos(beamAng) * 420 * d, sy - 252 * d + Math.sin(beamAng) * 200 * d);
    grad.addColorStop(0, "rgba(255,233,168,0.55)"); grad.addColorStop(1, "rgba(255,233,168,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 252 * d);
    ctx.lineTo(sx + Math.cos(beamAng - 0.09) * 430 * d, sy - 252 * d + Math.sin(beamAng - 0.09) * 430 * d * 0.55);
    ctx.lineTo(sx + Math.cos(beamAng + 0.09) * 430 * d, sy - 252 * d + Math.sin(beamAng + 0.09) * 430 * d * 0.55);
    ctx.closePath(); ctx.fill();
  } else if (place.kind === "harbor") {
    ctx.fillStyle = "#8a6a45"; ctx.fillRect(sx - 150 * d, sy - 8 * d, 300 * d, 16 * d);
    for (let i = -3; i <= 3; i += 1) ctx.fillRect(sx + i * 42 * d, sy + 6 * d, 8 * d, 26 * d);
    for (const [ox, hull, sail] of [[-96, "#7a4a2e", "#f4ead8"], [30, "#2a6f7a", "#ffd9a0"], [118, "#8c4a6e", "#eef4f8"]]) {
      const bob = Math.sin(time * 1.6 + ox) * 3 * d;
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(sx + (ox - 46) * d, sy + 26 * d + bob);
      ctx.lineTo(sx + (ox + 46) * d, sy + 26 * d + bob);
      ctx.lineTo(sx + (ox + 30) * d, sy + 48 * d + bob);
      ctx.lineTo(sx + (ox - 30) * d, sy + 48 * d + bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5d4028"; ctx.lineWidth = 4 * d;
      ctx.beginPath(); ctx.moveTo(sx + ox * d, sy + 26 * d + bob); ctx.lineTo(sx + ox * d, sy - 78 * d + bob); ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath();
      ctx.moveTo(sx + ox * d, sy - 76 * d + bob);
      ctx.lineTo(sx + ox * d, sy + 18 * d + bob);
      ctx.lineTo(sx + (ox + 42) * d, sy + 18 * d + bob);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#c96f2e";
    for (const ox of [-130, -58, 74, 140]) ctx.fillRect(sx + ox * d, sy - 30 * d, 20 * d, 22 * d);
  } else if (place.kind === "stones") {
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const gx = sx + Math.cos(ang) * 86 * d; const gy = sy + Math.sin(ang) * 30 * d;
      const h = (64 + (i % 3) * 22) * d;
      ctx.fillStyle = i % 2 ? "#8d99a6" : "#a7b2bd";
      ctx.beginPath();
      ctx.moveTo(gx - 15 * d, gy); ctx.lineTo(gx - 10 * d, gy - h);
      ctx.lineTo(gx + 9 * d, gy - h - 8 * d); ctx.lineTo(gx + 15 * d, gy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(140,230,200,0.8)";
      ctx.fillRect(gx - 2 * d, gy - h * 0.62, 4 * d, 12 * d);
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
    ctx.strokeStyle = `rgba(140,230,200,${0.25 + pulse * 0.4})`;
    ctx.lineWidth = 3 * d;
    ctx.beginPath(); ctx.ellipse(sx, sy, 104 * d, 38 * d, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (place.kind === "shrine") {
    for (let step = 0; step < 3; step += 1) {
      ctx.fillStyle = ["#b9c4c9", "#cdd6da", "#e2e9ec"][step];
      const w = (230 - step * 52) * d;
      ctx.fillRect(sx - w / 2, sy - (step + 1) * 20 * d, w, 20 * d);
    }
    for (const ox of [-78, -40, 40, 78]) {
      ctx.fillStyle = "#eef2f2"; ctx.fillRect(sx + ox * d - 9 * d, sy - 150 * d, 18 * d, 92 * d);
      ctx.fillStyle = "#c9d4d8"; ctx.fillRect(sx + ox * d - 13 * d, sy - 162 * d, 26 * d, 13 * d);
    }
    ctx.beginPath();
    ctx.moveTo(sx - 112 * d, sy - 160 * d); ctx.lineTo(sx, sy - 216 * d); ctx.lineTo(sx + 112 * d, sy - 160 * d);
    ctx.closePath(); ctx.fillStyle = "#7d9db0"; ctx.fill();
    // The sunken crown floats above its altar, turning slowly.
    const floatY = sy - 118 * d + Math.sin(time * 1.8) * 6 * d;
    const glow = ctx.createRadialGradient(sx, floatY, 2, sx, floatY, 74 * d);
    glow.addColorStop(0, "rgba(255,214,110,0.85)"); glow.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, floatY, 74 * d, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2b63c";
    ctx.beginPath();
    ctx.moveTo(sx - 30 * d, floatY + 14 * d);
    for (let i = 0; i <= 4; i += 1) {
      ctx.lineTo(sx + (-30 + i * 15) * d, floatY - (i % 2 ? 8 : 26) * d);
    }
    ctx.lineTo(sx + 30 * d, floatY + 14 * d);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c94f6d";
    ctx.beginPath(); ctx.arc(sx, floatY + 2 * d, 6 * d, 0, Math.PI * 2); ctx.fill();
  } else if (place.kind === "observatory") {
    drawTower(ctx, sx, sy, d, 74 * d, 168 * d, "#b8c2d4", "#3d4a7a");
    ctx.beginPath(); ctx.arc(sx, sy - 176 * d, 46 * d, Math.PI, 0);
    ctx.fillStyle = "#5a6fa8"; ctx.fill();
    ctx.save();
    ctx.translate(sx + 18 * d, sy - 196 * d); ctx.rotate(-0.62);
    ctx.fillStyle = "#d9a441"; ctx.fillRect(0, -8 * d, 92 * d, 16 * d);
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(84 * d, -11 * d, 14 * d, 22 * d);
    ctx.restore();
  } else if (place.kind === "volcano") {
    ctx.beginPath();
    ctx.moveTo(sx - 190 * d, sy); ctx.lineTo(sx - 42 * d, sy - 238 * d);
    ctx.lineTo(sx + 42 * d, sy - 238 * d); ctx.lineTo(sx + 190 * d, sy);
    ctx.closePath(); ctx.fillStyle = "#6e5a54"; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 238 * d); ctx.lineTo(sx + 42 * d, sy - 238 * d);
    ctx.lineTo(sx + 190 * d, sy); ctx.closePath();
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fill();
    ctx.fillStyle = "#ff7a33";
    ctx.beginPath(); ctx.ellipse(sx, sy - 238 * d, 42 * d, 11 * d, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ff9a3c"; ctx.lineWidth = 7 * d; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx - 8 * d, sy - 232 * d);
    ctx.quadraticCurveTo(sx - 44 * d, sy - 140 * d, sx - 66 * d, sy - 40 * d);
    ctx.stroke();
    ctx.fillStyle = "rgba(240,238,236,0.6)";
    for (let i = 0; i < 4; i += 1) {
      const rise = ((time * 16 + i * 26) % 104);
      ctx.beginPath();
      ctx.arc(sx + rise * 0.5 * d, sy - 252 * d - rise * d, (12 + rise * 0.22) * d, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (place.kind === "falls") {
    ctx.fillStyle = "#7d8b94";
    ctx.beginPath();
    ctx.moveTo(sx - 110 * d, sy); ctx.lineTo(sx - 70 * d, sy - 190 * d);
    ctx.lineTo(sx + 70 * d, sy - 190 * d); ctx.lineTo(sx + 110 * d, sy);
    ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(0, sy - 190 * d, 0, sy);
    fall.addColorStop(0, "rgba(210,242,252,0.95)"); fall.addColorStop(1, "rgba(110,190,225,0.85)");
    ctx.fillStyle = fall;
    ctx.fillRect(sx - 26 * d, sy - 190 * d, 52 * d, 190 * d);
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3 * d;
    for (let i = -2; i <= 2; i += 1) {
      const off = ((time * 130 + i * 37) % 190);
      ctx.beginPath();
      ctx.moveTo(sx + i * 11 * d, sy - 190 * d + off * d);
      ctx.lineTo(sx + i * 11 * d, sy - 168 * d + off * d);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.ellipse(sx, sy + 4 * d, 64 * d, 15 * d, 0, 0, Math.PI * 2); ctx.fill();
    // A faint rainbow in the spray.
    const bands = ["rgba(255,110,110,0.4)", "rgba(255,190,90,0.4)", "rgba(130,220,140,0.4)", "rgba(110,170,255,0.4)"];
    bands.forEach((color, i) => {
      ctx.strokeStyle = color; ctx.lineWidth = 7 * d;
      ctx.beginPath(); ctx.arc(sx, sy - 30 * d, (86 - i * 8) * d, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    });
  } else if (place.kind === "bridge") {
    ctx.fillStyle = "#9a7a52";
    ctx.fillRect(sx - 170 * d, sy - 26 * d, 340 * d, 18 * d);
    ctx.strokeStyle = "#6b4e2e"; ctx.lineWidth = 6 * d;
    ctx.beginPath();
    ctx.moveTo(sx - 170 * d, sy - 58 * d);
    ctx.quadraticCurveTo(sx, sy - 96 * d, sx + 170 * d, sy - 58 * d);
    ctx.stroke();
    for (let i = -4; i <= 4; i += 1) {
      const px = sx + i * 40 * d;
      const py = sy - 58 * d - (1 - (i / 4) ** 2) * 30 * d;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, sy - 24 * d); ctx.stroke();
    }
    for (const ox of [-170, 170]) drawTower(ctx, sx + ox * d, sy + 6 * d, d, 40 * d, 96 * d, "#cfc4b4", "#7a9e43");
  } else if (place.kind === "market") {
    const stalls = [["#c94f6d", -120], ["#e8a33c", -40], ["#3e7cb1", 42], ["#7a9e43", 124]];
    for (const [color, ox] of stalls) {
      ctx.fillStyle = "#8a6a45"; ctx.fillRect(sx + (ox - 34) * d, sy - 34 * d, 68 * d, 34 * d);
      for (let sIdx = 0; sIdx < 4; sIdx += 1) {
        ctx.fillStyle = sIdx % 2 ? "#f6eedd" : color;
        ctx.beginPath();
        ctx.moveTo(sx + (ox - 42 + sIdx * 21) * d, sy - 36 * d);
        ctx.lineTo(sx + (ox - 21 + sIdx * 10) * d, sy - 66 * d);
        ctx.lineTo(sx + (ox + sIdx * 10) * d, sy - 66 * d);
        ctx.lineTo(sx + (ox - 21 + sIdx * 21) * d, sy - 36 * d);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#ffd98a";
      ctx.beginPath(); ctx.arc(sx + ox * d, sy - 20 * d, 6 * d, 0, Math.PI * 2); ctx.fill();
    }
    // Bunting strung over the crossroads.
    ctx.strokeStyle = "rgba(90,60,40,0.7)"; ctx.lineWidth = 2 * d;
    ctx.beginPath();
    ctx.moveTo(sx - 170 * d, sy - 96 * d);
    ctx.quadraticCurveTo(sx, sy - 62 * d, sx + 170 * d, sy - 96 * d);
    ctx.stroke();
    const flagColors = ["#c94f6d", "#e8a33c", "#3e7cb1", "#7a9e43", "#8c4a6e"];
    for (let i = 0; i < 12; i += 1) {
      const t = i / 11;
      const fx = sx + lerp(-170, 170, t) * d;
      const fy = sy - 96 * d + Math.sin(t * Math.PI) * 30 * d;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx - 8 * d, fy); ctx.lineTo(fx + 8 * d, fy); ctx.lineTo(fx, fy + 18 * d);
      ctx.closePath(); ctx.fill();
    }
  } else if (place.kind === "village") {
    // The village well and its great lantern tree mark the square.
    ctx.fillStyle = "#9aa5ad";
    ctx.beginPath(); ctx.ellipse(sx, sy, 40 * d, 15 * d, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3f7ea6";
    ctx.beginPath(); ctx.ellipse(sx, sy - 3 * d, 30 * d, 10 * d, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 5 * d;
    ctx.beginPath(); ctx.moveTo(sx - 34 * d, sy); ctx.lineTo(sx - 34 * d, sy - 58 * d); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 34 * d, sy); ctx.lineTo(sx + 34 * d, sy - 58 * d); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 44 * d, sy - 56 * d); ctx.lineTo(sx, sy - 84 * d); ctx.lineTo(sx + 44 * d, sy - 56 * d);
    ctx.closePath(); ctx.fillStyle = "#b5523c"; ctx.fill();
  }
}

export function collectScenery(proj) {
  const items = [];
  for (const tree of FORESTS) if (proj.onScreen(tree.x, tree.y)) items.push({ y: tree.y, kind: "tree", data: tree });
  for (const pine of PINES) if (proj.onScreen(pine.x, pine.y)) items.push({ y: pine.y, kind: "pine", data: pine });
  for (const rock of ROCKS) if (proj.onScreen(rock.x, rock.y, 120)) items.push({ y: rock.y, kind: "rock", data: rock });
  for (const house of HOUSES) if (proj.onScreen(house.x, house.y)) items.push({ y: house.y, kind: "house", data: house });
  for (const place of LANDMARKS) if (proj.onScreen(place.x, place.y, 520)) items.push({ y: place.y, kind: "landmark", data: place });
  return items;
}

export function drawSceneryItem(ctx, proj, item, time) {
  const { data } = item;
  const sx = proj.x(data.x, data.y); const sy = proj.y(data.y);
  const d = proj.depth(data.y) * (data.s || 1);
  if (item.kind === "tree") drawTree(ctx, sx, sy, d * 0.80, data.v, time);
  else if (item.kind === "pine") drawPine(ctx, sx, sy, d);
  else if (item.kind === "house") drawHouse(ctx, sx, sy, proj.depth(data.y), data, time);
  else if (item.kind === "landmark") drawLandmark(ctx, data, sx, sy, proj.depth(data.y), time);
  else if (item.kind === "rock") {
    ctx.fillStyle = "#8d99a6";
    ctx.beginPath();
    ctx.moveTo(sx - 18 * d, sy); ctx.lineTo(sx - 8 * d, sy - 16 * d);
    ctx.lineTo(sx + 10 * d, sy - 20 * d); ctx.lineTo(sx + 19 * d, sy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(sx - 8 * d, sy - 16 * d); ctx.lineTo(sx + 10 * d, sy - 20 * d); ctx.lineTo(sx + 4 * d, sy - 6 * d);
    ctx.closePath(); ctx.fill();
  }
}

export function drawFlowers(ctx, proj, time) {
  const colors = ["#ff8fab", "#ffd166", "#ffffff", "#c39bd3", "#ff9a62"];
  for (const flower of FLOWERS) {
    if (!proj.onScreen(flower.x, flower.y, 40)) continue;
    const sx = proj.x(flower.x, flower.y); const sy = proj.y(flower.y);
    const d = proj.depth(flower.y);
    ctx.fillStyle = colors[Math.floor(flower.v * colors.length) % colors.length];
    const sway = Math.sin(time * 2 + flower.x) * 1.6 * d;
    ctx.beginPath(); ctx.arc(sx + sway, sy, 3.4 * d, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,240,180,0.9)";
    ctx.beginPath(); ctx.arc(sx + sway, sy, 1.4 * d, 0, Math.PI * 2); ctx.fill();
  }
}

export { WORLD };
