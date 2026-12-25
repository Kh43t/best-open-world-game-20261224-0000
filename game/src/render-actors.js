// Characters with weight: cloaks that trail, lanterns that swing,
// a horse that trots and a wagon that rolls over the Crown Road.

export function drawShadow(ctx, sx, sy, d, w = 26) {
  ctx.fillStyle = "rgba(28,36,24,0.34)";
  ctx.beginPath();
  ctx.ellipse(sx + 6 * d, sy + 3 * d, w * d, w * 0.30 * d, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The road-walker: teal cloak, amber scarf, a lantern on a staff.
export function drawHero(ctx, sx, sy, d, hero, time) {
  const moving = hero.speed > 8;
  const stride = moving ? Math.sin(hero.walkPhase) : 0;
  const bob = moving ? Math.abs(Math.cos(hero.walkPhase)) * 4 * d : Math.sin(time * 2) * 1.2 * d;
  const face = hero.facing >= 0 ? 1 : -1;
  drawShadow(ctx, sx, sy, d, 24);
  ctx.save();
  ctx.translate(sx, sy - bob);
  ctx.scale(face * d, d);
  // Boots step through the stride.
  ctx.fillStyle = "#4a3421";
  ctx.fillRect(-13 + stride * 11, -14, 10, 14);
  ctx.fillRect(4 - stride * 11, -14, 10, 14);
  // Cloak trails behind the run.
  const trail = moving ? 12 + hero.speed * 0.03 : 5;
  ctx.beginPath();
  ctx.moveTo(-4, -74);
  ctx.quadraticCurveTo(-26 - trail, -44, -20 - trail, -6 + Math.sin(time * 6) * 3);
  ctx.quadraticCurveTo(-6, -14, 2, -8);
  ctx.closePath();
  ctx.fillStyle = "#1f6f6b"; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -74);
  ctx.quadraticCurveTo(-20 - trail * 0.7, -44, -15 - trail * 0.7, -10);
  ctx.quadraticCurveTo(-4, -16, 2, -8);
  ctx.closePath();
  ctx.fillStyle = "#2a8a82"; ctx.fill();
  // Tunic, belt and satchel.
  ctx.fillStyle = "#e8dcc3";
  ctx.beginPath();
  ctx.moveTo(-13, -70); ctx.lineTo(13, -70); ctx.lineTo(16, -12); ctx.lineTo(-15, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-15, -34, 31, 8);
  ctx.fillStyle = "#f2b63c"; ctx.fillRect(-3, -34, 8, 8);
  ctx.fillStyle = "#a9713d"; ctx.fillRect(-22, -30, 15, 17);
  ctx.fillStyle = "#7c4f24"; ctx.fillRect(-22, -30, 15, 6);
  // Arms swing; the front hand carries the lantern staff.
  ctx.strokeStyle = "#d9a066"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-11, -64); ctx.lineTo(-19 - stride * 8, -38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -64); ctx.lineTo(21 + stride * 5, -42); ctx.stroke();
  // Head, hair and the amber scarf that names her at a distance.
  ctx.fillStyle = "#f0bd8e";
  ctx.beginPath(); ctx.arc(2, -86, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d3421";
  ctx.beginPath(); ctx.arc(-1, -92, 15.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-14, -96); ctx.quadraticCurveTo(-22, -66, -13, -58);
  ctx.quadraticCurveTo(-6, -72, -7, -94); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(9, -86, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b5714a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(8, -79, 4.5, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#e8930c";
  ctx.beginPath();
  ctx.moveTo(-13, -73); ctx.lineTo(15, -73); ctx.lineTo(12, -63); ctx.lineTo(-10, -63);
  ctx.closePath(); ctx.fill();
  const scarfWave = Math.sin(time * 7) * 4;
  ctx.beginPath();
  ctx.moveTo(-11, -68);
  ctx.quadraticCurveTo(-30 - trail * 0.5, -62 + scarfWave, -36 - trail * 0.5, -50 + scarfWave);
  ctx.quadraticCurveTo(-22, -54, -9, -60);
  ctx.closePath(); ctx.fillStyle = "#f5a623"; ctx.fill();
  // Lantern staff: wood, brass cage, living flame.
  ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(22, -6); ctx.lineTo(27, -104); ctx.stroke();
  const swing = Math.sin(time * 3.2 + hero.walkPhase * 0.4) * 3;
  const lx = 27 + swing; const ly = -96;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58);
  glow.addColorStop(0, "rgba(255,205,110,0.9)");
  glow.addColorStop(0.35, "rgba(255,170,70,0.35)");
  glow.addColorStop(1, "rgba(255,150,50,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(lx - 8, ly - 13, 16, 5);
  ctx.fillStyle = "#ffd98a"; ctx.fillRect(lx - 6.5, ly - 8, 13, 17);
  ctx.fillStyle = "#ff9a3c";
  ctx.beginPath();
  ctx.ellipse(lx, ly + 1, 3.6, 6.5 + Math.sin(time * 11) * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#6e451f"; ctx.lineWidth = 2;
  ctx.strokeRect(lx - 6.5, ly - 8, 13, 17);
  ctx.restore();
}

export function drawResident(ctx, sx, sy, d, resident, time) {
  const bob = Math.sin(time * 2.2 + resident.x * 0.1) * 1.6 * d;
  drawShadow(ctx, sx, sy, d, 20);
  ctx.save();
  ctx.translate(sx, sy - bob);
  ctx.scale(d, d);
  ctx.fillStyle = resident.hue;
  ctx.beginPath();
  ctx.moveTo(-14, -62); ctx.lineTo(14, -62); ctx.lineTo(19, 0); ctx.lineTo(-19, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.moveTo(-14, -62); ctx.lineTo(0, -62); ctx.lineTo(0, 0); ctx.lineTo(-19, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f0bd8e";
  ctx.beginPath(); ctx.arc(0, -76, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath(); ctx.arc(0, -83, 14.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -84, 5, 22); ctx.fillRect(9, -84, 5, 22);
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(-4.5, -76, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.5, -76, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b5714a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -70, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // A speech sparkle invites conversation.
  const pulse = 0.6 + 0.4 * Math.sin(time * 3.4 + resident.y);
  ctx.fillStyle = `rgba(255,214,110,${pulse})`;
  ctx.beginPath(); ctx.arc(17, -98, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4423";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("!", 17, -97);
  ctx.restore();
  // Name plate, readable at a glance.
  ctx.save();
  ctx.font = `600 ${Math.max(11, 13 * d)}px Georgia, serif`;
  const label = resident.name;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = "rgba(26,20,38,0.62)";
  ctx.beginPath();
  ctx.roundRect(sx - w / 2, sy - 128 * d, w, 21 * d, 9 * d);
  ctx.fill();
  ctx.fillStyle = "#ffe9c4";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, sx, sy - 117 * d);
  ctx.restore();
}

// Bram's ember-wagon: horse, canopy, lanterns, rolling wheels.
export function drawWagon(ctx, sx, sy, d, wagon, time) {
  const face = wagon.facing >= 0 ? 1 : -1;
  const speed = Math.abs(wagon.speed);
  const trot = speed > 10 ? Math.sin(wagon.wheelPhase * 2.2) : 0;
  drawShadow(ctx, sx, sy, d, 88);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(face * d, d);
  // Horse first, ahead of the shafts.
  const hx = 118; const hy = -52 + Math.abs(trot) * -3;
  ctx.strokeStyle = "#7a4a2e"; ctx.lineWidth = 9; ctx.lineCap = "round";
  for (const [lx, phase] of [[-34, 0], [-22, Math.PI], [30, Math.PI], [42, 0]]) {
    const swing = speed > 10 ? Math.sin(wagon.wheelPhase * 2.2 + phase) * 15 : 0;
    ctx.beginPath();
    ctx.moveTo(hx + lx, hy + 22);
    ctx.lineTo(hx + lx + swing, -2);
    ctx.stroke();
  }
  ctx.fillStyle = "#96603a";
  ctx.beginPath(); ctx.ellipse(hx, hy, 56, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a97144";
  ctx.beginPath(); ctx.ellipse(hx - 4, hy - 6, 48, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(hx + 48, hy - 18); ctx.rotate(0.62);
  ctx.fillStyle = "#96603a"; ctx.fillRect(-11, -42, 23, 48);
  ctx.restore();
  ctx.fillStyle = "#96603a";
  ctx.beginPath();
  ctx.moveTo(hx + 66, hy - 52); ctx.lineTo(hx + 104, hy - 34);
  ctx.lineTo(hx + 100, hy - 20); ctx.lineTo(hx + 62, hy - 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#4a2e1a";
  ctx.beginPath();
  ctx.moveTo(hx + 38, hy - 44);
  ctx.quadraticCurveTo(hx + 20, hy - 8, hx + 34, hy + 8);
  ctx.quadraticCurveTo(hx + 48, hy - 16, hx + 52, hy - 40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 54, hy - 16);
  ctx.quadraticCurveTo(hx - 78, hy + 8 + trot * 5, hx - 70, hy + 34);
  ctx.quadraticCurveTo(hx - 56, hy + 12, hx - 48, hy - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(hx + 76, hy - 40, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c94f6d";
  ctx.fillRect(hx - 20, hy - 30, 42, 13);
  ctx.fillStyle = "#f2b63c";
  ctx.beginPath(); ctx.arc(hx + 1, hy - 23, 5, 0, Math.PI * 2); ctx.fill();
  // Shafts and the wagon bed.
  ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(58, -38); ctx.lineTo(hx - 40, hy + 12); ctx.stroke();
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-96, -58, 158, 40);
  ctx.fillStyle = "#a97144";
  for (let i = 0; i < 4; i += 1) ctx.fillRect(-96, -58 + i * 10, 158, 3);
  ctx.fillStyle = "#6e451f"; ctx.fillRect(-96, -22, 158, 7);
  // Canvas canopy over hoops, painted with a sun.
  ctx.beginPath();
  ctx.moveTo(-100, -56);
  ctx.quadraticCurveTo(-58, -128, -8, -128);
  ctx.quadraticCurveTo(44, -128, 66, -56);
  ctx.closePath();
  ctx.fillStyle = "#f2e3c2"; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-100, -56);
  ctx.quadraticCurveTo(-58, -128, -8, -128);
  ctx.lineTo(-8, -56);
  ctx.closePath();
  ctx.fillStyle = "rgba(201,79,109,0.20)"; ctx.fill();
  ctx.strokeStyle = "#c94f6d"; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-100, -56);
  ctx.quadraticCurveTo(-58, -128, -8, -128);
  ctx.quadraticCurveTo(44, -128, 66, -56);
  ctx.stroke();
  ctx.fillStyle = "#e8930c";
  ctx.beginPath(); ctx.arc(-18, -92, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#e8930c"; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * 0.2;
    ctx.beginPath();
    ctx.moveTo(-18 + Math.cos(a) * 21, -92 + Math.sin(a) * 21);
    ctx.lineTo(-18 + Math.cos(a) * 29, -92 + Math.sin(a) * 29);
    ctx.stroke();
  }
  // Cargo: crates, barrels, a rolled map.
  ctx.fillStyle = "#b07a45"; ctx.fillRect(-88, -84, 30, 27);
  ctx.strokeStyle = "#7c4f24"; ctx.lineWidth = 2.5; ctx.strokeRect(-88, -84, 30, 27);
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(40, -70, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5d4028";
  ctx.beginPath(); ctx.ellipse(40, -70, 14, 17, 0, 0, Math.PI * 2); ctx.stroke();
  // Wheels roll with distance travelled.
  for (const [wx, r] of [[-64, 27], [34, 21]]) {
    ctx.save();
    ctx.translate(wx, -r + 2);
    ctx.rotate(wagon.wheelPhase * (27 / r));
    ctx.strokeStyle = "#5d4028"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
    }
    ctx.fillStyle = "#f2b63c";
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Corner lanterns.
  for (const lx of [-98, 64]) {
    const glow = ctx.createRadialGradient(lx, -66, 1, lx, -66, 34);
    glow.addColorStop(0, "rgba(255,205,110,0.9)"); glow.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, -66, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(lx - 5, -74, 10, 14);
    ctx.strokeStyle = "#6e451f"; ctx.lineWidth = 2; ctx.strokeRect(lx - 5, -74, 10, 14);
  }
  ctx.restore();
}

export function drawDeer(ctx, sx, sy, d, deer, time) {
  const face = deer.facing >= 0 ? 1 : -1;
  const step = Math.sin(deer.phase) * (deer.moving ? 9 : 1);
  drawShadow(ctx, sx, sy, d, 30);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(face * d, d);
  ctx.strokeStyle = "#8a6242"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (const [lx, ph] of [[-22, 0], [-14, Math.PI], [18, Math.PI], [26, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -26);
    ctx.lineTo(lx + Math.sin(deer.phase + ph) * (deer.moving ? 9 : 0), 0); ctx.stroke();
  }
  ctx.fillStyle = "#a97a52";
  ctx.beginPath(); ctx.ellipse(0, -40, 36, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2e6d4";
  for (const [ox, oy] of [[-16, -46], [2, -52], [14, -40], [-4, -36]]) {
    ctx.beginPath(); ctx.arc(ox, oy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(30, -52); ctx.rotate(0.5 + Math.sin(time * 1.4 + deer.x) * 0.06);
  ctx.fillStyle = "#a97a52"; ctx.fillRect(-7, -34, 15, 38);
  ctx.restore();
  ctx.fillStyle = "#b5855c";
  ctx.beginPath(); ctx.ellipse(52, -78, 15, 10, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#6e4e2e"; ctx.lineWidth = 3.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(46, -86);
    ctx.quadraticCurveTo(40 + side * 4, -106, 30 + side * 8, -116);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40 + side * 3, -102); ctx.lineTo(48 + side * 6, -112); ctx.stroke();
  }
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(58, -80, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBirdFlock(ctx, view, time, camera) {
  ctx.save();
  ctx.strokeStyle = "rgba(38,34,54,0.78)";
  ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 11; i += 1) {
    const travel = (time * 46 + i * 137) % (view.w + 320);
    const bx = travel - 160;
    const by = 92 + (i % 5) * 30 + Math.sin(time * 1.3 + i * 2.1) * 12 - camera.y * 0.004;
    const flap = Math.sin(time * 9 + i * 1.7) * 7;
    const s = 0.75 + (i % 3) * 0.22;
    ctx.beginPath();
    ctx.moveTo(bx - 13 * s, by - flap * s);
    ctx.quadraticCurveTo(bx - 4 * s, by + 3 * s, bx, by);
    ctx.quadraticCurveTo(bx + 4 * s, by + 3 * s, bx + 13 * s, by - flap * s);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSunShard(ctx, sx, sy, d, time, index) {
  const floatY = sy - 44 * d + Math.sin(time * 2.4 + index * 1.7) * 7 * d;
  const glow = ctx.createRadialGradient(sx, floatY, 1, sx, floatY, 52 * d);
  glow.addColorStop(0, "rgba(255,220,130,0.95)");
  glow.addColorStop(0.4, "rgba(255,180,80,0.38)");
  glow.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sx, floatY, 52 * d, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx, floatY);
  ctx.rotate(Math.sin(time * 1.6 + index) * 0.28);
  ctx.scale(d, d);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, 0); ctx.lineTo(0, 26); ctx.lineTo(-13, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#e8930c"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, 0); ctx.lineTo(0, 26); ctx.lineTo(-13, 0);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
  // Sparkles orbit the shard.
  ctx.fillStyle = "rgba(255,240,190,0.95)";
  for (let i = 0; i < 5; i += 1) {
    const a = time * 2.6 + i * (Math.PI * 2 / 5) + index;
    const px = sx + Math.cos(a) * 30 * d;
    const py = floatY + Math.sin(a) * 15 * d;
    ctx.beginPath(); ctx.arc(px, py, 2.6 * d, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBeacon(ctx, sx, sy, d, beacon, time) {
  drawShadow(ctx, sx, sy, d, 34);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(d, d);
  ctx.fillStyle = "#8d99a6";
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-19, -104); ctx.lineTo(19, -104); ctx.lineTo(30, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, -104); ctx.lineTo(19, -104); ctx.lineTo(30, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5d6a75"; ctx.fillRect(-25, -118, 50, 15);
  // The brazier: cold grey until lit, then a pillar of fire.
  ctx.fillStyle = "#4a3421";
  ctx.beginPath();
  ctx.moveTo(-20, -118); ctx.lineTo(20, -118); ctx.lineTo(11, -136); ctx.lineTo(-11, -136);
  ctx.closePath(); ctx.fill();
  if (beacon.lit) {
    const flick = Math.sin(time * 9 + beacon.x) * 5;
    const glow = ctx.createRadialGradient(0, -152, 2, 0, -152, 120);
    glow.addColorStop(0, "rgba(255,214,110,0.95)");
    glow.addColorStop(0.4, "rgba(255,150,60,0.4)");
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -152, 120, 0, Math.PI * 2); ctx.fill();
    for (const [w, h, color] of [[21, 58, "#ff7a33"], [14, 46, "#ffa53c"], [8, 32, "#ffe9a8"]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-w, -134);
      ctx.quadraticCurveTo(-w * 0.4, -134 - h * 0.6, flick * (w / 21), -134 - h);
      ctx.quadraticCurveTo(w * 0.4, -134 - h * 0.6, w, -134);
      ctx.closePath(); ctx.fill();
    }
    // Light pillar so a lit beacon reads across the vale.
    const pillar = ctx.createLinearGradient(0, -150, 0, -560);
    pillar.addColorStop(0, "rgba(255,205,110,0.5)");
    pillar.addColorStop(1, "rgba(255,180,80,0)");
    ctx.fillStyle = pillar;
    ctx.fillRect(-7, -560, 14, 410);
  } else {
    ctx.fillStyle = "#3a3a42";
    ctx.beginPath(); ctx.ellipse(0, -136, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.strokeStyle = `rgba(255,214,110,${0.35 + pulse * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -140, 30 + pulse * 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
