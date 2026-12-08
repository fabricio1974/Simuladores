import { addSlider, addSelect, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

const METAL_ORDER = ['Cs', 'Na', 'Zn', 'Cu', 'Pt'];
const METALS = {
  Cs: { name: 'Césio (Cs)', phi: 2.1, color: '#eab308' },
  Na: { name: 'Sódio (Na)', phi: 2.3, color: '#cbd5e1' },
  Zn: { name: 'Zinco (Zn)', phi: 4.3, color: '#94a3b8' },
  Cu: { name: 'Cobre (Cu)', phi: 4.7, color: '#d97745' },
  Pt: { name: 'Platina (Pt)', phi: 6.35, color: '#e2e8f0' },
};

function wavelengthToColor(nm) {
  if (nm < 380) return '#a855f7';
  if (nm > 700) return '#991b1b';
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; }
  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}

function spectrumBandName(nm) {
  if (nm < 380) return 'UV';
  if (nm < 450) return 'Violeta';
  if (nm < 495) return 'Azul';
  if (nm < 570) return 'Verde';
  if (nm < 590) return 'Amarelo';
  if (nm < 620) return 'Laranja';
  if (nm <= 700) return 'Vermelho';
  return 'IV';
}

export const photoelectricSim = {
  id: 'photoelectric',
  year: 3,
  yearLabel: '3º Ano • Física Quântica',
  cap: 'Cap. 19 — Efeito Fotoelétrico Interativo (Einstein & Planck)',
  title: 'Efeito Fotoelétrico (Espectro e Gráfico Interativos)',
  desc: 'Arraste na barra do Espectro (UV→IV), arraste no gráfico Ec×f ou clique direto na placa metálica do cátodo para trocar de metal e ver o limiar λ₀!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      metalKey: 'Na',
      wavelength: 390,
      intensity: 65,
      voltage: 0.0,
      showOtherMetals: true,
      useJoules: false,
      photons: [],
      electrons: [],
      spawnTimer: 0,
      currentSmooth: 0,
      dragging: null, // 'spectrum' | 'graph' | null
      t: 0,
    };

    const cathodeX = 115, anodeX = 465, tubeTop = 85, tubeBot = 305;
    const specBar = { x: 42, y: 446, w: 465, h: 24 };
    const graphBox = { x: 530, y: 68, w: 285, h: 310 };
    const fmtE = (ev, dec = 2) => (state.useJoules ? `${(ev * 1.602).toFixed(dec)}×10⁻¹⁹ J` : `${ev.toFixed(dec)} eV`);
    const fmtEShort = (ev) => (state.useJoules ? `${(ev * 1.602).toFixed(1)}e-19J` : `${ev.toFixed(1)}eV`);

    const cutBtn = document.createElement('button');
    cutBtn.className = 'btn';
    cutBtn.textContent = 'Ajustar Potencial de Corte (V₀)';
    cutBtn.onclick = () => {
      const ePhoton = 1240 / state.wavelength;
      const ecMax = Math.max(0, ePhoton - METALS[state.metalKey].phi);
      const vCut = -Math.min(5, Math.round(ecMax * 10) / 10);
      state.voltage = vCut;
      vSlider.setDisplayValue(vCut);
    };
    actionsEl.appendChild(cutBtn);

    const metalSel = addSelect(controlsEl, {
      label: 'Metal do Cátodo (ou clique na placa!)',
      value: state.metalKey,
      options: METAL_ORDER.map((k) => ({ value: k, label: `${METALS[k].name} — φ = ${METALS[k].phi.toFixed(2)} eV` })),
      onChange: (v) => { state.metalKey = v; },
    });

    const lamSlider = addSlider(controlsEl, {
      label: 'Comprimento de onda (λ)',
      min: 150, max: 800, step: 5, value: state.wavelength,
      format: (v) => `${v} nm (${spectrumBandName(v)})`,
      onChange: (v) => { state.wavelength = v; },
    });

    addSlider(controlsEl, {
      label: 'Intensidade luminosa',
      min: 0, max: 100, step: 5, value: state.intensity, unit: '%',
      onChange: (v) => { state.intensity = v; },
    });

    const vSlider = addSlider(controlsEl, {
      label: 'Tensão da Bateria (U)',
      min: -5.0, max: 5.0, step: 0.1, value: state.voltage, unit: ' V',
      onChange: (v) => { state.voltage = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Retas paralelas de outros metais',
      checked: state.showOtherMetals,
      onChange: (v) => { state.showOtherMetals = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Exibir energia em Joules (×10⁻¹⁹ J)',
      checked: state.useJoules,
      onChange: (v) => { state.useJoules = v; },
    });

    addFormulaBox(controlsEl, [
      'E_fóton = h·f = h·c / λ ≈ 1240 / λ(nm) [eV]',
      'Ec,máx = h·f − φ   |   λ₀ = 1240 / φ',
      'Interaja direto na placa, no espectro ou no gráfico!'
    ]);

    const setWavelength = (nm) => {
      const clamped = Math.round(Math.max(150, Math.min(800, nm)) / 5) * 5;
      state.wavelength = clamped;
      lamSlider.setDisplayValue(clamped);
    };

    const updateFromSpectrumX = (mx) => {
      const frac = Math.max(0, Math.min(1, (mx - specBar.x) / specBar.w));
      setWavelength(150 + frac * 650);
    };

    const updateFromGraphX = (mx) => {
      const axX = graphBox.x + 38;
      const plotW = graphBox.w - 58;
      const frac = Math.max(0.17, Math.min(0.95, (mx - axX) / plotW));
      const fPHz = frac * 2.2;
      const nm = 300 / fPHz;
      setWavelength(nm);
    };

    // Direct canvas interaction
    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      // 1. Drag EM Spectrum Bar
      if (mx >= specBar.x - 10 && mx <= specBar.x + specBar.w + 10 && my >= specBar.y - 16 && my <= specBar.y + specBar.h + 14) {
        state.dragging = 'spectrum';
        updateFromSpectrumX(mx);
        return;
      }
      // 2. Drag Ec x f Graph
      if (mx >= graphBox.x && mx <= graphBox.x + graphBox.w && my >= graphBox.y && my <= graphBox.y + graphBox.h) {
        state.dragging = 'graph';
        updateFromGraphX(mx);
        return;
      }
      // 3. Click Cathode Plate to cycle metal! (widened hitbox)
      if (mx >= cathodeX - 36 && mx <= cathodeX + 36 && my >= tubeTop + 4 && my <= tubeBot - 10) {
        const idx = (METAL_ORDER.indexOf(state.metalKey) + 1) % METAL_ORDER.length;
        state.metalKey = METAL_ORDER[idx];
        metalSel.value = state.metalKey;
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      if (state.dragging === 'spectrum') updateFromSpectrumX(mx);
      else if (state.dragging === 'graph') updateFromGraphX(mx);
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      state.t += dt;
      const ePhoton = 1240 / state.wavelength;
      const freqPHz = 3e8 / (state.wavelength * 1e-9) / 1e15;
      const phi = METALS[state.metalKey].phi;
      const ecMax = Math.max(0, ePhoton - phi);

      if (state.intensity > 0) {
        state.spawnTimer += dt * (state.intensity / 100) * 14;
        while (state.spawnTimer >= 1) {
          state.spawnTimer -= 1;
          const targetY = tubeTop + 32 + Math.random() * (tubeBot - tubeTop - 64);
          state.photons.push({
            x: 295, y: 34, tx: cathodeX + 8, ty: targetY,
            p: 0, color: wavelengthToColor(state.wavelength), energy: ePhoton, nm: state.wavelength,
          });
        }
      }

      for (let i = state.photons.length - 1; i >= 0; i--) {
        const ph = state.photons[i];
        ph.p += dt * 1.8;
        if (ph.p >= 1) {
          if (ph.energy > phi) {
            const ke = (ph.energy - phi) * (0.45 + 0.55 * Math.random());
            state.electrons.push({ x: cathodeX + 12, y: ph.ty, vx: Math.sqrt(ke) * 145, vy: (Math.random() - 0.5) * 26 });
          }
          state.photons.splice(i, 1);
        }
      }

      const accelX = state.voltage * 30.5;
      let hitsThisFrame = 0;
      for (let i = state.electrons.length - 1; i >= 0; i--) {
        const el = state.electrons[i];
        el.vx += accelX * dt;
        el.x += el.vx * dt;
        el.y += el.vy * dt;
        if (el.x >= anodeX - 8) { hitsThisFrame++; state.electrons.splice(i, 1); }
        else if (el.x < cathodeX + 6 || el.y < tubeTop + 10 || el.y > tubeBot - 10) { state.electrons.splice(i, 1); }
      }

      const instCurrent = hitsThisFrame / Math.max(0.01, dt);
      state.currentSmooth += (instCurrent - state.currentSmooth) * Math.min(1, dt * 3.5);

      const lam0 = Math.round(1240 / phi);
      setTelemetry(telemetryEl, [
        ['E fóton', fmtE(ePhoton)],
        ['f', `${freqPHz.toFixed(2)}×10¹⁵ Hz`],
        ['Limiar λ₀', `${lam0} nm`],
        ['Ec,máx', ePhoton > phi ? fmtE(ecMax) : '0 (Sem emissão)'],
        ['Corrente', `${(state.currentSmooth * 0.4).toFixed(1)} μA`],
      ]);
    }

    function drawPhotonWave(ph) {
      const px = ph.x + (ph.tx - ph.x) * ph.p;
      const py = ph.y + (ph.ty - ph.y) * ph.p;
      const ang = Math.atan2(ph.ty - ph.y, ph.tx - ph.x);
      const kFreq = 140 / Math.max(150, ph.nm); // higher spatial frequency for shorter wavelength!
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.strokeStyle = ph.color;
      ctx.shadowColor = ph.color;
      ctx.shadowBlur = 7;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = -14; i <= 14; i += 2) {
        const env = Math.cos((i / 14) * (Math.PI / 2));
        const wy = Math.sin(i * kFreq * 1.8 - state.t * 18) * 5.5 * env;
        if (i === -14) ctx.moveTo(i, wy);
        else ctx.lineTo(i, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      const metal = METALS[state.metalKey];
      const lightColor = wavelengthToColor(state.wavelength);
      const ePhoton = 1240 / state.wavelength;

      // Lamp
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(255, 10, 80, 26, 8);
      ctx.fill();
      ctx.fillStyle = lightColor;
      ctx.shadowColor = lightColor;
      ctx.shadowBlur = state.intensity > 0 ? 18 : 0;
      ctx.beginPath();
      ctx.arc(295, 36, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (state.intensity > 0) {
        const beamGrad = ctx.createLinearGradient(295, 36, cathodeX + 10, 200);
        beamGrad.addColorStop(0, lightColor);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = (state.intensity / 100) * 0.2;
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(285, 36); ctx.lineTo(305, 36);
        ctx.lineTo(cathodeX + 12, tubeBot - 22); ctx.lineTo(cathodeX + 12, tubeTop + 22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Quartz vacuum tube
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(85, tubeTop, 410, tubeBot - tubeTop, 40);
      ctx.fill();
      ctx.stroke();

      // Clickable Cathode Metal Plate
      ctx.fillStyle = metal.color;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.fillRect(cathodeX - 9, tubeTop + 24, 18, tubeBot - tubeTop - 48);
      ctx.strokeRect(cathodeX - 9, tubeTop + 24, 18, tubeBot - tubeTop - 48);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.metalKey} (clique)`, cathodeX, tubeTop + 16);

      // Anode plate
      ctx.fillStyle = '#64748b';
      ctx.fillRect(anodeX - 6, tubeTop + 24, 12, tubeBot - tubeTop - 48);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Coletor', anodeX, tubeTop + 16);

      // External circuit & Battery
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cathodeX, tubeBot - 24); ctx.lineTo(cathodeX, 385); ctx.lineTo(245, 385);
      ctx.moveTo(335, 385); ctx.lineTo(anodeX, 385); ctx.lineTo(anodeX, tubeBot - 24);
      ctx.stroke();

      ctx.fillStyle = '#121930';
      ctx.strokeStyle = state.voltage >= 0 ? '#34d399' : '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(245, 365, 90, 38, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      ctx.fillText(`${state.voltage > 0 ? '+' : ''}${state.voltage.toFixed(1)} V`, 290, 388);

      // Photons (EM wave packets!) & Electrons
      for (const ph of state.photons) drawPhotonWave(ph);
      for (const el of state.electrons) {
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(el.x, el.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (ePhoton <= metal.phi && state.intensity > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(102, tubeBot - 35, 376, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`h·f (${fmtE(ePhoton)}) < φ (${fmtE(metal.phi)}) — Sem emissão!`, 290, tubeBot - 19);
      }

      // Draggable EM Spectrum Bar at bottom-left
      const sb = specBar;
      const grad = ctx.createLinearGradient(sb.x, 0, sb.x + sb.w, 0);
      grad.addColorStop(0.0, '#6b21a8');   // 150nm UV
      grad.addColorStop(0.35, '#8b5cf6');  // 380nm Violet
      grad.addColorStop(0.48, '#3b82f6');  // 460nm Blue
      grad.addColorStop(0.58, '#22c55e');  // 530nm Green
      grad.addColorStop(0.68, '#eab308');  // 590nm Yellow
      grad.addColorStop(0.84, '#ef4444');  // 700nm Red
      grad.addColorStop(1.0, '#450a0a');   // 800nm IR
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(sb.x, sb.y, sb.w, sb.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Metal threshold λ0 marker on spectrum bar!
      const lam0 = 1240 / metal.phi;
      if (lam0 >= 150 && lam0 <= 800) {
        const x0 = sb.x + ((lam0 - 150) / 650) * sb.w;
        ctx.strokeStyle = '#ffffff';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0, sb.y - 6); ctx.lineTo(x0, sb.y + sb.h + 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`λ₀=${Math.round(lam0)}nm`, x0, sb.y - 10);
      }

      // Draggable wavelength handle on spectrum bar
      const curSx = sb.x + ((state.wavelength - 150) / 650) * sb.w;
      drawHandle(ctx, curSx, sb.y + sb.h / 2, state.dragging === 'spectrum', '#fbbf24', 9);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left'; ctx.fillText('150nm (UV)', sb.x, sb.y + sb.h + 15);
      ctx.textAlign = 'center'; ctx.fillText('Arraste no espectro (λ)', sb.x + sb.w / 2, sb.y + sb.h + 15);
      ctx.textAlign = 'right'; ctx.fillText('800nm (IV)', sb.x + sb.w, sb.y + sb.h + 15);

      // Right Side: Interactive Graph Ec,max vs Frequency f
      const gb = graphBox;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = state.dragging === 'graph' ? '#38bdf8' : '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gb.x, gb.y, gb.w, gb.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        state.useJoules ? 'Ec,máx (×10⁻¹⁹ J) × f (arraste!)' : 'Ec,máx (eV) × f (arraste na curva!)',
        gb.x + 12, gb.y + 24
      );

      const axX = gb.x + 38, axY = gb.y + gb.h - 38;
      const plotW = gb.w - 58, plotH = gb.h - 78;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axX, gb.y + 40); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY);
      ctx.stroke();

      const mapFx = (fPHz) => axX + (Math.min(2.2, fPHz) / 2.2) * plotW;
      const mapEy = (ev) => axY - (Math.min(7, Math.max(0, ev)) / 7) * plotH;

      // Faded parallel lines for all other metals (showing universal Planck slope h!)
      if (state.showOtherMetals) {
        for (const mk of METAL_ORDER) {
          if (mk === state.metalKey) continue;
          const m = METALS[mk];
          const f0m = m.phi / 4.1357;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(mapFx(f0m), axY);
          ctx.lineTo(mapFx(2.15), mapEy(2.15 * 4.1357 - m.phi));
          ctx.stroke();
        }
      }

      // Active metal curve
      const f0 = metal.phi / 4.1357;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mapFx(f0), axY);
      ctx.lineTo(mapFx(2.15), mapEy(2.15 * 4.1357 - metal.phi));
      ctx.stroke();

      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(mapFx(f0), axY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('f₀', mapFx(f0), axY + 15);

      const curF = 3e8 / (state.wavelength * 1e-9) / 1e15;
      const curEc = Math.max(0, ePhoton - metal.phi);
      drawHandle(ctx, mapFx(curF), mapEy(curEc), state.dragging === 'graph', lightColor, 7);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      if (state.showOtherMetals) {
        ctx.fillText('Retas paralelas: inclinação = h', gb.x + 44, gb.y + 54);
      }
      ctx.fillText('f (×10¹⁵ Hz)', axX + plotW - 78, axY + 28);

      // Energy Balance Bar Box below graph (E_photon = phi + Ec_max)
      const ebX = 530, ebY = 392, ebW = 285, ebH = 92;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(ebX, ebY, ebW, ebH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Balanço de Energia: E_fóton = φ + Ec,máx', ebX + 12, ebY + 18);

      const maxEv = 8.5;
      const barX = ebX + 112;
      const barW = ebW - 124;
      const drawBar = (y, label, val, color, extraVal = 0, extraCol = '#38bdf8') => {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, ebX + 10, y + 11);
        ctx.fillStyle = '#070b16';
        ctx.fillRect(barX, y, barW, 14);
        const w1 = Math.min(barW, (val / maxEv) * barW);
        ctx.fillStyle = color;
        ctx.fillRect(barX, y, w1, 14);
        if (extraVal > 0.01) {
          const w2 = Math.min(barW - w1, (extraVal / maxEv) * barW);
          ctx.fillStyle = extraCol;
          ctx.fillRect(barX + w1, y, w2, 14);
        }
      };
      drawBar(ebY + 28, `φ (${fmtEShort(metal.phi)})`, metal.phi, '#f87171');
      drawBar(ebY + 50, `hf (${fmtEShort(ePhoton)})`, Math.min(ePhoton, metal.phi), lightColor, curEc, '#38bdf8');
      ctx.fillStyle = curEc > 0 ? '#38bdf8' : '#f87171';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(
        curEc > 0 ? `Sobra cinética: Ec = ${fmtE(curEc)}` : `Faltam ${fmtE(metal.phi - ePhoton)} p/ arrancar e⁻`,
        ebX + 10, ebY + 82
      );
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
