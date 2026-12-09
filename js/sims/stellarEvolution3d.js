import { addSlider, addButtonGroup, addFormulaBox, setTelemetry } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const stellarEvolution3dSim = {
  id: 'stellar-evolution-3d',
  year: 4,
  yearLabel: 'Astronomia • Astrofísica Estelar 3D',
  cap: 'Astronomia — Diagrama H-R e Ciclo de Vida das Estrelas',
  title: 'Evolução Estelar 3D e Diagrama H-R',
  desc: 'Escolha a massa inicial de uma estrela (0,3 a 35 massas solares) e avance sua idade para ver a evolução de Nebulosa até Anã Branca, Estrela de Nêutrons ou Buraco Negro!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mass: 1.0, // solar masses (0.3 to 35)
      ageFrac: 0.25, // 0..1 normalized life timeline
      playing: true,
    };

    const cam = createCamera3D(canvas, { rotX: 0.28, rotY: 0.4, autoSpin: 0.2 });

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnRestart = document.createElement('button');
    btnRestart.className = 'btn';
    btnRestart.textContent = '↺ Nascer Estrela';
    btnRestart.onclick = () => { state.ageFrac = 0; state.playing = true; syncPlay(); };
    actionsEl.append(btnPlay, btnRestart);

    addSlider(controlsEl, {
      label: 'Massa Inicial (M / M☉)',
      min: 0.3, max: 35, step: 0.1, value: state.mass,
      format: (v) => `${v.toFixed(1)} M☉`,
      onChange: (v) => { state.mass = v; },
    });
    addButtonGroup(controlsEl, {
      label: 'Estrelas Famosas',
      value: '',
      columns: 2,
      options: [
        { value: '0.4', label: 'Anã Vermelha (0,4 M☉)' },
        { value: '1.0', label: 'Sol (1,0 M☉)' },
        { value: '12', label: 'Supergigante (12 M☉)' },
        { value: '28', label: 'Hipergigante (28 M☉)' },
      ],
      onChange: (v) => { state.mass = Number(v); state.ageFrac = 0.2; },
    });
    addSlider(controlsEl, {
      label: 'Linha do Tempo da Vida',
      min: 0, max: 100, step: 1, value: Math.round(state.ageFrac * 100), unit: '%',
      onChange: (v) => { state.ageFrac = v / 100; state.playing = false; syncPlay(); },
    });
    addFormulaBox(controlsEl, [
      'Tempo de vida na Sequência Principal: τ ≈ 10¹⁰ · (M/M☉)^−2,5 anos',
      'M < 8 M☉ → Gigante Vermelha → Nebulosa Planetária + Anã Branca',
      '8–20 M☉ → Supernova → Estrela de Nêutrons | > 20 M☉ → Buraco Negro',
    ]);

    function getStage(mass, frac) {
      const lifeMyr = 10000 * Math.pow(mass, -2.5); // millions of years
      if (frac < 0.12) {
        return { name: 'Nebulosa & Protoestrela', temp: 2200, lum: 0.5, rad: 65, light: '#f9a8d4', main: '#a855f7', dark: '#3b0764', nebula: true, lifeMyr };
      }
      if (frac < 0.65) {
        // Main sequence
        const temp = Math.round(3200 + Math.pow(mass, 0.55) * 4500);
        const lum = Math.pow(mass, 3.5);
        const col = temp > 10000 ? ['#e0f2fe', '#38bdf8', '#1d4ed8'] : temp > 5200 ? ['#fef9c3', '#facc15', '#d97706'] : ['#fecaca', '#f97316', '#9a3412'];
        const rad = Math.min(72, 26 + Math.pow(mass, 0.45) * 14);
        return { name: 'Sequência Principal (Fusão H → He)', temp, lum, rad, light: col[0], main: col[1], dark: col[2], lifeMyr };
      }
      if (frac < 0.85) {
        const isSuper = mass >= 8;
        return {
          name: isSuper ? 'Supergigante Vermelha (Fusão até Fe)' : 'Gigante Vermelha (Fusão He → C)',
          temp: 3300,
          lum: isSuper ? 40000 : 400,
          rad: isSuper ? 105 : 82,
          light: '#fed7aa', main: '#ef4444', dark: '#7f1d1d',
          lifeMyr,
        };
      }
      if (frac < 0.93) {
        const isSuper = mass >= 8;
        return {
          name: isSuper ? '💥 EXPLOSÃO DE SUPERNOVA!' : 'Nebulosa Planetária (ejeção de camadas)',
          temp: isSuper ? 90000 : 35000,
          lum: isSuper ? 1e8 : 5000,
          rad: isSuper ? 115 : 95,
          light: '#ffffff', main: isSuper ? '#38bdf8' : '#34d399', dark: '#1e1b4b',
          explosion: true,
          lifeMyr,
        };
      }
      // Remnant
      if (mass < 8) {
        return { name: 'Anã Branca (Carbono/Oxigênio)', temp: 18000, lum: 0.01, rad: 14, light: '#ffffff', main: '#e0f2fe', dark: '#38bdf8', lifeMyr };
      }
      if (mass < 20) {
        return { name: 'Estrela de Nêutrons (Pulsar)', temp: 600000, lum: 0.002, rad: 10, light: '#e0f2fe', main: '#38bdf8', dark: '#0369a1', pulsar: true, lifeMyr };
      }
      return { name: 'Buraco Negro Estelar', temp: 0, lum: 0, rad: 26, blackHole: true, lifeMyr };
    }

    const refs = [
      { n: 'Sol', T: 5778, L: 1, c: '#facc15', m: 1.0, f: 0.35 },
      { n: 'Sirius', T: 9900, L: 25, c: '#7dd3fc', m: 2.1, f: 0.35 },
      { n: 'Betelgeuse', T: 3500, L: 90000, c: '#f87171', m: 15.0, f: 0.76 },
      { n: 'Proxima', T: 3040, L: 0.0017, c: '#fb923c', m: 0.3, f: 0.35 },
    ];
    let lastRefCoords = [];
    const onHRClick = (e) => {
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      const py = (e.clientY - r.top) * (H / r.height);
      for (const rc of lastRefCoords) {
        if (Math.hypot(px - rc.x, py - rc.y) < 22) {
          state.mass = rc.ref.m;
          state.ageFrac = rc.ref.f;
          state.playing = false;
          syncPlay();
          return;
        }
      }
    };
    canvas.addEventListener('pointerdown', onHRClick);

    const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + Math.random() * 1.2 }));

    return {
      update(dt) {
        cam.update(dt, state.playing);
        if (state.playing) {
          state.ageFrac += dt * 0.055;
          if (state.ageFrac > 1.0) state.ageFrac = 0;
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        for (const s of stars) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        }

        const stage = getStage(state.mass, state.ageFrac);
        const sx = W * 0.31, sy = H * 0.50;

        // Render 3D Star / Remnant on left half
        if (stage.blackHole) {
          // Accretion halo + dark event horizon
          ctx.save();
          ctx.strokeStyle = '#f97316';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 24;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 86, 24, -0.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(sx, sy, 32, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.shadowColor = stage.main;
          ctx.shadowBlur = stage.explosion ? 60 : 32;
          if (stage.nebula || stage.explosion) {
            ctx.globalAlpha = 0.42;
            drawSphere3D(ctx, sx, sy, stage.rad * 1.25, stage.light, stage.main, stage.dark);
            ctx.globalAlpha = 1;
            drawSphere3D(ctx, sx, sy, stage.rad * 0.42, '#ffffff', stage.light, stage.main);
          } else {
            drawSphere3D(ctx, sx, sy, stage.rad, stage.light, stage.main, stage.dark);
          }
          if (stage.pulsar) {
            const ang = cam.rotY * 4;
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(sx - Math.cos(ang) * 110, sy - Math.sin(ang) * 110);
            ctx.lineTo(sx + Math.cos(ang) * 110, sy + Math.sin(ang) * 110);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 14px Space Grotesk, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stage.name, sx, H - 54);
        const coreFusion = state.ageFrac < 0.12 ? 'Núcleo: Colapso gravitacional (H₂)'
          : state.ageFrac < 0.65 ? 'Núcleo: Fusão H → He (Cadeia Próton-Próton)'
          : state.ageFrac < 0.85 ? (state.mass >= 8 ? 'Núcleo: Fusão He → C → O → Si → Fe' : 'Núcleo: Fusão He → Carbono / Oxigênio')
          : state.ageFrac < 0.93 ? 'Núcleo: Instabilidade / Ejeção de Camadas'
          : 'Núcleo: Sem fusão (equilíbrio degenerado / horizonte)';
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(coreFusion, sx, H - 32);

        // Interactive H-R Diagram on right half
        const gx = W * 0.56, gy = 55, gw = W * 0.40, gh = H - 125;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 10); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Diagrama H-R (Temperatura ← vs Luminosidade ↑)', gx + 12, gy + 22);

        // Main sequence diagonal band
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 26;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx + 36, gy + 55);
        ctx.lineTo(gx + gw - 36, gy + gh - 36);
        ctx.stroke();

        // Region labels
        ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText('Supergigantes', gx + gw - 105, gy + 52);
        ctx.fillText('Gigantes', gx + gw - 76, gy + 115);
        ctx.fillText('Anãs Brancas', gx + 24, gy + gh - 26);

        // Map (temp, lum) to H-R coordinates (left = hot 35000K, right = cool 2500K)
        const mapHR = (T, L) => {
          const logT = Math.log10(Math.max(2200, Math.min(40000, T || 10000)));
          const xNorm = 1 - (logT - Math.log10(2200)) / (Math.log10(40000) - Math.log10(2200));
          const logL = Math.log10(Math.max(0.001, Math.min(1e6, L || 0.001)));
          const yNorm = 1 - (logL - (-3)) / (6 - (-3));
          return { x: gx + 20 + xNorm * (gw - 40), y: gy + 36 + yNorm * (gh - 56) };
        };

        // Reference stars (clickable!)
        lastRefCoords = [];
        refs.forEach((r) => {
          const p = mapHR(r.T, r.L);
          lastRefCoords.push({ x: p.x, y: p.y, ref: r });
          ctx.fillStyle = r.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cbd5e1'; ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText(r.n, p.x + 7, p.y + 3);
        });

        // Spectral classes along bottom of H-R diagram (O B A F G K M)
        const specClasses = [
          { l: 'O', c: '#60a5fa' }, { l: 'B', c: '#93c5fd' }, { l: 'A', c: '#e0f2fe' },
          { l: 'F', c: '#fef9c3' }, { l: 'G', c: '#facc15' }, { l: 'K', c: '#fb923c' }, { l: 'M', c: '#f87171' },
        ];
        specClasses.forEach((sc, idx) => {
          const x = gx + 22 + (idx / 6) * (gw - 44);
          ctx.fillStyle = sc.c;
          ctx.font = 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(sc.l, x, gy + gh - 6);
        });

        // Evolutionary track dashed curve for current mass
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const trackFracs = [0.05, 0.35, 0.75, 0.96];
        let started = false;
        for (const f of trackFracs) {
          const st = getStage(state.mass, f);
          if (st.blackHole) continue;
          const pt = mapHR(st.temp, st.lum);
          if (!started) { ctx.moveTo(pt.x, pt.y); started = true; } else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();

        // Current star position on H-R diagram
        if (!stage.blackHole) {
          const curP = mapHR(stage.temp, stage.lum);
          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.fillStyle = stage.main;
          ctx.beginPath(); ctx.arc(curP.x, curP.y, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        const specClass = stage.blackHole ? '—' : stage.temp > 25000 ? 'O' : stage.temp > 10000 ? 'B' : stage.temp > 7500 ? 'A' : stage.temp > 6000 ? 'F' : stage.temp > 5200 ? 'G' : stage.temp > 3700 ? 'K' : 'M';
        const lifeStr = stage.lifeMyr >= 1000 ? `${(stage.lifeMyr / 1000).toFixed(1)} bilhões de anos` : `${stage.lifeMyr.toFixed(1)} milhões de anos`;
        setTelemetry(telemetryEl, [
          ['Estágio Atual', stage.name],
          ['Classe Espectral', specClass],
          ['Massa Inicial', `${state.mass.toFixed(1)} M☉`],
          ['Tempo de Vida Total', lifeStr],
          ['Temperatura Superf.', stage.blackHole ? 'Horizonte de Eventos' : `${stage.temp} K`],
          ['Destino Final', state.mass < 8 ? 'Anã Branca' : state.mass < 20 ? 'Estrela de Nêutrons' : 'Buraco Negro'],
        ]);
      },
      destroy() {
        cam.destroy();
        canvas.removeEventListener('pointerdown', onHRClick);
      },
    };
  },
};
