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

// ===== Interactive Prototype Simulator =====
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
      y: 162 + Math.random() * 165,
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

    // Wooden Sangam boat hull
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

    // QR Badge
    rr(310, 100, 168, 36, 6);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = '#0e8a8a'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#0b253a'; ctx.fillRect(318, 107, 22, 22);
    ctx.fillStyle = '#fff';
    ctx.fillRect(321, 110, 6, 6); ctx.fillRect(331, 110, 6, 6); ctx.fillRect(321, 120, 6, 6);
    ctx.fillStyle = '#0e8a8a'; ctx.font = '700 10.5px -apple-system, sans-serif';
    ctx.fillText('ECO-BOAT • SCAN LIVE', 347, 116);
    ctx.fillStyle = '#475569'; ctx.font = '500 9.5px -apple-system, sans-serif';
    ctx.fillText('Filtering Ganga as you ride', 347, 129);
    ctx.restore();

    if (state.mode !== 'lift') {
      arrow(60, 250, 155, 250, '#0369a1');
      arrow(60, 290, 155, 290, '#0369a1');
      ctx.fillStyle = '#0b253a'; ctx.font = '700 12px -apple-system, sans-serif';
      ctx.fillText(`${state.speedKnots.toFixed(1)} knots →`, 62, 232);
    }

    const pivotX = 480, pivotY = 185;
    ctx.fillStyle = '#334155'; rr(pivotX - 10, 146, 20, 44, 4); ctx.fill();
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(pivotX, pivotY);
    if (state.mode === 'lift') ctx.rotate(-Math.PI * 0.48);

    const hx = -225, hy = 20, hw = 340, hh = 112;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy); ctx.lineTo(hx + hw - 55, hy);
    ctx.lineTo(hx + hw, hy + 24); ctx.lineTo(hx + hw, hy + hh - 24);
    ctx.lineTo(hx + hw - 55, hy + hh); ctx.lineTo(hx, hy + hh);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(14, 138, 138, 0.14)';
    ctx.fillRect(hx + 4, hy + 4, hw - 60, hh - 8);

    // Stage 1 coarse guard
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx + 42, hy + 6); ctx.lineTo(hx + 8, hy + hh - 4); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    for (let i = 1; i <= 5; i++) {
      const f = i / 6;
      ctx.beginPath(); ctx.arc(hx + 42 - 34 * f, hy + 6 + (hh - 10) * f, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Stage 2 cartridge
    const liftOffset = state.mode === 'swap' ? (-72 + Math.sin(t * 2.5) * 10) : 0;
    const cx = hx + 185, cy = hy + 10 + liftOffset, cw = 48, ch = hh - 20;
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

    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx + cw / 2, cy - 8, 11, Math.PI, 0); ctx.stroke();

    // Bypass flap
    ctx.save();
    ctx.translate(hx + 100, hy);
    if (bypassOpen) ctx.rotate(-0.62);
    ctx.fillStyle = bypassOpen ? '#ea580c' : '#334155';
    rr(0, -6, 72, 10, 4); ctx.fill();
    ctx.restore();

    if (bypassOpen && state.mode !== 'lift') {
      arrow(hx + 105, hy + 26, hx + 165, hy - 22, '#ea580c', true);
      arrow(hx + 165, hy - 22, hx + 275, hy + 18, '#ea580c', true);
    }
    if (state.mode !== 'lift') {
      arrow(hx + hw + 10, hy + hh / 2, hx + hw + 85, hy + hh / 2, '#0284c7');
      const trapColors = ['#ef4444','#ef4444','#f59e0b','#7c3aed','#64748b'];
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = trapColors[i % trapColors.length];
        ctx.beginPath(); ctx.arc(cx + 10 + (i * 7) % 28, cy + 16 + (i * 19) % (ch - 26), 2.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    if (state.mode !== 'lift') {
      const flowPx = 1.6 + v * 1.4;
      for (const p of particles) {
        p.x += flowPx;
        p.y += Math.sin(t * 2 + p.phase) * 0.25;
        if (p.type === 'Debris' && p.x > 250 && p.x < 305 && p.y > 205 && p.y < 322) p.y += 2.6;
        if (bypassOpen && p.type !== 'Debris' && p.x > 335 && p.x < 475 && p.y > 210 && p.y < 290) p.y -= 1.6;
        if (p.x > canvas.width + 15) Object.assign(p, spawnParticle(-10));
        ctx.fillStyle = colors[p.type];
        if (p.type === 'Debris') {
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.phase, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    if (state.mode === 'normal' || state.mode === 'bypass') {
      callout(275, 295, 195, 365, 'Stage 1: 5 mm Coarse Guard', 'right');
      callout(462, 270, 505, 382, `Stage 2: ${state.mesh >= 1000 ? state.mesh/1000+' mm' : state.mesh+' µm'} Cartridge`, 'left');
      callout(400, 198, 225, 198, bypassOpen ? 'Bypass OPEN (Prevents Drag!)' : 'Spring Bypass Flap (Suzuki-style)', 'right');
      callout(590, 260, 650, 325, 'Tapered Clean Exit', 'left');
      callout(480, 165, 595, 165, 'Flip-Up Hinge + Clamp', 'left');
    } else if (state.mode === 'lift') {
      callout(545, 215, 625, 140, 'Flipped Up Above Sand!', 'left');
      callout(480, 165, 355, 170, 'Pull 1 Pin at Shallow Bank', 'right');
    } else if (state.mode === 'swap') {
      callout(465, 175, 585, 145, 'Slide Out in < 60 Sec (No Tools!)', 'left');
      callout(462, 270, 540, 375, 'Weigh & Log at Ghat Kiosk', 'left');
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
