// LANTERNVALE — The Sunken Crown Road.
// A complete open-world adventure in one valley: six quests pull you
// from Emberwick Village to the Sunken Crown Shrine, on foot or by wagon.
import {
  WORLD, LANDMARKS, RESIDENTS, SUN_SHARDS, BEACONS, QUESTS,
  distanceBetween, seededScatter,
} from "./world-data.js";
import {
  makeProjector, drawSky, drawGround, drawRiverAndRoads,
  collectScenery, drawSceneryItem, drawFlowers,
} from "./render-world.js";
import {
  drawHero, drawResident, drawWagon, drawDeer, drawBirdFlock,
  drawSunShard, drawBeacon,
} from "./render-actors.js";
import {
  drawCompass, drawQuestTracker, drawStatusBars, drawMinimap, drawFullMap,
  drawDialogue, drawPrompt, drawToast, drawTitleScreen, drawHelpOverlay,
  drawVictoryScreen, drawWeatherAndNight, drawObjectiveBeacon, drawEdgeArrow,
} from "./hud-map.js";
import { ValeAudio } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const view = { w: canvas.width, h: canvas.height };
const audio = new ValeAudio();

const COIN_TRAIL = seededScatter(46, 9021, { x: 900, y: 900, w: 3800, h: 2400 })
  .map((coin) => ({ x: coin.x, y: coin.y, taken: false }));
const DEER_HERD = [
  { x: 1500, y: 1700, homeX: 1500, homeY: 1700 }, { x: 1640, y: 1820, homeX: 1640, homeY: 1820 },
  { x: 2860, y: 1320, homeX: 2860, homeY: 1320 }, { x: 930, y: 2820, homeX: 930, homeY: 2820 },
  { x: 3720, y: 1620, homeX: 3720, homeY: 1620 },
].map((deer, i) => ({ ...deer, facing: 1, phase: i * 2.1, moving: false, wanderAt: 0, tx: deer.x, ty: deer.y }));

function freshState() {
  return {
    screen: "title",
    time: 0,
    elapsed: 0,
    dayPhase: 0.30,
    rain: 0,
    rainTarget: 0,
    hero: {
      x: 1330, y: 2420, vx: 0, vy: 0, facing: 1, speed: 0, walkPhase: 0,
    },
    wagon: { x: 1490, y: 2500, facing: 1, speed: 0, wheelPhase: 0 },
    riding: false,
    camera: { x: 1400, y: 2400 },
    stamina: 1,
    shards: 0,
    shardsLeft: SUN_SHARDS.map((shard, i) => ({ ...shard, index: i, taken: false })),
    beacons: BEACONS.map((beacon) => ({ ...beacon, lit: false })),
    coins: 0,
    coinTrail: COIN_TRAIL.map((coin) => ({ ...coin, taken: false })),
    questIndex: 0,
    dialogue: null,
    toast: null,
    mapOpen: false,
    helpOpen: false,
    discovered: new Set(["village"]),
    particles: [],
    pulseAt: -10,
    waypoint: null,
    regionName: "Emberwick Village",
    talkedTo: new Set(),
  };
}

let state = freshState();
const keys = new Set();
let mouseWaypoint = null;

function currentQuest() {
  return QUESTS[state.questIndex] || null;
}

function questTarget() {
  const quest = currentQuest();
  if (!quest) return null;
  if (quest.id === "shards") {
    const left = state.shardsLeft.filter((shard) => !shard.taken);
    if (!left.length) return null;
    left.sort((a, b) => distanceBetween(state.hero.x, state.hero.y, a.x, a.y)
      - distanceBetween(state.hero.x, state.hero.y, b.x, b.y));
    return { x: left[0].x, y: left[0].y, label: "Sun shard" };
  }
  if (quest.id === "beacons") {
    const left = state.beacons.filter((beacon) => !beacon.lit);
    if (!left.length) return null;
    left.sort((a, b) => distanceBetween(state.hero.x, state.hero.y, a.x, a.y)
      - distanceBetween(state.hero.x, state.hero.y, b.x, b.y));
    return { x: left[0].x, y: left[0].y, label: left[0].name };
  }
  return quest.target;
}

function toast(title, text) {
  state.toast = { title, text, at: state.time };
}

function burst(x, y, color, count = 22, spread = 130) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * spread;
    state.particles.push({
      x, y: y - 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70,
      life: 0.9 + Math.random() * 0.8,
      age: 0, color, size: 3 + Math.random() * 5,
    });
  }
}

function completeQuest() {
  const quest = currentQuest();
  if (!quest) return;
  burst(state.hero.x, state.hero.y, "#ffd166", 34, 170);
  audio.chime("quest");
  state.questIndex += 1;
  const next = currentQuest();
  if (next) {
    toast("QUEST COMPLETE", `${quest.title}  →  ${next.title}`);
  }
}

function nearestResident() {
  let best = null; let bestDist = 150;
  for (const resident of RESIDENTS) {
    const dist = distanceBetween(state.hero.x, state.hero.y, resident.x, resident.y);
    if (dist < bestDist) { best = resident; bestDist = dist; }
  }
  return best;
}

function nearestBeacon() {
  let best = null; let bestDist = 190;
  for (const beacon of state.beacons) {
    const dist = distanceBetween(state.hero.x, state.hero.y, beacon.x, beacon.y);
    if (dist < bestDist) { best = beacon; bestDist = dist; }
  }
  return best;
}

function interact() {
  audio.ensureStarted();
  if (state.screen === "title") { startGame(); return; }
  if (state.screen === "victory") { state.screen = "playing"; return; }
  if (state.dialogue) { state.dialogue = null; return; }
  const beacon = nearestBeacon();
  if (beacon && !beacon.lit && !state.riding) {
    beacon.lit = true;
    burst(beacon.x, beacon.y - 120, "#ffb35c", 44, 190);
    audio.chime("beacon");
    const lit = state.beacons.filter((item) => item.lit).length;
    toast("BEACON LIT", `${beacon.name} burns again (${lit}/3)`);
    if (currentQuest()?.id === "beacons" && lit === 3) completeQuest();
    return;
  }
  const wagonDist = distanceBetween(state.hero.x, state.hero.y, state.wagon.x, state.wagon.y);
  if (state.riding) {
    state.riding = false;
    state.hero.x = state.wagon.x - 90;
    state.hero.y = state.wagon.y + 70;
    toast("ON FOOT", "The wagon waits where you leave it");
    audio.chime("ride");
    return;
  }
  if (wagonDist < 230) {
    state.riding = true;
    audio.chime("ride");
    toast("EMBER-WAGON", "Hold WASD to drive — she is faster on the road");
    return;
  }
  const resident = nearestResident();
  if (resident) {
    state.dialogue = resident;
    state.talkedTo.add(resident.name);
    audio.chime("talk");
    if (currentQuest()?.id === "elder" && resident.name === "Elder Marigold") {
      completeQuest();
    }
    if (!state.talkedTo.has(`${resident.name}-coin`)) {
      state.talkedTo.add(`${resident.name}-coin`);
      state.coins += 3;
    }
  }
}

function startGame() {
  state.screen = "playing";
  state.hero.x = 1330; state.hero.y = 2420;
  state.hero.vx = 0; state.hero.vy = 0; state.hero.facing = 1;
  state.wagon.x = 1520; state.wagon.y = 2520;
  state.camera.x = 1420; state.camera.y = 2400;
  state.dayPhase = 0.30;
  audio.ensureStarted();
  toast("CHAPTER ONE", "The Darkened Road — find Elder Marigold");
}

function regionAt(x, y) {
  let best = null; let bestDist = 620;
  for (const place of LANDMARKS) {
    const dist = distanceBetween(x, y, place.x, place.y);
    if (dist < bestDist) { best = place; bestDist = dist; }
  }
  if (best) return best.name;
  if (x > 4000 && y < 1100) return "The Snowfields";
  if (x > 4100 && y < 2300) return "Ember Desert";
  if (x < 1500 && y < 2400) return "The Listening Woods";
  if (y > 3000 && x > 3400) return "Saltmere Coast";
  if (x < 1300 && y < 900) return "Cindervault Slopes";
  return "The Crown Road";
}

function inWater(x, y) {
  if (x > 3900 && y > 3220) return true;
  if (distanceBetween(x, y, 520, 2920) < 360) return true;
  return false;
}

function updateHero(dt) {
  let ix = 0; let iy = 0;
  if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
  if (keys.has("d") || keys.has("arrowright")) ix += 1;
  if (keys.has("w") || keys.has("arrowup")) iy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) iy += 1;
  if ((ix || iy) && mouseWaypoint) mouseWaypoint = null;
  if (!ix && !iy && mouseWaypoint) {
    const dx = mouseWaypoint.x - state.hero.x;
    const dy = mouseWaypoint.y - state.hero.y;
    if (Math.hypot(dx, dy) < 46) mouseWaypoint = null;
    else { ix = dx; iy = dy; }
  }
  const len = Math.hypot(ix, iy);
  const sprinting = (keys.has("shift")) && state.stamina > 0.04 && len > 0;
  let speed = state.riding ? 560 : sprinting ? 400 : 248;
  if (!state.riding && inWater(state.hero.x, state.hero.y)) speed *= 0.55;
  if (sprinting && !state.riding) state.stamina = Math.max(0, state.stamina - dt * 0.30);
  else state.stamina = Math.min(1, state.stamina + dt * 0.20);

  if (len > 0) {
    const nx = ix / len; const ny = iy / len;
    const ease = state.riding ? 3.2 : 9;
    state.hero.vx += (nx * speed - state.hero.vx) * Math.min(1, dt * ease);
    state.hero.vy += (ny * speed - state.hero.vy) * Math.min(1, dt * ease);
    if (Math.abs(nx) > 0.12) state.hero.facing = nx > 0 ? 1 : -1;
  } else {
    const friction = state.riding ? 2.1 : 8;
    state.hero.vx -= state.hero.vx * Math.min(1, dt * friction);
    state.hero.vy -= state.hero.vy * Math.min(1, dt * friction);
  }
  state.hero.x = Math.max(90, Math.min(WORLD.width - 90, state.hero.x + state.hero.vx * dt));
  state.hero.y = Math.max(150, Math.min(WORLD.height - 80, state.hero.y + state.hero.vy * dt));
  state.hero.speed = Math.hypot(state.hero.vx, state.hero.vy);
  state.hero.walkPhase += dt * (state.hero.speed * 0.045);
  if (state.riding) {
    state.wagon.x = state.hero.x;
    state.wagon.y = state.hero.y;
    state.wagon.facing = state.hero.facing;
    state.wagon.speed = state.hero.speed;
    state.wagon.wheelPhase += dt * state.hero.speed * 0.028;
    if (state.hero.speed > 200 && Math.random() < 0.35) {
      state.particles.push({
        x: state.hero.x - state.hero.facing * 80, y: state.hero.y,
        vx: -state.hero.vx * 0.14 + (Math.random() - 0.5) * 40,
        vy: -30 - Math.random() * 40,
        life: 0.7, age: 0, color: "rgba(216,190,150,0.8)", size: 5 + Math.random() * 6,
      });
    }
  } else {
    state.wagon.speed = 0;
  }
  // Camera glides after the hero, looking a little ahead of travel.
  const lookX = state.hero.x + state.hero.vx * 0.34;
  const lookY = state.hero.y + state.hero.vy * 0.22;
  state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 3.4);
  state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 3.4);
  state.camera.x = Math.max(560, Math.min(WORLD.width - 560, state.camera.x));
  state.camera.y = Math.max(430, Math.min(WORLD.height - 330, state.camera.y));
}

function updateWorld(dt) {
  state.elapsed += dt;
  state.dayPhase = (state.dayPhase + dt / 240) % 1;
  // Weather drifts in and out on a slow, readable rhythm.
  const weatherCycle = Math.sin(state.elapsed * 0.021 - 2.2);
  state.rainTarget = weatherCycle > 0.72 ? Math.min(1, (weatherCycle - 0.72) * 3.4) : 0;
  state.rain += (state.rainTarget - state.rain) * Math.min(1, dt * 0.5);
  state.regionName = regionAt(state.hero.x, state.hero.y);

  for (const place of LANDMARKS) {
    if (!state.discovered.has(place.id)
      && distanceBetween(state.hero.x, state.hero.y, place.x, place.y) < 470) {
      state.discovered.add(place.id);
      toast("LANDMARK DISCOVERED", place.name);
      audio.chime("coin");
    }
  }
  for (const shard of state.shardsLeft) {
    if (!shard.taken && distanceBetween(state.hero.x, state.hero.y, shard.x, shard.y) < 96) {
      shard.taken = true;
      state.shards += 1;
      state.coins += 10;
      burst(shard.x, shard.y, "#ffd166", 36, 160);
      audio.chime("shard");
      toast("SUN SHARD", `${state.shards} of 5 fallen suns gathered`);
      if (currentQuest()?.id === "shards" && state.shards === 5) completeQuest();
    }
  }
  for (const coin of state.coinTrail) {
    if (!coin.taken && distanceBetween(state.hero.x, state.hero.y, coin.x, coin.y) < 70) {
      coin.taken = true;
      state.coins += 1;
      burst(coin.x, coin.y, "#ffe9a8", 8, 70);
      audio.chime("coin");
    }
  }
  const quest = currentQuest();
  if (quest?.id === "wagon" && state.riding
    && distanceBetween(state.hero.x, state.hero.y, 3050, 1750) < 300) {
    completeQuest();
  }
  if (quest?.id === "harbor"
    && distanceBetween(state.hero.x, state.hero.y, 4250, 2950) < 330) {
    completeQuest();
  }
  if (quest?.id === "crown"
    && distanceBetween(state.hero.x, state.hero.y, 3980, 760) < 300) {
    completeQuest();
    state.screen = "victory";
    audio.chime("victory");
    burst(state.hero.x, state.hero.y - 80, "#ffd166", 90, 260);
  }
  for (const deer of DEER_HERD) {
    const heroDist = distanceBetween(state.hero.x, state.hero.y, deer.x, deer.y);
    if (heroDist < 300) {
      deer.tx = deer.x + (deer.x - state.hero.x) * 1.6;
      deer.ty = deer.y + (deer.y - state.hero.y) * 1.6;
      deer.wanderAt = state.time + 1.6;
    } else if (state.time > deer.wanderAt) {
      deer.tx = deer.homeX + (Math.random() - 0.5) * 620;
      deer.ty = deer.homeY + (Math.random() - 0.5) * 420;
      deer.wanderAt = state.time + 3 + Math.random() * 4;
    }
    const dx = deer.tx - deer.x; const dy = deer.ty - deer.y;
    const dist = Math.hypot(dx, dy);
    deer.moving = dist > 26;
    if (deer.moving) {
      const deerSpeed = heroDist < 300 ? 300 : 74;
      deer.x += (dx / dist) * deerSpeed * dt;
      deer.y += (dy / dist) * deerSpeed * dt;
      deer.facing = dx >= 0 ? 1 : -1;
      deer.phase += dt * (heroDist < 300 ? 13 : 6);
    }
  }
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 190 * dt;
  }
  state.particles = state.particles.filter((particle) => particle.age < particle.life);
  audio.updateMusic(state.time, state.dayPhase > 0.8 ? 1 : 0);
}

function promptText() {
  if (state.screen !== "playing" || state.dialogue || state.mapOpen) return null;
  const beacon = nearestBeacon();
  if (beacon && !beacon.lit && !state.riding) return `E — Light ${beacon.name}`;
  if (state.riding) return "Driving the ember-wagon · E to hop off";
  if (distanceBetween(state.hero.x, state.hero.y, state.wagon.x, state.wagon.y) < 230) {
    return "E — Ride Bram's ember-wagon";
  }
  const resident = nearestResident();
  if (resident) return `E — Talk with ${resident.name}`;
  return null;
}

function drawParticles(proj) {
  for (const particle of state.particles) {
    const alpha = 1 - particle.age / particle.life;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(proj.x(particle.x, particle.y), proj.y(particle.y), particle.size * proj.depth(particle.y) * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function render() {
  const proj = makeProjector(view, state.camera);
  const pal = drawSky(ctx, view, state.camera, state.time, state.dayPhase);
  drawGround(ctx, view, proj, state.time, pal);
  drawRiverAndRoads(ctx, proj, state.time);
  drawFlowers(ctx, proj, state.time);
  drawBirdFlock(ctx, view, state.time, state.camera);

  // Painter's order: everything sorted by its feet on the valley floor.
  const drawList = collectScenery(proj)
    // Foliage parts around the hero so she is never swallowed by a tree.
    .filter((item) => !((item.kind === "tree" || item.kind === "pine")
      && distanceBetween(state.hero.x, state.hero.y, item.data.x, item.data.y) < 190
      && item.data.y > state.hero.y - 60))
    .map((item) => ({
      y: item.y, draw: () => drawSceneryItem(ctx, proj, item, state.time),
    }));
  for (const resident of RESIDENTS) {
    if (!proj.onScreen(resident.x, resident.y)) continue;
    drawList.push({
      y: resident.y,
      draw: () => drawResident(ctx, proj.x(resident.x, resident.y), proj.y(resident.y), proj.depth(resident.y), resident, state.time),
    });
  }
  for (const deer of DEER_HERD) {
    if (!proj.onScreen(deer.x, deer.y)) continue;
    drawList.push({
      y: deer.y,
      draw: () => drawDeer(ctx, proj.x(deer.x, deer.y), proj.y(deer.y), proj.depth(deer.y) * 0.92, deer, state.time),
    });
  }
  for (const shard of state.shardsLeft) {
    if (shard.taken || !proj.onScreen(shard.x, shard.y)) continue;
    drawList.push({
      y: shard.y,
      draw: () => drawSunShard(ctx, proj.x(shard.x, shard.y), proj.y(shard.y), proj.depth(shard.y), state.time, shard.index),
    });
  }
  for (const beacon of state.beacons) {
    if (!proj.onScreen(beacon.x, beacon.y, 420)) continue;
    drawList.push({
      y: beacon.y,
      draw: () => drawBeacon(ctx, proj.x(beacon.x, beacon.y), proj.y(beacon.y), proj.depth(beacon.y), beacon, state.time),
    });
  }
  for (const coin of state.coinTrail) {
    if (coin.taken || !proj.onScreen(coin.x, coin.y, 60)) continue;
    drawList.push({
      y: coin.y,
      draw: () => {
        const sx = proj.x(coin.x, coin.y);
        const sy = proj.y(coin.y) - 16 * proj.depth(coin.y) + Math.sin(state.time * 3 + coin.x) * 3;
        const squash = Math.abs(Math.cos(state.time * 3.4 + coin.x * 0.1));
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8 * proj.depth(coin.y) * (0.3 + squash * 0.7), 10 * proj.depth(coin.y), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#c98a1e"; ctx.lineWidth = 2; ctx.stroke();
      },
    });
  }
  if (!state.riding) {
    drawList.push({
      y: state.wagon.y,
      draw: () => drawWagon(ctx, proj.x(state.wagon.x, state.wagon.y), proj.y(state.wagon.y), proj.depth(state.wagon.y), state.wagon, state.time),
    });
    drawList.push({
      y: state.hero.y,
      draw: () => drawHero(ctx, proj.x(state.hero.x, state.hero.y), proj.y(state.hero.y), proj.depth(state.hero.y) * 1.14, state.hero, state.time),
    });
  } else {
    drawList.push({
      y: state.hero.y,
      draw: () => {
        drawWagon(ctx, proj.x(state.wagon.x, state.wagon.y), proj.y(state.wagon.y), proj.depth(state.wagon.y), state.wagon, state.time);
        const seatHero = { ...state.hero, speed: 0 };
        drawHero(
          ctx,
          proj.x(state.hero.x, state.hero.y) - state.hero.facing * 26 * proj.depth(state.hero.y),
          proj.y(state.hero.y) - 58 * proj.depth(state.hero.y),
          proj.depth(state.hero.y) * 0.88, seatHero, state.time,
        );
      },
    });
  }
  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.draw();
  drawParticles(proj);

  // Lantern pulse ring reveals what glitters nearby.
  const pulseAge = state.time - state.pulseAt;
  if (pulseAge < 1.4) {
    const radius = pulseAge * 460;
    ctx.save();
    ctx.strokeStyle = `rgba(255,205,110,${0.65 * (1 - pulseAge / 1.4)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(proj.x(state.hero.x, state.hero.y), proj.y(state.hero.y) - 30, radius * proj.scale, radius * proj.scale * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const target = questTarget();
  if (target && state.screen === "playing") {
    if (proj.onScreen(target.x, target.y, 40)) {
      drawObjectiveBeacon(ctx, proj.x(target.x, target.y), proj.y(target.y), state.time, target.label);
    } else {
      const angle = Math.atan2(
        (target.y - state.hero.y) * 0.58, target.x - state.hero.x,
      );
      drawEdgeArrow(ctx, view, angle, target.label);
    }
  }

  const heroScreen = { x: proj.x(state.hero.x, state.hero.y), y: proj.y(state.hero.y) };
  drawWeatherAndNight(ctx, view, {
    night: pal.night, rain: state.rain, heroScreen,
  }, state.time);

  if (state.screen === "title") {
    drawTitleScreen(ctx, view, state.time);
    return;
  }
  if (state.screen === "victory") {
    drawVictoryScreen(ctx, view, {
      ...state, beaconsLit: state.beacons.filter((beacon) => beacon.lit).length,
    }, state.time);
    return;
  }
  if (state.mapOpen) {
    drawFullMap(ctx, view, {
      hero: state.hero, wagon: state.wagon, beacons: state.beacons,
      shardsLeft: state.shardsLeft.filter((shard) => !shard.taken),
      questTarget: target, quest: currentQuest(),
    }, state.time);
    return;
  }
  const heading = (Math.atan2(state.hero.vx, -state.hero.vy) * 180 / Math.PI + 360) % 360;
  drawCompass(ctx, view, state.hero.speed > 12 ? heading : 90);
  drawQuestTracker(ctx, view, {
    quest: currentQuest(),
    questIndex: state.questIndex,
    questDistance: target
      ? distanceBetween(state.hero.x, state.hero.y, target.x, target.y) / 10 : null,
  });
  drawStatusBars(ctx, view, state);
  drawMinimap(ctx, view, {
    hero: state.hero, wagon: state.wagon, beacons: state.beacons,
    shardsLeft: state.shardsLeft.filter((shard) => !shard.taken),
    questTarget: target, regionName: state.regionName,
  }, state.time);
  drawToast(ctx, view, state.toast, state.time);
  drawPrompt(ctx, view, promptText());
  drawDialogue(ctx, view, state.dialogue);
  if (state.mapOpen) {
    drawFullMap(ctx, view, {
      hero: state.hero, wagon: state.wagon, beacons: state.beacons,
      shardsLeft: state.shardsLeft.filter((shard) => !shard.taken),
      questTarget: target, quest: currentQuest(),
    }, state.time);
  }
  if (state.helpOpen) drawHelpOverlay(ctx, view);
  if (state.screen === "victory") {
    drawVictoryScreen(ctx, view, {
      ...state, beaconsLit: state.beacons.filter((beacon) => beacon.lit).length,
    }, state.time);
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  state.time += dt;
  if (state.screen === "playing" && !state.mapOpen && !state.helpOpen && !state.dialogue) {
    updateHero(dt);
    updateWorld(dt);
  } else if (state.screen === "title") {
    // A slow establishing pan across the vale behind the title.
    state.camera.x = 1750 + Math.sin(state.time * 0.055) * 620;
    state.camera.y = 2250 + Math.cos(state.time * 0.04) * 260;
    state.hero.x = state.camera.x - 180;
    state.hero.y = state.camera.y + 130;
    state.hero.facing = 1;
    state.wagon.x = state.hero.x + 210;
    state.wagon.y = state.hero.y + 36;
    state.dayPhase = 0.30 + Math.sin(state.time * 0.02) * 0.05;
  }
  render();
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=cover|map|wagon|night places the hero in a
// real moment of the game so the dossier shows the world at its best.
function stageShot(name) {
  state.screen = "playing";
  for (const place of LANDMARKS) state.discovered.add(place.id);
  if (name === "cover") {
    state.hero.x = 2040; state.hero.y = 2660; state.hero.facing = 1;
    state.wagon.x = 2360; state.wagon.y = 2620; state.wagon.facing = 1;
    state.camera.x = 2080; state.camera.y = 2420;
    state.questIndex = 1; state.shards = 2;
    state.shardsLeft[0].taken = true; state.shardsLeft[2].taken = true;
    state.coins = 27; state.dayPhase = 0.34;
    toast("CHAPTER TWO", "Five Fallen Suns — follow the golden thread");
  } else if (name === "map") {
    state.hero.x = 2620; state.hero.y = 2050; state.hero.facing = 1;
    state.wagon.x = 2820; state.wagon.y = 2140;
    state.camera.x = 2620; state.camera.y = 2050;
    state.questIndex = 3; state.shards = 5;
    state.shardsLeft.forEach((shard) => { shard.taken = true; });
    state.beacons[0].lit = true;
    state.coins = 64; state.dayPhase = 0.42; state.mapOpen = true;
  } else if (name === "wagon") {
    state.hero.x = 3720; state.hero.y = 2720; state.hero.facing = 1;
    state.wagon.x = 3720; state.wagon.y = 2720; state.wagon.facing = 1;
    state.wagon.speed = 520; state.hero.speed = 520;
    state.riding = true;
    state.camera.x = 3860; state.camera.y = 2700;
    state.questIndex = 4; state.shards = 5;
    state.shardsLeft.forEach((shard) => { shard.taken = true; });
    state.beacons.forEach((beacon) => { beacon.lit = true; });
    state.coins = 88; state.dayPhase = 0.71;
    toast("CHAPTER FIVE", "Salt and Lanterns — Saltmere Harbor ahead");
  } else if (name === "night") {
    state.hero.x = 3720; state.hero.y = 1280; state.hero.facing = 1;
    state.wagon.x = 3380; state.wagon.y = 1320; state.wagon.facing = 1;
    state.camera.x = 3780; state.camera.y = 1080;
    state.questIndex = 5; state.shards = 5;
    state.shardsLeft.forEach((shard) => { shard.taken = true; });
    state.beacons.forEach((beacon) => { beacon.lit = true; });
    state.coins = 112; state.dayPhase = 0.88;
    toast("FINAL CHAPTER", "The Sunken Crown — raise it under the stars");
  }
  state.regionName = regionAt(state.hero.x, state.hero.y);
}

const params = new URLSearchParams(window.location.search);
if (params.has("shot")) stageShot(params.get("shot"));

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) {
    event.preventDefault();
  }
  keys.add(key === " " ? "space" : key);
  if (key === "shift") keys.add("shift");
  audio.ensureStarted();
  if (key === "enter") {
    if (state.screen === "title") startGame();
    else if (state.screen === "victory") state.screen = "playing";
  }
  if (key === "e") interact();
  if (key === "m" || key === "tab") {
    if (state.screen === "playing") state.mapOpen = !state.mapOpen;
  }
  if (key === "h") state.helpOpen = !state.helpOpen;
  if (key === "escape") {
    state.mapOpen = false; state.helpOpen = false; state.dialogue = null;
  }
  if (key === " ") {
    state.pulseAt = state.time;
    audio.chime("pulse");
    const near = state.shardsLeft.filter((shard) => !shard.taken
      && distanceBetween(state.hero.x, state.hero.y, shard.x, shard.y) < 900);
    if (near.length) toast("LANTERN PULSE", `A sun shard glitters ${Math.round(distanceBetween(state.hero.x, state.hero.y, near[0].x, near[0].y) / 10)} paces away`);
  }
  if (key === "r" && state.screen === "victory") {
    state = freshState();
    startGame();
  }
  const travelStops = ["village", "market", "windmill", "harbor", "castle", "shrine"];
  const stopIndex = ["1", "2", "3", "4", "5", "6"].indexOf(key);
  if (stopIndex >= 0 && state.screen === "playing") {
    const place = LANDMARKS.find((item) => item.id === travelStops[stopIndex]);
    if (place && state.discovered.has(place.id)) {
      state.hero.x = place.x + 120; state.hero.y = place.y + 160;
      state.camera.x = state.hero.x; state.camera.y = state.hero.y;
      if (state.riding) { state.wagon.x = state.hero.x; state.wagon.y = state.hero.y; }
      toast("LANTERN ROAD", `You arrive at ${place.name}`);
      audio.chime("pulse");
    } else if (place) {
      toast("UNDISCOVERED", `${place.name} is not lit for you yet — walk there first`);
    }
  }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === " " ? "space" : key);
  if (key === "shift") keys.delete("shift");
});
canvas.addEventListener("pointerdown", (event) => {
  audio.ensureStarted();
  if (state.screen === "title") { startGame(); return; }
  if (state.screen !== "playing" || state.mapOpen) return;
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (view.w / rect.width);
  const sy = (event.clientY - rect.top) * (view.h / rect.height);
  const scale = view.w / 1480;
  mouseWaypoint = {
    x: state.camera.x + (sx - view.w / 2) / scale,
    y: state.camera.y + (sy - view.h * 0.60) / (scale * 0.58),
  };
  burst(mouseWaypoint.x, mouseWaypoint.y, "#ffe9a8", 10, 60);
});

// A small handle for play-testing tools; the game needs nothing external.
window.__lanternvale = {
  get state() { return state; },
  stageShot,
  interact,
};

requestAnimationFrame(frame);
