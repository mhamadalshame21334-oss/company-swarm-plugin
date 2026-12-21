import * as THREE from 'three';

// 4-band crisp luminous Studio Ghibli cel-shading toon gradient ramp
export function createToonGradientMap() {
  const data = new Uint8Array([
    118, 108, 102, 255, // warm shadow band
    176, 168, 158, 255, // soft midtone
    226, 222, 214, 255, // lit band
    255, 252, 244, 255, // sunlit highlight
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makePainterlyTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCedarFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tones = ['#c99e6f', '#be9161', '#d2a97c', '#b68959'];
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const off = (row % 2) * 64;
    for (let col = -1; col < 3; col++) {
      const x = col * 128 + off;
      ctx.fillStyle = tones[(row * 3 + col + 8) % tones.length];
      ctx.fillRect(x, y, 128, 32);
      // Soft hand-painted wood grain washes
      ctx.fillStyle = 'rgba(92,58,32,0.12)';
      ctx.fillRect(x, y + 30, 128, 2);
      ctx.fillRect(x, y, 2, 32);
      ctx.fillStyle = 'rgba(255,244,218,0.10)';
      ctx.fillRect(x + 8, y + 6, 86, 4);
      ctx.fillStyle = 'rgba(92,58,32,0.08)';
      ctx.fillRect(x + 18, y + 18, 92, 3);
    }
  }
  return makePainterlyTexture(c, 5, 4);
}

export function createTerracottaTileTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dfd2bc'; // mortar
  ctx.fillRect(0, 0, 128, 128);
  const tiles = ['#c97a5b', '#d48766', '#bd6f52', '#cf8162'];
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = tiles[(r * 3 + col) % tiles.length];
      ctx.fillRect(col * 32 + 2, r * 32 + 2, 28, 28);
      ctx.fillStyle = 'rgba(255,240,218,0.12)';
      ctx.fillRect(col * 32 + 4, r * 32 + 4, 18, 5);
    }
  }
  return makePainterlyTexture(c, 5, 4);
}

export function createTileFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8cec8';
  ctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#aebdb6' : '#9eb0a9';
      ctx.fillRect(col * 32 + 2, r * 32 + 2, 28, 28);
    }
  }
  return makePainterlyTexture(c, 5, 4);
}

export function createCobblestoneTexture(repeatX = 12, repeatY = 10) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9ea189'; // warm moss-stone grout
  ctx.fillRect(0, 0, 256, 256);
  const stones = ['#dfd3bc', '#d4c5aa', '#e6dcc8', '#c8b99e', '#d9ceb8'];
  let idx = 0;
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 18;
    for (let col = -1; col < 8; col++) {
      const x = col * 36 + off + 3;
      const y = r * 32 + 3;
      ctx.fillStyle = stones[idx++ % stones.length];
      ctx.beginPath();
      ctx.roundRect(x, y, 30, 26, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,250,235,0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, 18, 6, 3);
      ctx.fill();
    }
  }
  return makePainterlyTexture(c, repeatX, repeatY);
}

export function createMeadowGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7ea966';
  ctx.fillRect(0, 0, 256, 256);
  const wraps = [-256, 0, 256];
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#91bb76' : i % 3 === 1 ? '#6e9756' : '#a6cc82';
    const bx = (i * 73) % 256;
    const by = (i * 131) % 256;
    const rx = 16 + (i % 8);
    const ry = 8 + (i % 5);
    const rot = (i % 5) * 0.3;
    for (const dx of wraps) {
      for (const dy of wraps) {
        ctx.beginPath();
        ctx.ellipse(bx + dx, by + dy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Tiny scattered meadow daisies wrapped seamlessly across tile edges
  for (let i = 0; i < 24; i++) {
    const fx = (i * 97 + 19) % 256;
    const fy = (i * 149 + 33) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#fff9e6' : '#ffd8a8';
    for (const dx of wraps) {
      for (const dy of wraps) {
        ctx.beginPath();
        ctx.arc(fx + dx, fy + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return makePainterlyTexture(c, 10, 8);
}

export function createPlasterTexture(hexBase = '#f3ead8') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hexBase;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle painterly watercolor mottling
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,238,0.16)' : 'rgba(92,70,52,0.05)';
    ctx.beginPath();
    ctx.ellipse((i * 61) % 256, (i * 103) % 256, 28 + (i % 20), 18 + (i % 14), 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return makePainterlyTexture(c, 2, 1);
}

export function createBrickWallTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d1c9ab'; // Warm parchment mortar
  ctx.fillRect(0, 0, 128, 128);
  const bricks = ['#875a3d', '#966343', '#754d37', '#835b3f'];
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 16;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = bricks[(r * 3 + col + 8) % bricks.length];
      ctx.fillRect(col * 32 + off + 2, r * 16 + 2, 28, 12);
      ctx.fillStyle = 'rgba(246,240,223,0.12)';
      ctx.fillRect(col * 32 + off + 3, r * 16 + 3, 20, 3);
    }
  }
  return makePainterlyTexture(c, 1, 2);
}

export function createArchedWindowTexture(mood = 'day') {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext('2d');
  const sky = mood === 'night' ? '#26314f' : mood === 'golden' ? '#ffb86b' : '#7eb7c9';
  const cloud = mood === 'night' ? '#3b4c7a' : mood === 'golden' ? '#ffe0b2' : '#d4d7c0';
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 160, 200);
  // Soft Ghibli cumulus clouds & distant hills
  ctx.fillStyle = cloud;
  ctx.beginPath(); ctx.arc(46, 86, 26, 0, Math.PI * 2); ctx.arc(76, 78, 30, 0, Math.PI * 2); ctx.arc(110, 88, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mood === 'night' ? '#1c263f' : '#7c9e82';
  ctx.beginPath(); ctx.arc(36, 178, 56, 0, Math.PI * 2); ctx.arc(124, 182, 62, 0, Math.PI * 2); ctx.fill();
  // Walnut arched frame & mullions (#754D37 / #44352B)
  ctx.strokeStyle = '#754d37';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 150, 190);
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(80, 0); ctx.lineTo(80, 200); ctx.moveTo(0, 72); ctx.lineTo(160, 72); ctx.moveTo(0, 134); ctx.lineTo(160, 134); ctx.stroke();
  ctx.strokeStyle = '#44352b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 156, 196);
  return makePainterlyTexture(c, 1, 1);
}

export function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#875a3d';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#f6f0df';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 164);
  ctx.strokeStyle = '#596946';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 200, 136);
  ctx.fillStyle = '#d1c9ab';
  ctx.beginPath();
  ctx.ellipse(128, 96, 56, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#596946';
  ctx.beginPath();
  ctx.ellipse(128, 96, 28, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  return makePainterlyTexture(c, 1, 1);
}

export function createPinboardTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b98b5b';
  ctx.fillRect(0, 0, 256, 128);
  const cards = ['#fff7e0', '#d8ead4', '#fde1cf', '#dcebf2', '#fff0c2'];
  for (let i = 0; i < 8; i++) {
    const x = 14 + (i % 4) * 58;
    const y = 14 + Math.floor(i / 4) * 52;
    ctx.save();
    ctx.translate(x + 22, y + 20);
    ctx.rotate(((i % 3) - 1) * 0.08);
    ctx.fillStyle = cards[i % cards.length];
    ctx.fillRect(-20, -18, 40, 36);
    ctx.fillStyle = 'rgba(78,56,42,0.3)';
    ctx.fillRect(-13, -6, 26, 3);
    ctx.fillRect(-13, 2, 18, 3);
    ctx.fillStyle = '#d46a4e';
    ctx.beginPath(); ctx.arc(0, -14, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return makePainterlyTexture(c, 1, 1);
}

export function createSignboardTexture(name, purpose = '', accent = '#c95b3c') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5ead3';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#5c4033';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = accent;
  ctx.fillRect(14, 14, 16, 100);
  ctx.fillStyle = '#3e2c23';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(String(name || 'Company').slice(0, 22), 46, 62);
  ctx.fillStyle = '#6c5243';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(String(purpose || '').slice(0, 42), 46, 94);
  return makePainterlyTexture(c, 1, 1);
}

export function createPlotSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5ebd6';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#5c4033';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#4c845c';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('+ Build', 128, 56);
  ctx.fillStyle = '#5c4033';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('New Company', 128, 88);
  return makePainterlyTexture(c, 1, 1);
}

export function createMonitorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function drawMonitorScreen(monitor, agent, tickTime = 0) {
  const { canvas, ctx, texture } = monitor;
  const w = canvas.width;
  const h = canvas.height;
  const type = agent.screenType || 'code';

  ctx.fillStyle = type === 'design' ? '#faf3e4' : type === 'prd' ? '#f7f1e1' : '#263038';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = type === 'design' || type === 'prd' ? '#dfd1b6' : '#1b2228';
  ctx.fillRect(0, 0, w, 24);
  ['#cf6a4c', '#e6a84c', '#5a9c6d'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(14 + i * 12, 12, 4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = type === 'design' || type === 'prd' ? '#3e2c23' : '#f1e8d6';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(String(agent.screenTitle || agent.activeFile || 'studio').slice(0, 26), 50, 16);

  if (type === 'design') {
    ['#f4ebd9', '#c95b3c', '#4c845c', '#d98a2b', '#488498'].forEach((sw, i) => {
      ctx.fillStyle = sw;
      ctx.beginPath(); ctx.roundRect(12 + i * 47, 34, 40, 28, 6); ctx.fill();
      ctx.strokeStyle = '#5c403344'; ctx.stroke();
    });
    ctx.fillStyle = '#efe2c8';
    ctx.beginPath(); ctx.roundRect(12, 72, 140, 74, 8); ctx.fill();
    ctx.fillStyle = '#c95b3c'; ctx.fillRect(22, 84, 72, 10);
    ctx.fillStyle = '#8b7362'; ctx.fillRect(22, 102, 110, 6); ctx.fillRect(22, 114, 92, 6);
    ctx.fillStyle = '#4c845c'; ctx.beginPath(); ctx.roundRect(162, 72, 82, 74, 8); ctx.fill();
  } else {
    const lines = agent.screenLines || [agent.currentActivity || 'Working…'];
    const isLight = type === 'prd';
    ctx.font = '11px monospace';
    for (let i = 0; i < Math.min(7, lines.length); i++) {
      const l = String(lines[i] || '');
      const y = 42 + i * 16;
      if (l.startsWith('+ ')) ctx.fillStyle = isLight ? '#2d7a46' : '#7ae09e';
      else if (l.startsWith('- ')) ctx.fillStyle = isLight ? '#b44332' : '#f28b78';
      else if (l.startsWith('[PASS]')) ctx.fillStyle = '#7ae09e';
      else ctx.fillStyle = isLight ? '#46352a' : '#ebe2d0';
      ctx.fillText(l.slice(0, 32), 8, y);
    }
  }
  if (['working', 'thinking', 'war_room'].includes(agent.status)) {
    ctx.fillStyle = agent.accent || '#d98a2b';
    ctx.fillRect(8, h - 10, 14 + (Math.sin(tickTime * 4) + 1) * 42, 4);
  }
  texture.needsUpdate = true;
}

export function createWhiteboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

export function drawWhiteboard(wb, snapshot) {
  const { canvas, ctx, texture } = wb;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#f8f1e0';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4f3a2e';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#f6c86e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`Campus Sprint Board — ${String(snapshot.project?.name || 'HQ').slice(0, 26)}`, 14, 22);

  const cols = [
    { key: 'backlog', label: 'BACKLOG', color: '#7c786e' },
    { key: 'in_progress', label: 'ACTIVE', color: '#3b8286' },
    { key: 'qa', label: 'QA CHECK', color: '#d48a28' },
    { key: 'done', label: 'DONE', color: '#4c845c' },
  ];
  const stories = snapshot.plan?.stories || [];
  const colW = (w - 30) / 4;
  cols.forEach((col, i) => {
    const x = 12 + i * (colW + 2);
    ctx.fillStyle = col.color;
    ctx.beginPath(); ctx.roundRect(x, 42, colW - 4, 20, 4); ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(col.label, x + 8, 56);
    stories.filter((s) => s.status === col.key).slice(0, 4).forEach((st, idx) => {
      const cy = 68 + idx * 42;
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(x + 2, cy, colW - 8, 36);
      ctx.fillStyle = col.color;
      ctx.fillRect(x + 2, cy, 4, 36);
      ctx.fillStyle = '#3e2c23';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText(`${st.id} ${st.owner}`, x + 10, cy + 13);
      ctx.fillStyle = '#6c5848';
      ctx.font = '9px system-ui, sans-serif';
      ctx.fillText(st.title.slice(0, 18), x + 10, cy + 26);
    });
  });

  const total = Math.max(1, stories.length);
  const done = stories.filter((s) => s.status === 'done').length;
  ctx.fillStyle = '#dfd1b6';
  ctx.fillRect(12, h - 14, w - 24, 8);
  ctx.fillStyle = '#4c845c';
  ctx.fillRect(12, h - 14, (w - 24) * (done / total), 8);
  texture.needsUpdate = true;
}
