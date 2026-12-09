import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const bohrSpectra3dSim = {
  id: 'bohr-spectra-3d',
  year: 3,
  yearLabel: '3º Ano • Física Quântica 3D',
  cap: 'Cap. 19 — Átomo de Bohr, Saltos Quânticos e Espectros',
  title: 'Átomo de Bohr 3D, Saltos Quânticos e Espectros',
  desc: 'Dispare fótons ou escolha transições entre níveis n = 1…6 para observar absorção, emissão de linhas espectrais (Lyman, Balmer, Paschen) e ondas estacionárias de De Broglie.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      n: 3,
      nTarget: 2,
      Z: 1, // 1 = H, 2 = He+, 3 = Li2+
      laserNm: 656,
      laserMsg: '',
      showDeBroglie: true,
      angle: 0,
      playing: true,
      photons: [],
      emittedLines: [656, 486, 434, 410], // Balmer visible lines in nm
      lastTransition: { ni: 3, nf: 2, dE: 1.89, lam: 656.3, series: 'Balmer (Visível)' },
    };

    const cam = createCamera3D(canvas, { rotX: 0.58, rotY: 0.35, autoSpin: 0.14 });

    const energyOf = (n) => (-13.6 * state.Z * state.Z) / (n * n);
    function wavelengthToColor(nm) {
      if (nm < 380) return '#a855f7'; // UV
      if (nm < 440) return '#6366f1';
      if (nm < 490) return '#38bdf8';
      if (nm < 510) return '#2dd4bf';
      if (nm < 580) return '#4ade80';
      if (nm < 620) return '#facc15';
      if (nm <= 750) return '#f43f5e';
      return '#991b1b'; // IR
    }

    function triggerJump(newN) {
      if (newN === state.n) return;
      const e1 = energyOf(state.n);
      const e2 = energyOf(newN);
      const dE = Math.abs(e2 - e1);
      const lam = 1240 / dE; // nm
      const lowN = Math.min(state.n, newN);
      const series = lowN === 1 ? 'Lyman (UV)' : lowN === 2 ? 'Balmer (Visível)' : 'Paschen (IV)';
      const emitting = newN < state.n;

      state.lastTransition = { ni: state.n, nf: newN, dE, lam, series, emitting };
      state.n = newN;
      if (emitting && !state.emittedLines.some((l) => Math.abs(l - lam) < 2)) {
        state.emittedLines.push(Math.round(lam));
      }

      const ang = Math.random() * Math.PI * 2;
      state.photons.push({
        emitting,
        t: 0,
        ang,
        color: wavelengthToColor(lam),
        lam,
      });
    }

    const btnJump = document.createElement('button');
    btnJump.className = 'btn btn-primary';
    btnJump.textContent = '🔦 Disparar Fóton';
    btnJump.onclick = () => {
      const ePhoton = 1240 / state.laserNm;
      let matched = null;
      for (let k = state.n + 1; k <= 6; k++) {
        const dE = energyOf(k) - energyOf(state.n);
        if (Math.abs(dE - ePhoton) < 0.12) { matched = k; break; }
      }
      if (matched) {
        state.laserMsg = `✓ Absorvido! Salto n=${state.n} → n=${matched} (${ePhoton.toFixed(2)} eV)`;
        triggerJump(matched);
      } else {
        state.laserMsg = `✗ Atravessou sem absorção (${state.laserNm} nm = ${ePhoton.toFixed(2)} eV não casa com ΔE!)`;
        state.photons.push({ emitting: true, t: 0, ang: 0, color: wavelengthToColor(state.laserNm), lam: state.laserNm });
      }
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnJump, btnPlay);

    addButtonGroup(controlsEl, {
      label: 'Átomo Hidrogenoide (Z)',
      value: String(state.Z),
      columns: 3,
      options: [
        { value: '1', label: 'H (Z=1)' },
        { value: '2', label: 'He⁺ (Z=2)' },
        { value: '3', label: 'Li²⁺ (Z=3)' },
      ],
      onChange: (v) => { state.Z = Number(v); state.laserMsg = ''; },
    });
    addButtonGroup(controlsEl, {
      label: 'Ir para Nível Quântico (n)',
      value: String(state.n),
      columns: 3,
      options: [
        { value: '1', label: 'n = 1' },
        { value: '2', label: 'n = 2' },
        { value: '3', label: 'n = 3' },
        { value: '4', label: 'n = 4' },
        { value: '5', label: 'n = 5' },
        { value: '6', label: 'n = 6' },
      ],
      onChange: (v) => {
        state.nTarget = Number(v);
        state.laserMsg = '';
        triggerJump(state.nTarget);
      },
    });
    addSlider(controlsEl, { label: 'Laser de Teste (λ)', min: 95, max: 750, step: 1, value: state.laserNm, unit: ' nm', onChange: (v) => { state.laserNm = v; } });
    addButtonGroup(controlsEl, {
      label: 'Linhas de Balmer (n=2 → …)',
      value: '',
      columns: 4,
      options: [
        { value: '656', label: 'Hα' },
        { value: '486', label: 'Hβ' },
        { value: '434', label: 'Hγ' },
        { value: '410', label: 'Hδ' },
      ],
      onChange: (v) => {
        state.Z = 1;
        state.n = 2;
        state.laserNm = Number(v);
        btnJump.click();
      },
    });
    addCheckbox(controlsEl, { label: 'Onda estacionária de De Broglie (2πr = n·λ)', checked: state.showDeBroglie, onChange: (v) => { state.showDeBroglie = v; } });
    addFormulaBox(controlsEl, [
      'Energia do Hidrogênio: E_n = −13,6 / n² (eV)',
      'Fóton emitido/absorvido: ΔE = h·f = h·c / λ',
      'De Broglie: apenas órbitas com n comprimentos de onda inteiros são estáveis!',
    ]);

    return {
      update(dt) {
        cam.update(dt, state.playing);
        if (state.playing) state.angle += (dt * 3.8) / Math.sqrt(state.n);
        for (let i = state.photons.length - 1; i >= 0; i--) {
          state.photons[i].t += dt;
          if (state.photons[i].t > 1.3) state.photons.splice(i, 1);
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.43;

        // Orbits n = 1..6
        const orbitR = (n) => 30 + n * 29;
        for (let k = 1; k <= 6; k++) {
          const R = orbitR(k);
          const active = k === state.n;
          ctx.strokeStyle = active ? 'rgba(56, 189, 248, 0.78)' : 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = active ? 2.2 : 1.2;
          ctx.beginPath();
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            const wave = active && state.showDeBroglie ? Math.sin(k * a - state.angle * 3) * 8 : 0;
            const p = cam.project(Math.cos(a) * (R + wave), 0, Math.sin(a) * (R + wave), cx, cy, 1);
            if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
          }
          ctx.stroke();

          // Orbit label
          const pLbl = cam.project(R + 10, 0, 0, cx, cy, 1);
          ctx.fillStyle = active ? '#38bdf8' : '#64748b';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`n=${k}`, pLbl.sx, pLbl.sy);
        }

        // Nucleus (proton)
        const pNuc = cam.project(0, 0, 0, cx, cy, 1);
        drawSphere3D(ctx, pNuc.sx, pNuc.sy, 14 * pNuc.scale, '#fda4af', '#f43f5e', '#881337', 'p⁺');

        // Electron on orbit n
        const rE = orbitR(state.n);
        const pE = cam.project(Math.cos(state.angle) * rE, 0, Math.sin(state.angle) * rE, cx, cy, 1);
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        drawSphere3D(ctx, pE.sx, pE.sy, 8 * pE.scale, '#e0f2fe', '#38bdf8', '#0369a1', 'e⁻');
        ctx.restore();

        // Photons (wavy pulse emitted or absorbed)
        for (const ph of state.photons) {
          const dist = ph.emitting ? 30 + ph.t * 230 : Math.max(25, 260 - ph.t * 230);
          const px = cx + Math.cos(ph.ang) * dist;
          const py = cy + Math.sin(ph.ang) * dist * 0.55;
          ctx.save();
          ctx.strokeStyle = ph.color;
          ctx.shadowColor = ph.color;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let s = -16; s <= 16; s += 2) {
            const wx = px + Math.cos(ph.ang) * s - Math.sin(ph.ang) * Math.sin(s * 0.55) * 6;
            const wy = py + Math.sin(ph.ang) * s * 0.55 + Math.cos(ph.ang) * Math.sin(s * 0.55) * 6;
            if (s === -16) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Energy level ladder on right side
        const ex = W - 148, ey = 48, ew = 122, eh = H - 155;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(ex, ey, ew, eh, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`Níveis E_n (Z=${state.Z})`, ex + ew / 2, ey + 16);
        const eMin = energyOf(1);
        for (let k = 1; k <= 6; k++) {
          const ek = energyOf(k);
          const frac = (ek - eMin) / (0 - eMin); // 0 at n=1 (bottom), ~1 at n=6 (top)
          const ly = ey + eh - 18 - frac * (eh - 46);
          const act = k === state.n;
          ctx.strokeStyle = act ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = act ? 2.8 : 1.2;
          ctx.beginPath(); ctx.moveTo(ex + 12, ly); ctx.lineTo(ex + ew - 12, ly); ctx.stroke();
          ctx.fillStyle = act ? '#38bdf8' : '#94a3b8';
          ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'right';
          ctx.fillText(`n=${k} (${ek.toFixed(1)}eV)`, ex + ew - 12, ly - 3);
        }

        // Spectrometer bar at bottom (Visible 380 - 750 nm)
        const sx = 60, sy = H - 78, sw = W - 120, sh = 42;
        ctx.fillStyle = '#020617';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(sx, sy, sw, sh, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Espectrômetro do Hidrogênio — Série de Balmer (380 nm – 750 nm)', sx, sy - 8);

        for (const nm of state.emittedLines) {
          if (nm < 380 || nm > 750) continue;
          const lx = sx + ((nm - 380) / (750 - 380)) * sw;
          const col = wavelengthToColor(nm);
          const isLast = Math.abs(nm - state.lastTransition.lam) < 3;
          ctx.save();
          ctx.strokeStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = isLast ? 14 : 6;
          ctx.lineWidth = isLast ? 4 : 2.5;
          ctx.beginPath();
          ctx.moveTo(lx, sy + 3); ctx.lineTo(lx, sy + sh - 3);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = col;
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${nm}nm`, lx, sy + sh + 14);
        }

        if (state.laserMsg) {
          ctx.fillStyle = state.laserMsg.startsWith('✓') ? '#34d399' : '#f43f5e';
          ctx.font = 'bold 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(state.laserMsg, W * 0.5, 34);
        }

        const lt = state.lastTransition;
        setTelemetry(telemetryEl, [
          ['Nível Atual', `n = ${state.n} (E = ${energyOf(state.n).toFixed(2)} eV)`],
          ['Último Salto', `n=${lt.ni} → n=${lt.nf} (${lt.emitting ? 'Emissão' : 'Absorção'})`],
          ['Energia ΔE', `${lt.dE.toFixed(2)} eV`],
          ['Fóton λ', `${lt.lam.toFixed(1)} nm`],
          ['Série Espectral', lt.series],
        ]);
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
