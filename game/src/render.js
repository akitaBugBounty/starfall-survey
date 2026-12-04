// Starfall Survey: all canvas drawing. One job: turn state + world
// into one readable frame — star map, ship, planets, HUD numbers,
// discovery log, scan panel and end screens. No game rules here.

import {
  COLORS, CANVAS_WIDTH, CANVAS_HEIGHT, MAP_TOP, MAP_RIGHT, MAP_BOTTOM,
  HUD_LEFT, HUD_RIGHT, LOG_TOP, BUTTONS, TUNING,
} from './config.js';
import { formatClock, currentSite } from './state.js';
import { cosmeticRng } from './rng.js';

const stars = buildStars();
const nebulae = buildNebulae();

function buildStars() {
  const rng = cosmeticRng(TUNING.seed, 'stars');
  const list = [];
  for (let i = 0; i < 220; i++) {
    list.push({
      x: rng.range(0, CANVAS_WIDTH),
      y: rng.range(0, CANVAS_HEIGHT),
      r: rng.range(0.6, 2.1),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  return list;
}

function buildNebulae() {
  const rng = cosmeticRng(TUNING.seed, 'nebulae');
  const list = [];
  const cols = [COLORS.nebulaA, COLORS.nebulaB, COLORS.nebulaC, COLORS.nebulaA];
  for (let i = 0; i < 6; i++) {
    list.push({
      x: rng.range(0, MAP_RIGHT),
      y: rng.range(MAP_TOP, MAP_BOTTOM),
      r: rng.range(90, 190),
      color: cols[i % cols.length],
    });
  }
  return list;
}

export function drawGame(ctx, state, world, time) {
  drawBackground(ctx, time);
  drawTopBar(ctx, state, world);
  drawStarMap(ctx, state, world, time);
  drawHud(ctx, state, world);
  drawDiscoveryLog(ctx, state);
  if (state.scanResult && !state.over) drawScanPanel(ctx, state);
  if (state.stormActive) drawStormBanner(ctx);
  if (state.paused && !state.over && !state.shotMode) drawPausedOverlay(ctx);
  if (state.over) drawEndScreen(ctx, state, world);
}

function drawBackground(ctx, time) {
  ctx.fillStyle = COLORS.spaceDeep;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 8, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of stars) {
    const a = 0.45 + 0.4 * Math.sin(time * 1.4 + s.tw);
    ctx.globalAlpha = Math.max(0.15, a);
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state, world) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.92)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, MAP_TOP);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, MAP_TOP + 0.5);
  ctx.lineTo(CANVAS_WIDTH, MAP_TOP + 0.5);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STARFALL SURVEY', 18, 24);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Chart 9 sites  •  Find the Ancient Beacon', 268, 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`MISSION ${formatClock(state.missionMinutes)}`, 880, 24);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(`SCORE ${Math.max(0, state.score)}`, 1080, 24);
  ctx.fillStyle = state.muted ? COLORS.warn : COLORS.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(state.muted ? 'MUTED (M)' : 'SOUND ON (M)', 1262, 24);
  ctx.textAlign = 'left';
}

function drawStarMap(ctx, state, world, time) {
  // Map frame.
  ctx.fillStyle = 'rgba(7, 12, 28, 0.55)';
  ctx.fillRect(0, MAP_TOP, MAP_RIGHT, MAP_BOTTOM - MAP_TOP);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(0.5, MAP_TOP + 0.5, MAP_RIGHT - 1, MAP_BOTTOM - MAP_TOP - 1);

  // System labels.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const sys of world.systems) {
    ctx.fillStyle = sys.color;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.globalAlpha = 0.9;
    ctx.fillText(sys.name, sys.labelX, sys.labelY);
  }
  ctx.globalAlpha = 1;

  // Solar storm zone.
  const z = world.stormZone;
  ctx.fillStyle = 'rgba(255, 176, 32, 0.10)';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.strokeStyle = 'rgba(255, 176, 32, 0.45)';
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(z.x, z.y, z.w, z.h);
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.warn;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('SOLAR STORM ZONE', z.x + 8, z.y + 18);

  // Warp routes between charted sites and the current site.
  const here = currentSite(state, world);
  ctx.strokeStyle = COLORS.route;
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.5;
  for (const site of world.sites) {
    if (site.id === here.id) continue;
    ctx.beginPath();
    ctx.moveTo(here.x, here.y);
    ctx.lineTo(site.x, site.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Asteroid field.
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(time * 0.15 * a.spin + a.spin);
    ctx.fillStyle = '#8a7f74';
    ctx.strokeStyle = '#5c534a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = a.r * (0.75 + 0.25 * Math.sin(i * 2.3 + a.spin));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('ASTEROID FIELD', 600, 132);

  // Sites.
  for (const site of world.sites) {
    drawSite(ctx, state, site, time, site.id === here.id);
  }

  drawShip(ctx, state, time);

  // Map footer hint.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD / arrows: fly   •   Click a site to warp (costs fuel)   •   SPACE: scan   •   P: pause   •   R: restart', 18, MAP_BOTTOM - 12);

  // Warp flash.
  if (state.warpFlash > 0) {
    ctx.globalAlpha = state.warpFlash * 0.35;
    ctx.fillStyle = COLORS.accent2;
    ctx.fillRect(0, MAP_TOP, MAP_RIGHT, MAP_BOTTOM - MAP_TOP);
    ctx.globalAlpha = 1;
  }
}

function drawSite(ctx, state, site, time, isCurrent) {
  // Glow for the beacon and for the current site.
  if (site.kind === 'beacon' || isCurrent) {
    const pulse = 0.5 + 0.25 * Math.sin(time * 2.4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Body.
  ctx.fillStyle = site.color;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface detail: darker cap + crater dots, deterministic per site.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(site.x - site.radius * 0.3, site.y - site.radius * 0.35, site.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(site.x + site.radius * 0.35, site.y + site.radius * 0.3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(site.x - site.radius * 0.1, site.y + site.radius * 0.45, 3, 0, Math.PI * 2);
  ctx.fill();
  // Ring for planets.
  if (site.kind === 'planet') {
    ctx.strokeStyle = 'rgba(234,240,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius + 10, (site.radius + 10) * 0.36, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Beacon rays.
  if (site.kind === 'beacon') {
    ctx.strokeStyle = COLORS.beacon;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const ang = time * 0.8 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(site.x + Math.cos(ang) * (site.radius + 6), site.y + Math.sin(ang) * (site.radius + 6));
      ctx.lineTo(site.x + Math.cos(ang) * (site.radius + 22), site.y + Math.sin(ang) * (site.radius + 22));
      ctx.stroke();
    }
  }
  // Charted tick.
  if (site.charted) {
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✓', site.x - site.radius - 14, site.y - site.radius - 6);
  }
  // Label.
  ctx.textAlign = 'center';
  ctx.fillStyle = isCurrent ? COLORS.textBright : COLORS.text;
  ctx.font = `${isCurrent ? 'bold 16px' : 'bold 14px'} system-ui, sans-serif`;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  const labelY = site.y + site.radius + 20;
  ctx.strokeText(site.name, site.x, labelY);
  ctx.fillText(site.name, site.x, labelY);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  const sub = site.kind.toUpperCase() + (site.scanned > 0 ? `  •  SCANNED ×${site.scanned}` : '  •  UNSCANNED');
  ctx.strokeText(sub, site.x, labelY + 16);
  ctx.fillText(sub, site.x, labelY + 16);
  ctx.textAlign = 'left';
}

function drawShip(ctx, state, time) {
  const s = state.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle + Math.PI / 2);
  // Engine flame when thrusting.
  if (s.thrusting) {
    const flick = 14 + 6 * Math.sin(time * 30);
    ctx.fillStyle = COLORS.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a pointed survey ship silhouette.
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(11, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.accent2;
  ctx.beginPath();
  ctx.arc(0, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(-11, 8, 5, 6);
  ctx.fillRect(6, 8, 5, 6);
  ctx.restore();
  // Ship tag.
  ctx.fillStyle = COLORS.textBright;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeText('SS STARFALL', s.x, s.y - 30);
  ctx.fillText('SS STARFALL', s.x, s.y - 30);
  ctx.textAlign = 'left';
}

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 6);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1a2444';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawHud(ctx, state, world) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(HUD_LEFT, MAP_TOP, HUD_RIGHT - HUD_LEFT, MAP_BOTTOM - MAP_TOP);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(HUD_LEFT + 0.5, MAP_TOP + 0.5, HUD_RIGHT - HUD_LEFT - 1, MAP_BOTTOM - MAP_TOP - 1);
  const x = HUD_LEFT + 28;
  const w = HUD_RIGHT - HUD_LEFT - 56;

  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('SHIP STATUS', x, MAP_TOP + 30);

  bar(ctx, x, MAP_TOP + 52, w, 18, state.fuel / state.maxFuel, COLORS.fuel, 'FUEL', `${Math.ceil(state.fuel)} / ${state.maxFuel}`);
  bar(ctx, x, MAP_TOP + 102, w, 18, state.hull / state.maxHull, COLORS.hull, 'HULL', `${Math.ceil(state.hull)} / ${state.maxHull}`);

  const here = currentSite(state, world);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`LOCATION: ${here.name}`, x, MAP_TOP + 158);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(here.blurb, x, MAP_TOP + 180);

  // Resource figures — big and unmissable.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.salvage;
  ctx.fillText(`SALVAGE  ${state.salvage}`, x, MAP_TOP + 216);
  ctx.fillStyle = COLORS.data;
  ctx.fillText(`DATA  ${state.data}`, x + 190, MAP_TOP + 216);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(`CREDITS  ${state.credits}`, x, MAP_TOP + 246);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`CHARTED  ${state.chartedCount} / 9`, x + 190, MAP_TOP + 246);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Scanner Lv.${state.scannerLevel}   •   Beacon: ${state.beaconFound ? 'FOUND' : 'NOT FOUND'}`, x, MAP_TOP + 272);

  // Message line.
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '15px system-ui, sans-serif';
  wrapText(ctx, state.message, x, MAP_TOP + 296, w, 19);

  // Scan button.
  const b = BUTTONS.scan;
  ctx.fillStyle = state.scanCooldown > 0 ? '#22304f' : COLORS.accent2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.fillStyle = '#06101f';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.scanCooldown > 0 ? 'SCANNING…' : 'SCAN SITE  [SPACE]', b.x + b.w / 2, b.y + 29);
  ctx.textAlign = 'left';

  // Upgrade buttons (only meaningful at the outpost).
  const ups = [
    { rect: BUTTONS.upgradeFuel, label: `FUEL+25 (${TUNING.upgradeFuelCost} salv)`, kind: 'fuel' },
    { rect: BUTTONS.upgradeShield, label: `SHIELD+20 (${TUNING.upgradeShieldCost} salv)`, kind: 'shield' },
    { rect: BUTTONS.upgradeScanner, label: `SCAN Lv+1 (${TUNING.upgradeScannerCost} data)`, kind: 'scanner' },
  ];
  ctx.font = 'bold 12px system-ui, sans-serif';
  for (const u of ups) {
    const atOutpost = state.currentSiteId === 'outpost';
    ctx.fillStyle = atOutpost ? COLORS.panelLight : '#1a2444';
    roundRect(ctx, u.rect.x, u.rect.y, u.rect.w, u.rect.h, 6);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.strokeRect(u.rect.x + 0.5, u.rect.y + 0.5, u.rect.w - 1, u.rect.h - 1);
    ctx.fillStyle = atOutpost ? COLORS.text : COLORS.textDim;
    ctx.textAlign = 'center';
    ctx.fillText(u.label, u.rect.x + u.rect.w / 2, u.rect.y + 24);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Upgrades: dock at Halcyon Outpost.  P pause · R restart · M mute', BUTTONS.pauseHint.x, BUTTONS.pauseHint.y + 20);
}

function drawDiscoveryLog(ctx, state) {
  ctx.fillStyle = '#0a1024';
  ctx.fillRect(0, LOG_TOP, CANVAS_WIDTH, CANVAS_HEIGHT - LOG_TOP);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, LOG_TOP + 0.5);
  ctx.lineTo(CANVAS_WIDTH, LOG_TOP + 0.5);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', 18, LOG_TOP + 30);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Every scan, warp and hazard is recorded here.', 220, LOG_TOP + 30);
  ctx.font = '16px system-ui, sans-serif';
  const lines = state.log.slice(-6);
  lines.forEach((entry, i) => {
    const y = LOG_TOP + 62 + i * 30;
    ctx.fillStyle = COLORS.accent2;
    ctx.fillText(entry.stamp, 18, y);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(entry.text, 118, y);
  });
  if (lines.length === 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('No discoveries yet. Fly to a site and scan it.', 18, LOG_TOP + 62);
  }
}

function drawScanPanel(ctx, state) {
  const r = state.scanResult;
  if (!r) return;
  const x = 250;
  const y = 130;
  const w = 420;
  const h = 168;
  ctx.fillStyle = 'rgba(6, 16, 36, 0.96)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = r.beacon ? COLORS.beacon : COLORS.accent2;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = r.beacon ? COLORS.beacon : COLORS.accent2;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(r.beacon ? '★ ANCIENT BEACON ★' : 'SCAN RESULT', x + 20, y + 34);
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(r.siteName, x + 20, y + 62);
  ctx.fillStyle = COLORS.textBright;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(r.type, x + 20, y + 90);
  ctx.fillStyle = COLORS.salvage;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`+${r.reward.salvage} salvage   +${r.reward.data} data   +${r.reward.credits} credits`, x + 20, y + 118);
  if (r.hazard) {
    ctx.fillStyle = COLORS.bad;
    ctx.fillText('HAZARD: hull -6', x + 20, y + 144);
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(`Scan #${r.scanNumber} — press SPACE to scan again.`, x + 20, y + 144);
  }
}

function drawStormBanner(ctx) {
  // A slim strip under the top bar, clear of the system labels below it.
  ctx.fillStyle = 'rgba(255, 176, 32, 0.92)';
  ctx.fillRect(0, MAP_TOP, MAP_RIGHT, 20);
  ctx.fillStyle = '#1a1200';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ SOLAR STORM — FUEL DRAINING ⚠', MAP_RIGHT / 2, MAP_TOP + 15);
  ctx.textAlign = 'left';
}

function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = COLORS.textBright;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 8);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to resume  •  R to restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30);
  ctx.textAlign = 'left';
}

function drawEndScreen(ctx, state, world) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.66)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const win = state.outcome === 'win';
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? COLORS.beacon : COLORS.bad;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(
    win ? '★ SURVEY COMPLETE ★' : state.outcome === 'lose-fuel' ? 'STRANDED' : 'SHIP LOST',
    CANVAS_WIDTH / 2,
    300,
  );
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    win
      ? 'The Ancient Beacon sings and all 9 sites are charted. The sector is yours.'
      : state.outcome === 'lose-fuel'
        ? 'Fuel ran out among the stars. The survey ends unfinished.'
        : 'The hull gave out. The survey ends unfinished.',
    CANVAS_WIDTH / 2,
    344,
  );
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE ${Math.max(0, state.score)}   •   CHARTED ${state.chartedCount}/9   •   ${formatClock(state.missionMinutes)}`, CANVAS_WIDTH / 2, 392);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press R to fly again.', CANVAS_WIDTH / 2, 436);
  ctx.textAlign = 'left';
  void world;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line !== '') ctx.fillText(line, x, yy);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
