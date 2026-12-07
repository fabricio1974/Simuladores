import { addSlider, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

const METALS = {
  Cs: { name: 'Césio (Cs)', phi: 2.1, color: '#eab308' },
  Na: { name: 'Sódio (Na)', phi: 2.3, color: '#cbd5e1' },
  Zn: { name: 'Zinco (Zn)', phi: 4.3, color: '#94a3b8' },
  Cu: { name: 'Cobre (Cu)', phi: 4.7, color: '#d97745' },
  Pt: { name: 'Platina (Pt)', phi: 6.35, color: '#e2e8f0' },
};

// Map wavelength (nm) to approximate RGB color
function wavelengthToColor(nm) {
  if (nm < 380) return '#a855f7'; // UV (represented as bright violet)
  if (nm > 700) return '#991b1b'; // IR (deep dark red)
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
  if (nm < 380) return 'Ultravioleta (UV)';
  if (nm < 450) return 'Violeta';
  if (nm < 495) return 'Azul';
  if (nm < 570) return 'Verde';
  if (nm < 590) return 'Amarelo';
  if (nm < 620) return 'Laranja';
  if (nm <= 700) return 'Vermelho';
  return 'Infravermelho (IV)';
}

export const photoelectricSim = {
  id: 'photoelectric',
  year: 3,
  yearLabel: '3º Ano • Física Quântica',
  cap: 'Cap. 19 — Física Quântica (Efeito Fotoelétrico)',
  title: 'Efeito Fotoelétrico (Einstein e Planck)',
  desc: 'Varie o comprimento de onda (λ), a intensidade da luz, o metal do cátodo e a tensão aplicada para comprovar a quantização da luz: E = h·f e Ec,máx = h·f − φ.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      metalKey: 'Na',
      wavelength: 400, // nm (150 to 800)
      intensity: 60,   // %
      voltage: 0.0,    // Volts (-5 to +5)
      photons: [],
      electrons: [],
      spawnTimer: 0,
      collectedCount: 0,
      currentSmooth: 0,
    };

    // Tube geometry
    const cathodeX = 115;
    const anodeX = 465;
    const tubeTop = 105;
    const tubeBot = 335;

    const cutBtn = document.createElement('button');
    cutBtn.className = 'btn';
    cutBtn.textContent = 'Ajustar Potencial de Corte (V₀)';
    cutBtn.onclick = () => {
      const ePhoton = 1240 / state.wavelength;
      const phi = METALS[state.metalKey].phi;
      const ecMax = Math.max(0, ePhoton - phi);
      const vCut = -Math.min(5, Math.round(ecMax * 10) / 10);
      state.voltage = vCut;
      vSlider.setDisplayValue(vCut);
    };
    actionsEl.appendChild(cutBtn);

    addSelect(controlsEl, {
      label: 'Metal do Cátodo (Função Trabalho φ)',
      value: state.metalKey,
      options: Object.entries(METALS).map(([k, m]) => ({ value: k, label: `${m.name} — φ = ${m.phi.toFixed(2)} eV` })),
      onChange: (v) => { state.metalKey = v; },
    });

    addSlider(controlsEl, {
      label: 'Comprimento de onda (λ)',
      min: 150, max: 800, step: 5, value: state.wavelength,
      format: (v) => `${v} nm (${spectrumBandName(v).split(' ')[0]})`,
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

    addFormulaBox(controlsEl, [
      'E_fóton = h·f = h·c / λ ≈ 1240 / λ(nm) [eV]',
      'Ec,máx = h·f − φ',
      'Sem emissão se h·f < φ (mesmo com 100% de luz!)'
    ]);

    function update(dt) {
      const ePhoton = 1240 / state.wavelength; // eV
      const freqPHz = 3e8 / (state.wavelength * 1e-9) / 1e15; // 10^15 Hz
      const phi = METALS[state.metalKey].phi;
      const ecMax = Math.max(0, ePhoton - phi);

      // Spawn photons from lamp toward cathode
      if (state.intensity > 0) {
        state.spawnTimer += dt * (state.intensity / 100) * 16;
        while (state.spawnTimer >= 1) {
          state.spawnTimer -= 1;
          const targetY = tubeTop + 35 + Math.random() * (tubeBot - tubeTop - 70);
          state.photons.push({
            x: 295,
            y: 35,
            tx: cathodeX + 8,
            ty: targetY,
            p: 0,
            color: wavelengthToColor(state.wavelength),
            energy: ePhoton,
          });
        }
      }

      // Move photons
      for (let i = state.photons.length - 1; i >= 0; i--) {
        const ph = state.photons[i];
        ph.p += dt * 1.9;
        if (ph.p >= 1) {
          // Hit cathode! Emit photoelectron if E_photon > phi
          if (ph.energy > phi) {
            const ke = (ph.energy - phi) * (0.45 + 0.55 * Math.random()); // distribution up to Ec_max
            const vx = Math.sqrt(ke) * 145;
            state.electrons.push({
              x: cathodeX + 12,
              y: ph.ty,
              vx,
              vy: (Math.random() - 0.5) * 28,
            });
          }
          state.photons.splice(i, 1);
        }
      }

      // Move photoelectrons under uniform electric field from battery voltage U
      // Positive U accelerates electrons toward anode (+x); negative U decelerates them!
      const accelX = state.voltage * 30.5;
      let hitsThisFrame = 0;
      for (let i = state.electrons.length - 1; i >= 0; i--) {
        const el = state.electrons[i];
        el.vx += accelX * dt;
        el.x += el.vx * dt;
        el.y += el.vy * dt;

        if (el.x >= anodeX - 8) {
          hitsThisFrame++;
          state.electrons.splice(i, 1);
        } else if (el.x < cathodeX + 6 || el.y < tubeTop + 10 || el.y > tubeBot - 10) {
          state.electrons.splice(i, 1);
        }
      }

      const instCurrent = hitsThisFrame / Math.max(0.01, dt);
      state.currentSmooth += (instCurrent - state.currentSmooth) * Math.min(1, dt * 3.5);

      const emitted = ePhoton > phi;
      setTelemetry(telemetryEl, [
        ['E fóton', `${ePhoton.toFixed(2)} eV`],
        ['f', `${freqPHz.toFixed(2)}×10¹⁵ Hz`],
        ['φ metal', `${phi.toFixed(2)} eV`],
        ['Ec,máx', emitted ? `${ecMax.toFixed(2)} eV` : '0 (Sem emissão!)'],
        ['Corrente', `${(state.currentSmooth * 0.4).toFixed(1)} μA`],
      ]);
    }

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      const metal = METALS[state.metalKey];
      const lightColor = wavelengthToColor(state.wavelength);
      const ePhoton = 1240 / state.wavelength;

      // Lamp at top
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(255, 14, 80, 28, 8);
      ctx.fill();
      ctx.fillStyle = lightColor;
      ctx.shadowColor = lightColor;
      ctx.shadowBlur = state.intensity > 0 ? 18 : 0;
      ctx.beginPath();
      ctx.arc(295, 42, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle light beam cone
      if (state.intensity > 0) {
        const beamGrad = ctx.createLinearGradient(295, 42, cathodeX + 10, 220);
        beamGrad.addColorStop(0, lightColor);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = (state.intensity / 100) * 0.22;
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(285, 42);
        ctx.lineTo(305, 42);
        ctx.lineTo(cathodeX + 12, tubeBot - 25);
        ctx.lineTo(cathodeX + 12, tubeTop + 25);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Quartz vacuum tube
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(85, tubeTop, 410, tubeBot - tubeTop, 42);
      ctx.fill();
      ctx.stroke();

      // Cathode metal plate (left)
      ctx.fillStyle = metal.color;
      ctx.fillRect(cathodeX - 8, tubeTop + 26, 16, tubeBot - tubeTop - 52);
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(metal.name.split(' ')[0], cathodeX, tubeTop + 18);

      // Anode collector plate (right)
      ctx.fillStyle = '#64748b';
      ctx.fillRect(anodeX - 6, tubeTop + 26, 12, tubeBot - tubeTop - 52);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Coletor', anodeX, tubeTop + 18);

      // External circuit & Battery at bottom
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cathodeX, tubeBot - 26);
      ctx.lineTo(cathodeX, 425);
      ctx.lineTo(255, 425);
      ctx.moveTo(325, 425);
      ctx.lineTo(anodeX, 425);
      ctx.lineTo(anodeX, tubeBot - 26);
      ctx.stroke();

      // Battery indicator box
      ctx.fillStyle = '#121930';
      ctx.strokeStyle = state.voltage >= 0 ? '#34d399' : '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(245, 405, 90, 40, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.voltage > 0 ? '+' : ''}${state.voltage.toFixed(1)} V`, 290, 429);

      // Photons (wave packets)
      for (const ph of state.photons) {
        const px = ph.x + (ph.tx - ph.x) * ph.p;
        const py = ph.y + (ph.ty - ph.y) * ph.p;
        ctx.fillStyle = ph.color;
        ctx.shadowColor = ph.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Ejected Photoelectrons
      for (const el of state.electrons) {
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(el.x, el.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Status banner inside tube if below threshold
      if (ePhoton <= metal.phi && state.intensity > 0) {
        ctx.fillStyle = 'rgba(248, 113, 113, 0.9)';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`h·f (${ePhoton.toFixed(2)} eV) < φ (${metal.phi.toFixed(2)} eV) — Nenhum elétron arrancado!`, 290, 220);
      }

      // Right Side: Live Graph Ec,max vs Frequency f
      const gx = 530;
      const gy = 80;
      const gw = 285;
      const gh = 300;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gráfico: Ec,máx (eV) × Frequência f', gx + 14, gy + 24);

      const axX = gx + 38;
      const axY = gy + gh - 38;
      const plotW = gw - 58;
      const plotH = gh - 78;

      // Axes
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axX, gy + 40);
      ctx.lineTo(axX, axY);
      ctx.lineTo(axX + plotW, axY);
      ctx.stroke();

      // Map f in [0, 2.2] PHz and Ec in [0, 7] eV
      const mapFx = (fPHz) => axX + (Math.min(2.2, fPHz) / 2.2) * plotW;
      const mapEy = (ev) => axY - (Math.min(7, Math.max(0, ev)) / 7) * plotH;

      // Threshold frequency f0 = phi / 4.1357 (in PHz)
      const f0 = metal.phi / 4.1357;
      const x0 = mapFx(f0);
      const xEnd = mapFx(2.15);
      const yEnd = mapEy(2.15 * 4.1357 - metal.phi);

      // Einstein's linear curve: Ec = h*f - phi
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x0, axY);
      ctx.lineTo(xEnd, yEnd);
      ctx.stroke();

      // Mark f0
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(x0, axY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`f₀`, x0, axY + 15);

      // Current operating point
      const curF = 3e8 / (state.wavelength * 1e-9) / 1e15;
      const curEc = Math.max(0, ePhoton - metal.phi);
      const cx = mapFx(curF);
      const cy = mapEy(curEc);
      ctx.fillStyle = lightColor;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Inclinação = h (Planck)', gx + 48, gy + 56);
      ctx.fillText('f (×10¹⁵ Hz)', axX + plotW - 72, axY + 28);
    }

    return { update, draw, destroy() {} };
  },
};
