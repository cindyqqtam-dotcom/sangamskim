// Mobile navigation toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
}

// Lightbox for engineering drawings
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
document.querySelectorAll('[data-lightbox]').forEach(el => {
  el.addEventListener('click', () => {
    lightboxImg.src = el.dataset.lightbox;
    lightbox.classList.add('open');
  });
});
if (lightbox) {
  lightbox.addEventListener('click', () => lightbox.classList.remove('open'));
}

// Competitor Tabs
document.querySelectorAll('[data-comp]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-comp]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.comp-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const target = document.getElementById('comp-' + btn.dataset.comp);
    if (target) target.classList.add('active');
  });
});

// Business Model View Toggle (Simple vs Full Canvas)
document.querySelectorAll('[data-biz]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-biz]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.biz-view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    const target = document.getElementById('biz-' + btn.dataset.biz);
    if (target) target.classList.add('active');
  });
});

// Copy Pitch Script button
const copyBtn = document.getElementById('copyScriptBtn');
if (copyBtn) {
  copyBtn.addEventListener('click', () => {
    const txt = document.getElementById('pitchScript').innerText;
    navigator.clipboard.writeText(txt).then(() => {
      const old = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => copyBtn.textContent = old, 1800);
    }).catch(() => {
      copyBtn.textContent = 'Select & Copy Manually';
    });
  });
}

// ===== Interactive Prototype Simulator (SangamSkim v2.0 — SIDE-MOUNT) =====
const canvas = document.getElementById('scene');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const state = {
    mode: 'normal',
    season: 'post',
    mesh: 500,
    speedKnots: 2.0,
    durationMin: 30,
    clogPct: 15,
  };

  const colors = {
    PE: '#ef4444',
    PP: '#f59e0b',
    PS: '#7c3aed',
    Other: '#64748b',
    Debris: '#16a34a'
  };

  const particles = [];
  function spawnParticle(xStart) {
    const r = Math.random();
    let type = 'PE';
    if (r < 0.17) type = 'Debris';
    else if (r < 0.54) type = 'PE';
    else if (r < 0.79) type = 'PP';
    else if (r < 0.91) type = 'PS';
    else type = 'Other';
    return {
      type,
      x: xStart !== undefined ? xStart : Math.random() * 140,
      y: 150 + Math.random() * 180,
      size: type === 'Debris' ? 7 + Math.random() * 4 : 2.6 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    };
  }
  for (let i = 0; i < 65; i++) particles.push(spawnParticle(Math.random() * 820));

  let t = 0;

  function calcMetrics() {
    const v = state.speedKnots * 0.514444;
    const area = 0.25 * 0.10;
    const conc = state.season === 'post' ? 275 : 185;
    const retentionMap = { 2000: 0.20, 1000: 0.35, 500: 0.55, 333: 0.70 };
    const meshOpenFactor = { 2000: 0.52, 1000: 0.46, 500: 0.40, 333: 0.30 }[state.mesh];
    const clogFrac = state.clogPct / 100;
    const bypassOpen = state.clogPct >= 65 || state.mode === 'bypass';
    const eff = bypassOpen ? meshOpenFactor * 0.18 : meshOpenFactor * (1 - 0.65 * clogFrac);

    const Q_m3s = eff * area * v;
    const L_per_min = Q_m3s * 60000;
    const L_per_hour = L_per_min * 60;
    const L_per_trip = L_per_min * state.durationMin;
    const caught = L_per_trip * conc * retentionMap[state.mesh];

    const Cd = bypassOpen ? 0.72 : (0.52 + 0.58 * clogFrac);
    const dragN = 0.5 * 1000 * Cd * area * v * v;
    const dragKgf = dragN / 9.80665;

    document.getElementById('concLabel').textContent = conc + ' p/L';
    document.getElementById('meshLabel').textContent = state.mesh >= 1000 ? (state.mesh / 1000) + ' mm' : state.mesh + ' µm';
    document.getElementById('speedVal').textContent = `${state.speedKnots.toFixed(1)} knots (${v.toFixed(2)} m/s)`;
    document.getElementById('durVal').textContent = `${state.durationMin} min`;
    document.getElementById('clogVal').textContent = `${state.clogPct}%`;

    document.getElementById('outWater').textContent = `${Math.round(L_per_trip).toLocaleString()} L`;
    document.getElementById('outLph').textContent = `${Math.round(L_per_hour).toLocaleString()} L/hr (Seabin V5 = 25,000)`;
    document.getElementById('outCaught').textContent = `${Math.round(caught).toLocaleString()}`;
    document.getElementById('outRetain').textContent = `~${Math.round(retentionMap[state.mesh] * 100)}% retained (est.)`;
    document.getElementById('outDrag').textContent = `${dragN.toFixed(1)} N`;
    document.getElementById('outKgf').textContent = `${dragKgf.toFixed(2)} kgf (~water bottle at 0.8)`;

    const pill = document.getElementById('outBypass');
    const tip = document.getElementById('outClogTip');
    if (bypassOpen) {
      pill.textContent = 'OPEN (Safe Flow)';
      pill.className = 'status-pill alert';
      tip.textContent = 'Swap cartridge soon! Drag capped.';
    } else if (state.clogPct >= 40) {
      pill.textContent = 'HALF FULL (Watch)';
      pill.className = 'status-pill warn';
      tip.textContent = state.mesh === 333 ? '333 µm clogs quickly in silt!' : 'Plan dockside swap soon.';
    } else {
      pill.textContent = 'CLOSED (Normal)';
      pill.className = 'status-pill ok';
      tip.textContent = 'Smooth filtering & low drag.';
    }

    // Also update the QR phone mockup live so everything stays synchronized!
    const phoneWater = document.getElementById('phoneWater');
    const phoneCaught = document.getElementById('phoneCaught');
    if (phoneWater && phoneCaught) {
      phoneWater.textContent = `${Math.round(L_per_trip * 8).toLocaleString()} L`;
      phoneCaught.textContent = `${Math.round(caught * 8).toLocaleString()} particles`;
    }

    return { bypassOpen, v };
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function callout(x1, y1, x2, y2, text, align = 'left') {
    ctx.save();
    ctx.strokeStyle = '#0b253a';
    ctx.fillStyle = '#0b253a';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x1, y1, 3, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    const tx = align === 'left' ? x2 + 6 : align === 'right' ? x2 - 6 : x2;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(text, tx, y2);
    ctx.fillText(text, tx, y2);
    ctx.restore();
  }

  function arrow(x1, y1, x2, y2, color = '#0284c7', dashed = false) {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(ang - 0.45), y2 - 9 * Math.sin(ang - 0.45));
    ctx.lineTo(x2 - 9 * Math.cos(ang + 0.45), y2 - 9 * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function haloText(x, y, text, font, color, align = 'left') {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = align;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function render() {
    t += 0.03;
    const { bypassOpen, v } = calcMetrics();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const sky = ctx.createLinearGradient(0, 0, 0, 155);
    sky.addColorStop(0, '#eef7fb'); sky.addColorStop(1, '#dceff8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, canvas.width, 155);

    const water = ctx.createLinearGradient(0, 155, 0, 470);
    water.addColorStop(0, '#9bd4ea'); water.addColorStop(0.55, '#6cb4d1'); water.addColorStop(1, '#3d86a8');
    ctx.fillStyle = water; ctx.fillRect(0, 155, canvas.width, 315);

    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 12) {
      const wy = 155 + Math.sin(x * 0.025 + t * 2) * 2.6;
      if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    if (state.mode === 'lift') {
      ctx.fillStyle = '#e5c687';
      ctx.beginPath();
      ctx.moveTo(560, 470);
      ctx.quadraticCurveTo(640, 290, 840, 220);
      ctx.lineTo(840, 470);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.font = '700 13px -apple-system, sans-serif';
      ctx.fillText('SHALLOW SANDY GHAT', 635, 360);
    }

    // Wooden Sangam boat hull (side view, bow left)
    ctx.save();
    ctx.fillStyle = '#8b5a2b'; ctx.strokeStyle = '#5c3a1a'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(155, 92); ctx.lineTo(640, 92);
    ctx.quadraticCurveTo(680, 92, 695, 76);
    ctx.lineTo(665, 165);
    ctx.quadraticCurveTo(540, 185, 395, 186);
    ctx.quadraticCurveTo(235, 184, 175, 152);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(60,35,15,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(165, 120); ctx.lineTo(682, 120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(175, 148); ctx.lineTo(670, 148); ctx.stroke();

    // Iconic yellow canopy
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(290, 92); ctx.lineTo(290, 46); ctx.moveTo(540, 92); ctx.lineTo(540, 46); ctx.stroke();
    rr(265, 34, 300, 22, 6);
    ctx.fillStyle = '#facc15'; ctx.fill();
    ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.5; ctx.stroke();

    // QR Badge (moved forward of the side pod)
    rr(166, 98, 146, 32, 6);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = '#0e8a8a'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#0b253a'; ctx.fillRect(173, 104, 20, 20);
    ctx.fillStyle = '#fff';
    ctx.fillRect(176, 107, 5.5, 5.5); ctx.fillRect(184, 107, 5.5, 5.5); ctx.fillRect(176, 115, 5.5, 5.5);
    ctx.fillStyle = '#0e8a8a'; ctx.font = '700 10px -apple-system, sans-serif';
    ctx.fillText('ECO-BOAT • QR', 199, 112);
    ctx.fillStyle = '#475569'; ctx.font = '500 9px -apple-system, sans-serif';
    ctx.fillText('Live Catch Tracker', 199, 124);
    ctx.restore();

    // Inflow vectors at the waterline (side-mount intake)
    if (state.mode !== 'lift') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(196, 148); ctx.lineTo(318, 148); ctx.moveTo(196, 176); ctx.lineTo(318, 176); ctx.stroke();
      ctx.restore();
      arrow(196, 148, 314, 148, '#0369a1');
      arrow(196, 176, 314, 176, '#0369a1');
      haloText(196, 140, `${state.speedKnots.toFixed(1)} knots →`, '700 11.5px -apple-system, sans-serif', '#0b253a');
    }

    // ===== SIDE-POD ASSEMBLY (v2.0) =====
    // Rail clamps grip the gunwale (fixed)
    ctx.save();
    ctx.fillStyle = '#334155';
    rr(340, 82, 20, 28, 4); ctx.fill();
    rr(580, 82, 20, 28, 4); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(350, 88, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(590, 88, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    // Lift mode: pod slides straight up along the rail clamps
    if (state.mode === 'lift') ctx.translate(0, -56);

    // Lift pin (pivot hardware on the front clamp)
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(350, 114, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.stroke();

    // Pod body (straddles the waterline at y=155)
    ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    rr(330, 112, 280, 118, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(14, 138, 138, 0.14)';
    rr(336, 118, 268, 106, 9); ctx.fill();

    // Tapered diffuser exit
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(610, 126); ctx.lineTo(642, 148); ctx.lineTo(642, 192); ctx.lineTo(610, 214);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Intake mouth + grille (at the waterline, pod front face)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    rr(330, 140, 12, 52, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(334, 144); ctx.lineTo(334, 188);
    ctx.moveTo(338, 144); ctx.lineTo(338, 188);
    ctx.stroke();

    // Stage 1: 45° coarse guard (deflects debris OUTBOARD)
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(372, 120); ctx.lineTo(346, 224); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    for (let i = 1; i <= 5; i++) {
      const f = i / 6;
      ctx.beginPath(); ctx.arc(372 - 26 * f, 120 + 104 * f, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Stage 2: top-extract slide cartridge
    const swapOffset = state.mode === 'swap' ? (-50 + Math.sin(t * 2.5) * 8) : 0;
    const cx = 420, cy = 120 + swapOffset, cw = 50, ch = 96;
    rr(cx, cy, cw, ch, 6);
    ctx.fillStyle = 'rgba(14, 138, 138, 0.22)'; ctx.fill();
    ctx.strokeStyle = '#0e8a8a'; ctx.lineWidth = 3; ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)'; ctx.lineWidth = 1;
    const step = state.mesh === 2000 ? 12 : state.mesh === 1000 ? 9 : state.mesh === 500 ? 6 : 4;
    for (let my = cy + 6; my < cy + ch - 4; my += step) { ctx.beginPath(); ctx.moveTo(cx + 6, my); ctx.lineTo(cx + cw - 6, my); ctx.stroke(); }
    for (let mx = cx + 6; mx < cx + cw - 4; mx += step) { ctx.beginPath(); ctx.moveTo(mx, cy + 6); ctx.lineTo(mx, cy + ch - 6); ctx.stroke(); }

    if (state.clogPct > 20 || state.mode === 'bypass') {
      const alpha = Math.min(0.75, state.mode === 'bypass' ? 0.72 : state.clogPct / 120);
      ctx.fillStyle = `rgba(120, 82, 34, ${alpha})`;
      rr(cx + 4, cy + 8, cw - 8, (ch - 14) * Math.min(1, alpha + 0.15), 4); ctx.fill();
    }

    // Cartridge pull handle (top)
    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx + cw / 2, cy - 8, 11, Math.PI, 0); ctx.stroke();

    // Spring-loaded pressure-relief bypass flap (top of pod)
    ctx.save();
    ctx.translate(505, 110);
    if (bypassOpen) ctx.rotate(-0.62);
    ctx.fillStyle = bypassOpen ? '#ea580c' : '#334155';
    rr(0, -6, 60, 10, 4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(513, 104); ctx.lineTo(518, 97); ctx.lineTo(523, 104); ctx.lineTo(528, 97); ctx.lineTo(533, 104);
    ctx.stroke();

    if (bypassOpen && state.mode !== 'lift') {
      arrow(512, 128, 575, 84, '#ea580c', true);
      arrow(575, 84, 668, 122, '#ea580c', true);
    }
    if (state.mode !== 'lift') {
      arrow(650, 170, 726, 170, '#0284c7');
      const trapColors = ['#ef4444','#ef4444','#f59e0b','#7c3aed','#64748b'];
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = trapColors[i % trapColors.length];
        ctx.beginPath(); ctx.arc(cx + 10 + (i * 7) % 30, cy + 16 + (i * 19) % (ch - 26), 2.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // Animated river particulates
    if (state.mode !== 'lift') {
      const flowPx = 1.6 + v * 1.4;
      for (const p of particles) {
        p.x += flowPx;
        p.y += Math.sin(t * 2 + p.phase) * 0.25;
        // v2.0: debris hitting the side guard is deflected OUTBOARD (down & away)
        if (p.type === 'Debris' && p.x > 338 && p.x < 380 && p.y > 118 && p.y < 228) p.y += 2.8;
        // Bypass open: some flow skims over the top of the cartridge
        if (bypassOpen && p.type !== 'Debris' && p.x > 480 && p.x < 590 && p.y > 96 && p.y < 140) p.y -= 1.5;
        if (p.x > canvas.width + 15) Object.assign(p, spawnParticle(-10));
        ctx.fillStyle = colors[p.type];
        if (p.type === 'Debris') {
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.phase, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Technical callouts
    if (state.mode === 'normal' || state.mode === 'bypass') {
      callout(594, 84, 656, 46, 'Rail clamp + lift pin', 'left');
      haloText(660, 60, '(deck-level install — no drilling)', '500 10px -apple-system, sans-serif', '#475569');
      callout(540, 108, 600, 84, bypassOpen ? 'Bypass OPEN (drag capped!)' : 'Spring bypass flap', 'left');
      callout(352, 200, 300, 306, 'Stage 1: 5 mm guard — outboard deflection', 'right');
      callout(450, 216, 520, 318, `Stage 2: ${state.mesh >= 1000 ? state.mesh/1000+' mm' : state.mesh+' µm'} cartridge — lifts out, < 60 s`, 'left');
      callout(334, 186, 240, 250, 'Waterline intake (~10 cm submerged)', 'right');
      callout(646, 178, 700, 224, 'Clean-water exit', 'left');
      haloText(108, 218, 'Bow path stays clear — no debris pile-up', '600 11px -apple-system, sans-serif', '#15803d');
    } else if (state.mode === 'lift') {
      callout(540, 96, 584, 118, 'Pod lifted clear — intake above the waterline', 'left');
      callout(346, 118, 280, 148, 'Single-pin retraction', 'right');
    } else if (state.mode === 'swap') {
      callout(452, 78, 540, 66, 'Cartridge lifts out — pod stays mounted (< 60 s!)', 'left');
      callout(462, 216, 540, 330, 'Hand to kiosk: QR scan + weigh-in', 'left');
    }

    requestAnimationFrame(render);
  }

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      if (state.mode === 'bypass' && state.clogPct < 65) {
        state.clogPct = 80;
        document.getElementById('clog').value = 80;
      }
      if (state.mode === 'normal' && state.clogPct >= 65) {
        state.clogPct = 15;
        document.getElementById('clog').value = 15;
      }
    });
  });

  document.querySelectorAll('[data-season]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-season]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.season = btn.dataset.season;
    });
  });

  document.querySelectorAll('[data-mesh]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mesh]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mesh = Number(btn.dataset.mesh);
    });
  });

  document.getElementById('speed').addEventListener('input', e => state.speedKnots = Number(e.target.value));
  document.getElementById('dur').addEventListener('input', e => state.durationMin = Number(e.target.value));
  document.getElementById('clog').addEventListener('input', e => state.clogPct = Number(e.target.value));

  render();
}