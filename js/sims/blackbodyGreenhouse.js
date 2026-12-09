import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const blackbodyGreenhouseSim = {
  id: 'blackbody-greenhouse',
  year: 2,
  yearLabel: '2º Ano • Radiação & Clima',
  cap: 'Caps. 6 e 7 — Corpo Negro (Wien/Planck) e Efeito Estufa',
  title: 'Radiação de Corpo Negro e Efeito Estufa',
  desc: 'Varie a temperatura de um corpo negro para observar a cor real (Lei de Wien) e a curva de Planck, ou simule o balanço energético do Efeito Estufa na Terra.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'blackbody', // 'blackbody' | 'greenhouse'
      tempK: 5778, // Sun surface
      showClassical: false,
      // Greenhouse
      co2Level: 45, // 0..100 %
      albedo: 0.30,
      playing: true,
      photons: [],
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnPlay);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Fenômeno',
      value: state.mode,
      columns: 2,
      options: [{ value: 'blackbody', label: 'Corpo Negro (Planck)' }, { value: 'greenhouse', label: 'Efeito Estufa' }],
      onChange: (v) => { state.mode = v; state.photons = []; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'blackbody') {
        addSlider(dynWrap, { label: 'Temperatura (T)', min: 1500, max: 11000, step: 100, value: state.tempK, unit: ' K', onChange: (v) => { state.tempK = v; } });
        addButtonGroup(dynWrap, {
          label: 'Atalhos de Temperatura',
          value: '',
          columns: 2,
          options: [
            { value: '2800', label: 'Lâmpada (2800K)' },
            { value: '5778', label: 'Sol (5778K)' },
            { value: '3500', label: 'Betelgeuse (3500K)' },
            { value: '9900', label: 'Sirius A (9900K)' },
          ],
          onChange: (v) => { state.tempK = Number(v); buildControls(); },
        });
        addCheckbox(dynWrap, { label: 'Curva Clássica (Catástrofe UV)', checked: state.showClassical, onChange: (v) => { state.showClassical = v; } });
        addFormulaBox(dynWrap, [
          'Lei de Wien: λ_pico · T = 2,898 × 10⁶ nm·K',
          'Stefan-Boltzmann: I = σ · T⁴  (σ = 5,67×10⁻⁸ W/m²K⁴)',
          'Planck quantizou a energia (E = hf) resolvendo a Catástrofe do UV!',
        ]);
      } else {
        addButtonGroup(dynWrap, {
          label: 'Cenários Climáticos',
          value: '',
          columns: 2,
          options: [
            { value: 'ice', label: '❄️ Era Glacial' },
            { value: 'earth', label: '🌍 Terra Atual' },
            { value: 'warm', label: '🔥 +CO₂ Extremo' },
            { value: 'venus', label: '🟠 Estilo Vênus' },
          ],
          onChange: (p) => {
            if (p === 'ice') { state.co2Level = 15; state.albedo = 0.60; }
            else if (p === 'earth') { state.co2Level = 45; state.albedo = 0.30; }
            else if (p === 'warm') { state.co2Level = 80; state.albedo = 0.20; }
            else { state.co2Level = 100; state.albedo = 0.10; }
            buildControls();
          },
        });
        addSlider(dynWrap, { label: 'Gases Estufa (CO₂/CH₄)', min: 0, max: 100, step: 2, value: state.co2Level, unit: '%', onChange: (v) => { state.co2Level = v; } });
        addSlider(dynWrap, { label: 'Albedo (Reflexão Solo/Gelo)', min: 0.05, max: 0.75, step: 0.05, value: state.albedo, format: (v) => `${Math.round(v * 100)}%`, onChange: (v) => { state.albedo = v; } });
        addFormulaBox(dynWrap, [
          'Luz solar (visível) atravessa a atmosfera e aquece o solo',
          'O solo reemite Infravermelho (IV), absorvido pelo CO₂/H₂O',
          'Sem efeito estufa natural, a Terra teria média de −18 °C!',
        ]);
      }
    }
    buildControls();

    // Approximate blackbody RGB color from temperature K
    function tempToRGB(T) {
      const t = T / 100;
      let r, g, b;
      r = t <= 66 ? 255 : Math.min(255, Math.max(0, 329.6987 * Math.pow(t - 60, -0.1332)));
      g = t <= 66 ? Math.min(255, Math.max(0, 99.4708 * Math.log(t) - 161.1195)) : Math.min(255, Math.max(0, 288.1221 * Math.pow(t - 60, -0.0755)));
      b = t >= 66 ? 255 : t <= 19 ? 0 : Math.min(255, Math.max(0, 138.5177 * Math.log(t - 10) - 305.0448));
      return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    }

    function planck(lamNm, T) {
      const lam = lamNm * 1e-9;
      const h = 6.626e-34, c = 3e8, k = 1.38e-23;
      const x = (h * c) / (lam * k * T);
      if (x > 100) return 0;
      return (2 * h * c * c) / (Math.pow(lam, 5) * (Math.exp(x) - 1));
    }

    let spawnTimer = 0;

    return {
      update(dt) {
        if (!state.playing || state.mode !== 'greenhouse') return;
        spawnTimer += dt;
        const groundY = H - 85;
        const atmoY = 175;

        if (spawnTimer > 0.16 && state.photons.length < 70) {
          spawnTimer = 0;
          state.photons.push({
            type: 'solar', // 'solar' | 'ir'
            x: 80 + Math.random() * (W - 160),
            y: 30,
            vx: (Math.random() - 0.5) * 40,
            vy: 155,
          });
        }

        for (let i = state.photons.length - 1; i >= 0; i--) {
          const p = state.photons[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.type === 'solar' && p.y >= groundY) {
            if (Math.random() < state.albedo) {
              // Reflected solar
              p.vy = -155;
              p.type = 'reflected';
            } else {
              // Absorbed and re-emitted as IR
              p.type = 'ir';
              p.vy = -110;
              p.vx = (Math.random() - 0.5) * 70;
            }
          } else if (p.type === 'ir' && p.vy < 0 && Math.abs(p.y - atmoY) < 12) {
            if (Math.random() < (state.co2Level / 100) * 0.78) {
              p.vy = 110; // Trapped & re-emitted downward
              p.vx = (Math.random() - 0.5) * 80;
            }
          } else if (p.type === 'ir' && p.vy > 0 && p.y >= groundY) {
            p.vy = -110; // Re-absorbed by surface & emitted again
          }

          if (p.y < -20 || p.x < -20 || p.x > W + 20) state.photons.splice(i, 1);
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'blackbody') {
          const T = state.tempK;
          const lamPeak = 2.898e6 / T; // nm
          const color = tempToRGB(T);

          // Glowing star/body preview
          const bx = W * 0.80, by = 135;
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 45;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(bx, by, 46, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`T = ${T} K`, bx, by + 68);

          // Spectrum graph
          const gx = 75, gy = 65, gw = W * 0.58, gh = H - 140;
          const maxLam = 2400; // nm

          // Visible rainbow band (380 - 750 nm)
          const vx1 = gx + (380 / maxLam) * gw;
          const vx2 = gx + (750 / maxLam) * gw;
          const visGrad = ctx.createLinearGradient(vx1, 0, vx2, 0);
          visGrad.addColorStop(0, 'rgba(139, 92, 246, 0.25)');
          visGrad.addColorStop(0.25, 'rgba(59, 130, 246, 0.25)');
          visGrad.addColorStop(0.5, 'rgba(34, 197, 94, 0.25)');
          visGrad.addColorStop(0.75, 'rgba(234, 179, 8, 0.25)');
          visGrad.addColorStop(1, 'rgba(239, 68, 68, 0.25)');
          ctx.fillStyle = visGrad;
          ctx.fillRect(vx1, gy, vx2 - vx1, gh);

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(gx, gy, gw, gh);

          // Compute peak for normalization
          const peakVal = Math.max(1e-10, planck(lamPeak, T));

          // Classical Rayleigh-Jeans curve
          if (state.showClassical) {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
            ctx.setLineDash([6, 4]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 1; i <= 140; i++) {
              const lamNm = (i / 140) * maxLam;
              const lam = lamNm * 1e-9;
              const rj = (2 * 3e8 * 1.38e-23 * T) / Math.pow(lam, 4);
              const norm = Math.min(1.15, rj / peakVal);
              const px = gx + (lamNm / maxLam) * gw;
              const py = gy + gh - norm * (gh * 0.88);
              if (i === 1) ctx.moveTo(px, Math.max(gy, py)); else ctx.lineTo(px, Math.max(gy, py));
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Reference Solar curve (5778 K) in faint dashed gold
          const sunPeak = planck(501.5, 5778);
          ctx.save();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 1; i <= 120; i++) {
            const lamNm = (i / 120) * maxLam;
            const norm = planck(lamNm, 5778) / sunPeak;
            const px = gx + (lamNm / maxLam) * gw;
            const py = gy + gh - norm * (gh * 0.86);
            if (i === 1) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          // Planck curve
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let i = 1; i <= 160; i++) {
            const lamNm = (i / 160) * maxLam;
            const norm = planck(lamNm, T) / peakVal;
            const px = gx + (lamNm / maxLam) * gw;
            const py = gy + gh - norm * (gh * 0.86);
            if (i === 1) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Peak marker
          if (lamPeak <= maxLam) {
            const px = gx + (lamPeak / maxLam) * gw;
            ctx.strokeStyle = '#fbbf24';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(px, gy + gh * 0.14); ctx.lineTo(px, gy + gh);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`λ_pico = ${Math.round(lamPeak)} nm`, px, gy + 18);
          }

          // Axis labels
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          for (let l = 0; l <= maxLam; l += 400) {
            ctx.fillText(`${l} nm`, gx + (l / maxLam) * gw, gy + gh + 18);
          }
          ctx.fillText('UV', gx + (190 / maxLam) * gw, gy + gh - 8);
          ctx.fillText('Visível', (vx1 + vx2) / 2, gy + gh - 8);
          ctx.fillText('Infravermelho (IV)', gx + (1450 / maxLam) * gw, gy + gh - 8);

          const intensity = 5.67e-8 * Math.pow(T, 4);
          const relSun = Math.pow(T / 5778, 4);
          setTelemetry(telemetryEl, [
            ['Temperatura T', `${T} K (${T - 273} °C)`],
            ['λ de pico (Wien)', `${Math.round(lamPeak)} nm`],
            ['Faixa dominante', lamPeak < 380 ? 'Ultravioleta' : lamPeak <= 750 ? 'Luz Visível' : 'Infravermelho'],
            ['Potência σT⁴', `${(intensity / 1e6).toFixed(2)} MW/m² (${relSun.toFixed(2)}× Sol)`],
          ]);
        } else {
          // Greenhouse effect
          const groundY = H - 85;
          const atmoY = 175;

          // Atmosphere CO2 layer
          ctx.fillStyle = `rgba(168, 85, 247, ${0.06 + (state.co2Level / 100) * 0.24})`;
          ctx.fillRect(0, atmoY - 30, W, 60);
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(0, atmoY); ctx.lineTo(W, atmoY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#e9d5ff';
          ctx.font = '600 12px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`Camada Atmosférica (CO₂/CH₄: ${state.co2Level}%)`, 22, atmoY - 12);

          // Earth surface
          const iceFrac = Math.max(0, (state.albedo - 0.2) / 0.55);
          ctx.fillStyle = iceFrac > 0.5 ? '#94a3b8' : '#14532d';
          ctx.fillRect(0, groundY, W, H - groundY);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px Inter, sans-serif';
          ctx.fillText('Superfície Terrestre', 22, groundY + 32);

          // Photons
          for (const p of state.photons) {
            ctx.fillStyle = p.type === 'ir' ? '#f43f5e' : '#facc15';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.type === 'ir' ? 5.5 : 4.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Equilibrium temperature model (simple physical energy balance)
          const tNoGH = 278.5 * Math.pow((1 - state.albedo) / 0.7, 0.25); // ~255 K at albedo 0.30
          const ghBoost = (state.co2Level / 100) * 58; // ~26 K boost at 45% -> ~288 K (+15 °C)
          const tEqK = tNoGH + ghBoost;
          const tEqC = tEqK - 273.15;

          ctx.fillStyle = tEqC > 22 ? '#f43f5e' : tEqC < 0 ? '#38bdf8' : '#34d399';
          ctx.font = 'bold 18px JetBrains Mono, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`T_média ≈ ${tEqC.toFixed(1)} °C`, W - 26, groundY + 36);

          // Visual Thermometer on right
          const tx = W - 46, ty = 55, th = 105;
          const tNorm = Math.max(0, Math.min(1, (tEqC + 40) / 100));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.beginPath(); ctx.roundRect(tx - 8, ty, 16, th, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = tEqC > 22 ? '#f43f5e' : tEqC < 0 ? '#38bdf8' : '#34d399';
          ctx.fillRect(tx - 5, ty + (1 - tNorm) * (th - 8) + 4, 10, tNorm * (th - 8));

          setTelemetry(telemetryEl, [
            ['T_equilíbrio', `${tEqC.toFixed(1)} °C (${tEqK.toFixed(0)} K)`],
            ['Sem gases estufa', `${(tNoGH - 273.15).toFixed(1)} °C`],
            ['Efeito Estufa (ΔT)', `+${ghBoost.toFixed(1)} °C`],
            ['Albedo', `${Math.round(state.albedo * 100)}% refletido`],
          ]);
        }
      },
      destroy() {},
    };
  },
};
