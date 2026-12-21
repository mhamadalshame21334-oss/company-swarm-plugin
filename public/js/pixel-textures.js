import * as THREE from 'three';

function makePixelTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const tones = ['#7d5837', '#865f3d', '#734f30', '#8d6643'];
  for (let row = 0; row < 8; row++) {
    const y = row * 8;
    const offset = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      const x = col * 32 + offset;
      ctx.fillStyle = tones[(row * 3 + col + 8) % tones.length];
      ctx.fillRect(x, y, 32, 8);
      // Grain pixels
      ctx.fillStyle = 'rgba(42,26,14,0.22)';
      ctx.fillRect(x, y + 7, 32, 1);
      ctx.fillRect(x, y, 1, 8);
      ctx.fillStyle = 'rgba(255,228,188,0.08)';
      ctx.fillRect(x + 2, y + 1, 20, 1);
      ctx.fillRect(x + 10, y + 4, 14, 1);
    }
  }
  return makePixelTexture(c, 8, 6);
}

export function createTileFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#3b4a60';
  ctx.fillRect(1, 1, 14, 14);
  ctx.fillRect(17, 17, 14, 14);
  ctx.fillStyle = '#2e3b4e';
  ctx.fillRect(17, 1, 14, 14);
  ctx.fillRect(1, 17, 14, 14);
  return makePixelTexture(c, 6, 4);
}

export function createBrickWallTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3c312b'; // mortar
  ctx.fillRect(0, 0, 64, 64);
  const bricks = ['#6b4234', '#7a4d3c', '#5e392d', '#734636'];
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 8;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = bricks[(r * 5 + col + 8) % bricks.length];
      ctx.fillRect(col * 16 + off + 1, r * 8 + 1, 14, 6);
      ctx.fillStyle = 'rgba(255,210,180,0.08)';
      ctx.fillRect(col * 16 + off + 2, r * 8 + 1, 10, 1);
    }
  }
  return makePixelTexture(c, 8, 2);
}

export function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c3f2c';
  ctx.fillRect(0, 0, 64, 48);
  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 56, 40);
  ctx.strokeStyle = '#b46542';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, 48, 32);
  // Pixel diamond center
  ctx.fillStyle = '#e6c298';
  for (let i = -6; i <= 6; i++) {
    const span = 6 - Math.abs(i);
    ctx.fillRect(32 - span * 2, 24 + i, span * 4 + 1, 1);
  }
  ctx.fillStyle = '#2d4c54';
  for (let i = -3; i <= 3; i++) {
    const span = 3 - Math.abs(i);
    ctx.fillRect(32 - span * 2, 24 + i, span * 4 + 1, 1);
  }
  return makePixelTexture(c, 1, 1);
}

export function createCorkboardTexture() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8d6540';
  ctx.fillRect(0, 0, 96, 48);
  const notes = ['#fde047', '#6ee7b7', '#fdba74', '#93c5fd', '#fca5a5', '#fef08a'];
  for (let i = 0; i < 9; i++) {
    const x = 6 + (i % 5) * 17 + (i % 2);
    const y = 6 + Math.floor(i / 5) * 19;
    ctx.fillStyle = notes[i % notes.length];
    ctx.fillRect(x, y, 12, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 2, y + 4, 8, 1);
    ctx.fillRect(x + 2, y + 7, 6, 1);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 5, y + 1, 2, 2);
  }
  return makePixelTexture(c, 1, 1);
}

// Dynamic live monitor CanvasTexture updater per agent
export function createMonitorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const texture = makePixelTexture(canvas, 1, 1);
  return { canvas, ctx, texture };
}

export function drawMonitorScreen(monitor, agent, tickTime = 0) {
  const { canvas, ctx, texture } = monitor;
  const w = canvas.width;
  const h = canvas.height;
  const type = agent.screenType || 'code';

  // Background per monitor mode
  ctx.fillStyle =
    type === 'prd' ? '#131d2b' :
    type === 'design' ? '#1c1824' :
    type === 'qa' ? '#0b1b18' :
    type === 'terminal' ? '#0a0f12' : '#0b1220';
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, w, 22);
  const dotColors = ['#ef4444', '#f59e0b', '#22c55e'];
  dotColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(8 + i * 10, 7, 6, 6);
  });
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(String(agent.screenTitle || agent.activeFile || 'workspace').slice(0, 26), 42, 15);

  // Body lines
  const lines = agent.screenLines || [agent.currentActivity || 'Working…'];
  ctx.font = '11px monospace';
  if (type === 'design') {
    // Draw swatch squares + wireframe preview
    const swatches = ['#f59e0b', '#10b981', '#22d3ee', '#f97316', '#14b8a6'];
    swatches.forEach((sw, idx) => {
      ctx.fillStyle = sw;
      ctx.fillRect(12 + idx * 46, 32, 38, 22);
      ctx.strokeStyle = '#ffffff44';
      ctx.strokeRect(12 + idx * 46, 32, 38, 22);
    });
    // Wireframe card
    ctx.fillStyle = '#262936';
    ctx.fillRect(12, 64, 130, 82);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(20, 74, 52, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(20, 90, 96, 5);
    ctx.fillRect(20, 102, 80, 5);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(20, 120, 46, 14);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(152, 64, 92, 36);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(152, 108, 92, 38);
  } else {
    const startY = 40;
    const maxLines = 7;
    const offset = agent.status === 'working' && lines.length > maxLines ? Math.floor(tickTime * 0.7) % (lines.length - maxLines + 1) : 0;
    for (let i = 0; i < Math.min(maxLines, lines.length); i++) {
      const line = String(lines[i + offset] || '');
      const y = startY + i * 16;
      if (line.startsWith('+ ')) {
        ctx.fillStyle = 'rgba(34,197,94,0.22)';
        ctx.fillRect(4, y - 11, w - 8, 15);
        ctx.fillStyle = '#4ade80';
      } else if (line.startsWith('- ')) {
        ctx.fillStyle = 'rgba(239,68,68,0.22)';
        ctx.fillRect(4, y - 11, w - 8, 15);
        ctx.fillStyle = '#f87171';
      } else if (line.startsWith('[PASS]') || line.includes('PASSED')) {
        ctx.fillStyle = '#4ade80';
      } else if (line.startsWith('[RUN') || line.startsWith('@@')) {
        ctx.fillStyle = '#38bdf8';
      } else if (line.startsWith('$') || line.startsWith('#')) {
        ctx.fillStyle = '#fcd34d';
      } else {
        ctx.fillStyle = '#dbe4ee';
      }
      ctx.fillText(line.slice(0, 32), 8, y);
    }
  }

  // Animated activity cursor bar when working
  if (['working', 'thinking', 'war_room'].includes(agent.status)) {
    const blink = Math.floor(tickTime * 3) % 2 === 0;
    ctx.fillStyle = blink ? agent.accent || '#22d3ee' : 'rgba(255,255,255,0.2)';
    ctx.fillRect(8, h - 10, 6 + ((Math.sin(tickTime * 4) + 1) * 40), 4);
  }
  texture.needsUpdate = true;
}

// Live Glass War Room Kanban Whiteboard canvas
export function createWhiteboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = makePixelTexture(canvas, 1, 1);
  return { canvas, ctx, texture };
}

export function drawWhiteboard(wb, snapshot) {
  const { canvas, ctx, texture } = wb;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, w, h);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(30,41,59,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // Title header
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`WAR ROOM // ${String(snapshot.project?.name || 'COMPANY').slice(0, 26).toUpperCase()}`, 14, 22);

  const cols = [
    { key: 'backlog', label: 'BACKLOG', color: '#64748b' },
    { key: 'in_progress', label: 'ACTIVE', color: '#0ea5e9' },
    { key: 'qa', label: 'QA LAB', color: '#f59e0b' },
    { key: 'done', label: 'DONE', color: '#10b981' },
  ];
  const stories = snapshot.plan?.stories || [];
  const colW = (w - 30) / 4;
  cols.forEach((col, i) => {
    const x = 12 + i * (colW + 2);
    ctx.fillStyle = col.color;
    ctx.fillRect(x, 42, colW - 4, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(col.label, x + 6, 56);

    const items = stories.filter((s) => s.status === col.key).slice(0, 4);
    items.forEach((st, idx) => {
      const cy = 68 + idx * 42;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 2, cy, colW - 8, 36);
      ctx.fillStyle = col.color;
      ctx.fillRect(x + 2, cy, 4, 36);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${st.id} ${st.owner}`, x + 10, cy + 13);
      ctx.fillStyle = '#475569';
      ctx.font = '9px sans-serif';
      ctx.fillText(st.title.slice(0, 18), x + 10, cy + 26);
    });
  });

  // Progress bar bottom
  const total = Math.max(1, stories.length);
  const done = stories.filter((s) => s.status === 'done').length;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(12, h - 14, w - 24, 8);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(12, h - 14, (w - 24) * (done / total), 8);
  texture.needsUpdate = true;
}
