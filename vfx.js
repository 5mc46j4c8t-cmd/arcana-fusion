/**
 * ARCANA FUSION — Enhanced Card SVG Sigils, Battle VFX & Web Audio SFX
 * File: vfx.js
 * Exposes all icons, battle effects, fullscreen VFX queue, and SFX on window.ArcanaVFX
 */
(() => {
  "use strict";

  const SOUND_PREF_KEY = "af_sound_v32";
  const FULLSCREEN_QUEUED_TYPES = new Set(["eclipse", "oracle", "sacrifice", "ragnarok"]);

  // ==================== FULLSCREEN SPECIAL VFX SEQUENTIAL QUEUE ====================
  let fullscreenQueue = Promise.resolve();

  function enqueueFullscreenVfx(taskFn) {
    const run = fullscreenQueue.then(() => taskFn());
    fullscreenQueue = run.catch(() => {});
    return run;
  }

  // ==================== AUDIO ENGINE (RESPECTS EXISTING PREFS) ====================
  let audioCtx = null;

  function getSoundPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(SOUND_PREF_KEY) || "null");
      if (saved) {
        return {
          seOn: saved.seOn !== false,
          seVol: typeof saved.seVol === "number" ? Math.max(0, Math.min(1, saved.seVol)) : 0.75
        };
      }
    } catch (_) {}
    return { seOn: true, seVol: 0.75 };
  }

  function ensureAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AC();
      } catch (_) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(ctx, dest, type, f1, f2, dur, gainVal, delay = 0) {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f1), t0);
    if (f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), t0 + Math.min(0.018, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  function noise(ctx, dest, dur, filterType, f1, f2, q, gainVal, delay = 0) {
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - (i / len) * 0.45);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.Q.setValueAtTime(q, t0);
    flt.frequency.setValueAtTime(Math.max(40, f1), t0);
    if (f2 !== f1) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, gainVal), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt).connect(g).connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.04);
  }

  function playSfx(actionType, options = {}) {
    if (options.silent) return;
    const prefs = getSoundPrefs();
    if (!prefs.seOn || prefs.seVol <= 0) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const v = prefs.seVol;
    const type = normalizeType(actionType, options);

    switch (type) {
      case "strike": {
        noise(ctx, ctx.destination, 0.18, "bandpass", 3200, 720, 1.6, 0.34 * v, 0);
        tone(ctx, ctx.destination, "sawtooth", 540, 110, 0.16, 0.2 * v, 0.01);
        tone(ctx, ctx.destination, "triangle", 1980, 960, 0.09, 0.1 * v, 0.02);
        break;
      }

      case "overkill": {
        [0, 0.11, 0.22].forEach((d, idx) => {
          noise(ctx, ctx.destination, 0.22, "bandpass", 3600 - idx * 450, 520, 1.4, (0.34 + idx * 0.04) * v, d);
          tone(ctx, ctx.destination, "sawtooth", 420 - idx * 55, 62, 0.24, 0.24 * v, d);
        });
        tone(ctx, ctx.destination, "sine", 125, 36, 0.42, 0.36 * v, 0.22);
        break;
      }

      case "pierce": {
        tone(ctx, ctx.destination, "sawtooth", 2400, 420, 0.22, 0.2 * v, 0);
        tone(ctx, ctx.destination, "sine", 3520, 1760, 0.2, 0.15 * v, 0.02);
        noise(ctx, ctx.destination, 0.14, "highpass", 4200, 1800, 2.2, 0.2 * v, 0.03);
        break;
      }

      case "penetrate":
      case "catastrophe": {
        tone(ctx, ctx.destination, "sawtooth", 2800, 190, 0.36, 0.26 * v, 0);
        tone(ctx, ctx.destination, "square", 1320, 165, 0.3, 0.14 * v, 0.04);
        tone(ctx, ctx.destination, "sine", 3951, 1975, 0.34, 0.14 * v, 0.06);
        noise(ctx, ctx.destination, 0.28, "bandpass", 2800, 900, 1.8, 0.28 * v, 0.02);
        break;
      }

      case "shield": {
        tone(ctx, ctx.destination, "triangle", 440, 660, 0.22, 0.2 * v, 0);
        tone(ctx, ctx.destination, "sine", 880, 1320, 0.28, 0.14 * v, 0.03);
        break;
      }

      case "aegis": {
        tone(ctx, ctx.destination, "triangle", 523.25, 783.99, 0.26, 0.2 * v, 0);
        if (options.isReflected) {
          [1174.66, 1760.0, 2349.32, 3520.0].forEach((f, i) => {
            tone(ctx, ctx.destination, "sine", f, f * 1.005, 0.52 - i * 0.06, (0.18 - i * 0.03) * v, 0.04 + i * 0.02);
          });
          noise(ctx, ctx.destination, 0.16, "highpass", 3600, 2400, 1.5, 0.18 * v, 0.04);
        } else {
          tone(ctx, ctx.destination, "sine", 1046.5, 1567.98, 0.34, 0.15 * v, 0.04);
        }
        break;
      }

      case "drain": {
        if (options.isDrainFailed) {
          tone(ctx, ctx.destination, "sawtooth", 290, 150, 0.28, 0.14 * v, 0);
          noise(ctx, ctx.destination, 0.24, "bandpass", 1100, 380, 2.0, 0.14 * v, 0.12);
        } else {
          tone(ctx, ctx.destination, "sawtooth", 196, 587.33, 0.42, 0.18 * v, 0);
          tone(ctx, ctx.destination, "triangle", 293.66, 880, 0.44, 0.14 * v, 0.05);
          tone(ctx, ctx.destination, "sine", 1046.5, 1318.51, 0.28, 0.12 * v, 0.32);
        }
        break;
      }

      case "heal": {
        [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
          tone(ctx, ctx.destination, "sine", f, f * 1.004, 0.42, (0.14 - i * 0.014) * v, i * 0.06);
        });
        break;
      }

      case "eclipse": {
        tone(ctx, ctx.destination, "sine", 73.42, 65.41, 0.9, 0.34 * v, 0);
        tone(ctx, ctx.destination, "triangle", 110.0, 98.0, 0.85, 0.2 * v, 0.02);
        tone(ctx, ctx.destination, "sine", 1760.0, 1661.22, 0.62, 0.09 * v, 0.26);
        tone(ctx, ctx.destination, "sine", 2637.02, 2489.02, 0.56, 0.07 * v, 0.32);
        noise(ctx, ctx.destination, 0.42, "bandpass", 420, 180, 2.4, 0.16 * v, 0.15);
        break;
      }

      case "oracle": {
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
          tone(ctx, ctx.destination, "sine", f, f * 1.003, 0.48, (0.13 - i * 0.008) * v, i * 0.075);
          tone(ctx, ctx.destination, "triangle", f * 0.5, f * 0.5, 0.36, 0.05 * v, i * 0.075);
        });
        break;
      }

      case "sacrifice": {
        tone(ctx, ctx.destination, "sine", 118, 42, 0.2, 0.36 * v, 0);
        tone(ctx, ctx.destination, "sine", 136, 38, 0.26, 0.42 * v, 0.18);
        tone(ctx, ctx.destination, "sawtooth", 165, 58, 0.36, 0.2 * v, 0.24);
        noise(ctx, ctx.destination, 0.26, "lowpass", 820, 220, 1.2, 0.22 * v, 0.24);
        break;
      }

      case "ragnarok": {
        // Phase 1 (0.0s - 0.85s): Rising 4-element convergence sweep + singularity thump
        tone(ctx, ctx.destination, "sawtooth", 82, 440, 0.82, 0.2 * v, 0.0);
        tone(ctx, ctx.destination, "triangle", 164, 880, 0.82, 0.15 * v, 0.03);
        tone(ctx, ctx.destination, "sine", 246, 1320, 0.78, 0.12 * v, 0.06);
        noise(ctx, ctx.destination, 0.82, "bandpass", 320, 2800, 2.2, 0.18 * v, 0.0);
        tone(ctx, ctx.destination, "sine", 145, 36, 0.35, 0.44 * v, 0.78);

        // Phase 2 (0.90s): Monumental Cathedral Bell & Fifth Resonance
        [146.83, 293.66, 440.0, 587.33, 880.0, 1318.51].forEach((f, i) => {
          const typeOsc = i < 2 ? "triangle" : "sine";
          tone(ctx, ctx.destination, typeOsc, f, f * 0.996, 1.35 - i * 0.08, (0.19 - i * 0.022) * v, 0.9 + i * 0.012);
        });
        tone(ctx, ctx.destination, "sine", 55.0, 48.99, 1.15, 0.36 * v, 0.9);

        // Phase 3 (1.50s / 1.74s / 1.98s): Triple Lightning Strikes & Sub-Bass Impacts
        [1.50, 1.74, 1.98].forEach((tStrike, idx) => {
          const boost = 1 + idx * 0.12;
          // Sharp electric crack
          noise(ctx, ctx.destination, 0.16, "highpass", 3200, 1100, 1.4, Math.min(0.45, 0.3 * boost) * v, tStrike);
          // Roaring thunder body
          noise(ctx, ctx.destination, 0.46 + idx * 0.14, "bandpass", 1500 - idx * 180, 190, 0.85, Math.min(0.5, 0.38 * boost) * v, tStrike + 0.01);
          // Sub-bass earth-shatter impact
          tone(ctx, ctx.destination, "sine", 132 - idx * 10, 26, 0.48 + idx * 0.14, Math.min(0.55, 0.44 * boost) * v, tStrike);
          tone(ctx, ctx.destination, "sawtooth", 110 - idx * 8, 34, 0.36, 0.2 * v, tStrike + 0.01);
        });

        // Phase 4 (2.22s - 2.8s): Ember shimmer tail
        tone(ctx, ctx.destination, "sine", 880, 587.33, 0.56, 0.07 * v, 2.22);
        tone(ctx, ctx.destination, "sine", 1318.51, 880, 0.52, 0.05 * v, 2.26);
        break;
      }

      default:
        break;
    }
  }

  // ==================== 1. SHARP INLINE SVG CARD SIGILS ====================
  function normalizeType(cardType, options = {}) {
    if (options && options.isRagnarok) return "ragnarok";
    const t = String(cardType || "").toLowerCase();
    if (t === "catastrophe") return "penetrate";
    return t;
  }

  function getCardIconSvg(cardType, size = 24) {
    const raw = String(cardType || "").toLowerCase();
    const t = raw === "catastrophe" ? "penetrate" : raw;
    const baseClass = (t === "strike" || t === "pierce" || t === "shield" || t === "core")
      ? `vfx-sigil-svg vfx-sigil-${t}`
      : "vfx-sigil-svg";

    const attr = `class="${baseClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

    switch (t) {
      case "strike":
        return `<svg ${attr}>
          <path d="M5 19L19 5"/>
          <path d="M15.5 4.5L19.5 4.5L19.5 8.5"/>
          <path d="M4.5 14.5L9.5 19.5"/>
          <path d="M19 19L5 5"/>
          <path d="M8.5 4.5L4.5 4.5L4.5 8.5"/>
          <path d="M19.5 14.5L14.5 19.5"/>
          <polygon points="12,10.2 13.8,12 12,13.8 10.2,12" fill="currentColor" stroke="none"/>
        </svg>`;

      case "pierce":
        return `<svg ${attr}>
          <path d="M4 20L19.5 4.5"/>
          <polygon points="20.5,3.5 13.8,5.8 18.2,10.2" fill="currentColor" fill-opacity="0.28"/>
          <path d="M9.5 10.5L13.5 14.5"/>
          <path d="M6.2 14.8L9.2 17.8"/>
          <circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/>
        </svg>`;

      case "shield":
        return `<svg ${attr}>
          <polygon points="12,2.2 20.2,6.8 20.2,17.2 12,21.8 3.8,17.2 3.8,6.8" fill="currentColor" fill-opacity="0.12"/>
          <polygon points="12,5.8 17.2,8.8 17.2,15.2 12,18.2 6.8,15.2 6.8,8.8" stroke-opacity="0.72"/>
          <line x1="12" y1="5.8" x2="12" y2="18.2" stroke-opacity="0.55"/>
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>
        </svg>`;

      case "core":
        return `<svg ${attr}>
          <polygon points="12,2 20,12 12,22 4,12" fill="currentColor" fill-opacity="0.16"/>
          <polygon points="12,2 16,12 12,22 8,12" stroke-opacity="0.85"/>
          <line x1="4" y1="12" x2="20" y2="12" stroke-opacity="0.7"/>
          <polygon points="12,9.2 14.8,12 12,14.8 9.2,12" fill="currentColor" stroke="none"/>
        </svg>`;

      case "overkill":
        return `<svg ${attr}>
          <path d="M3.5 18.5L18.5 3.5"/>
          <path d="M5.5 20.5L20.5 5.5"/>
          <path d="M4.5 5.5L19.5 20.5"/>
          <polygon points="12,8.5 15.5,12 12,15.5 8.5,12" fill="currentColor" fill-opacity="0.32"/>
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>
        </svg>`;

      case "penetrate":
        return `<svg ${attr}>
          <line x1="3" y1="21" x2="16.5" y2="7.5"/>
          <polygon points="21,3 14.2,5.6 18.4,9.8" fill="currentColor" fill-opacity="0.34"/>
          <path d="M12 2.5L12.8 5.2L15.5 6L12.8 6.8L12 9.5L11.2 6.8L8.5 6L11.2 5.2Z" fill="currentColor" stroke="none"/>
          <path d="M7.5 13L11 16.5" stroke-opacity="0.8"/>
        </svg>`;

      case "aegis":
        return `<svg ${attr}>
          <polygon points="12,1.8 20.8,6.8 20.8,17.2 12,22.2 3.2,17.2 3.2,6.8" fill="currentColor" fill-opacity="0.16"/>
          <polygon points="12,5 17.8,8.4 17.8,15.6 12,19 6.2,15.6 6.2,8.4"/>
          <polygon points="12,7.8 15.2,12 12,16.2 8.8,12" fill="currentColor" fill-opacity="0.45"/>
          <line x1="12" y1="1.8" x2="12" y2="5" stroke-opacity="0.7"/>
          <line x1="12" y1="19" x2="12" y2="22.2" stroke-opacity="0.7"/>
        </svg>`;

      case "drain":
        return `<svg ${attr}>
          <path d="M12 2.6L17.4 9.2A7.2 7.2 0 1 1 6.6 9.2L12 2.6Z" fill="currentColor" fill-opacity="0.18"/>
          <path d="M9 14.5L12 11.2L15 14.5"/>
          <line x1="12" y1="11.2" x2="12" y2="17.8"/>
        </svg>`;

      case "heal":
        return `<svg ${attr}>
          <circle cx="12" cy="12" r="8.8" stroke-dasharray="3 2.5" stroke-opacity="0.55"/>
          <path d="M12 4.2L13.7 10.3L19.8 12L13.7 13.7L12 19.8L10.3 13.7L4.2 12L10.3 10.3Z" fill="currentColor" fill-opacity="0.26"/>
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>
        </svg>`;

      case "eclipse":
        return `<svg ${attr}>
          <circle cx="11.2" cy="12.2" r="7.5" stroke-opacity="0.85"/>
          <circle cx="13.2" cy="11.2" r="6.4" fill="#07080F" stroke="currentColor" stroke-width="1.2"/>
          <path d="M18.2 4.4L19 6.6L21.2 7.4L19 8.2L18.2 10.4L17.4 8.2L15.2 7.4L17.4 6.6Z" fill="currentColor" stroke="none"/>
        </svg>`;

      case "oracle":
        return `<svg ${attr}>
          <path d="M2.2 12C4.8 7.5 8.2 5.4 12 5.4C15.8 5.4 19.2 7.5 21.8 12C19.2 16.5 15.8 18.6 12 18.6C8.2 18.6 4.8 16.5 2.2 12Z" fill="currentColor" fill-opacity="0.12"/>
          <circle cx="12" cy="12" r="3.6"/>
          <polygon points="12,9.8 13.4,12 12,14.2 10.6,12" fill="currentColor" stroke="none"/>
          <line x1="12" y1="2.2" x2="12" y2="4"/>
          <line x1="12" y1="20" x2="12" y2="21.8"/>
        </svg>`;

      case "sacrifice":
        return `<svg ${attr}>
          <polygon points="12,21 4.2,7.2 19.8,7.2" fill="currentColor" fill-opacity="0.16"/>
          <polygon points="12,3 14.4,9.6 21,12 14.4,14.4 12,21 9.6,14.4 3,12 9.6,9.6" stroke-opacity="0.85"/>
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
        </svg>`;

      case "ragnarok":
        return `<svg ${attr}>
          <circle cx="12" cy="12" r="9.6" stroke-dasharray="3.5 2"/>
          <polygon points="12,3.2 19.6,16.4 4.4,16.4" fill="currentColor" fill-opacity="0.14"/>
          <polygon points="12,20.8 19.6,7.6 4.4,7.6" fill="currentColor" fill-opacity="0.14"/>
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>
        </svg>`;

      default:
        return `<svg ${attr}><circle cx="12" cy="12" r="8"/></svg>`;
    }
  }

  function getRagnarokWatermarkSvg() {
    return `<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="54" stroke="#E6CF96" stroke-width="1" stroke-dasharray="6 4"/>
      <circle cx="60" cy="60" r="42" stroke="#FF2A54" stroke-width="0.9"/>
      <polygon points="60,8 105,86 15,86" stroke="#E6CF96" stroke-width="0.9"/>
      <polygon points="60,112 105,34 15,34" stroke="#FF2A54" stroke-width="0.9"/>
    </svg>`;
  }

  function getCardClass(cardType) {
    const t = String(cardType || "").toLowerCase();
    if (t === "ragnarok") return "vfx-card-ragnarok";
    if (t === "overkill" || t === "catastrophe" || t === "penetrate" || t === "aegis") return "vfx-card-fusion2";
    return "vfx-card-base";
  }

  // ==================== 2. STAGE & SHAKE HELPERS ====================
  function getOrCreateStage() {
    const host = document.getElementById("screen-game") || document.getElementById("app") || document.body;
    let stage = host.querySelector(":scope > .vfx-stage");
    if (!stage) {
      stage = document.createElement("div");
      stage.className = "vfx-stage";
      host.appendChild(stage);
    }
    return stage;
  }

  function triggerShake(level = "light") {
    const target = level === "ragnarok"
      ? (document.getElementById("app") || document.getElementById("battle-arena"))
      : (document.getElementById("battle-arena") || document.getElementById("app"));
    if (!target) return;
    const cls = level === "ragnarok"
      ? "vfx-shake-ragnarok"
      : level === "mid"
        ? "vfx-shake-mid"
        : "vfx-shake-light";
    target.classList.remove("vfx-shake-light", "vfx-shake-mid", "vfx-shake-ragnarok");
    void target.offsetWidth;
    target.classList.add(cls);
    const ms = level === "ragnarok" ? 440 : level === "mid" ? 480 : 320;
    setTimeout(() => target.classList.remove(cls), ms);
  }

  function resolveSides(fromSide) {
    const isFromBottom = fromSide === "me" || fromSide === "bottom" || fromSide === "p1";
    return {
      sourceAnchor: isFromBottom ? "bottom" : "top",
      targetAnchor: isFromBottom ? "top" : "bottom",
      toDirClass: isFromBottom ? "is-to-top" : "is-to-bottom",
      returnDirClass: isFromBottom ? "is-to-bottom" : "is-to-top"
    };
  }

  // ==================== 3. RAGNAROK 4-PHASE BUILDER ====================
  function buildRagnarokHtml(targetAnchor) {
    const isTopTarget = targetAnchor === "top";
    const impactY = isTopTarget ? "24%" : "74%";
    const impactSvgY = isTopTarget ? 195 : 535;

    // 3 distinct jagged lightning bolts with branching arcs striking from top down to target
    const bolt1Main = isTopTarget
      ? "M138 0 L114 48 L156 84 L132 132 L176 195"
      : "M136 0 L108 118 L164 198 L118 326 L178 418 L158 535";
    const bolt1BranchA = isTopTarget
      ? "M114 48 L72 96 L90 128"
      : "M164 198 L228 268 L206 318";
    const bolt1BranchB = isTopTarget
      ? "M156 84 L208 118"
      : "M118 326 L64 388 L82 430";

    const bolt2Main = isTopTarget
      ? "M248 0 L268 46 L220 92 L244 140 L194 195"
      : "M242 0 L272 112 L212 204 L256 320 L196 422 L214 535";
    const bolt2BranchA = isTopTarget
      ? "M268 46 L312 88"
      : "M212 204 L148 274 L166 322";
    const bolt2BranchB = isTopTarget
      ? "M220 92 L176 132"
      : "M256 320 L314 386";

    const bolt3Main = isTopTarget
      ? "M186 0 L152 44 L214 86 L160 138 L184 195"
      : "M184 0 L146 116 L222 212 L144 338 L216 436 L182 535";
    const bolt3BranchA = isTopTarget
      ? "M152 44 L100 84 L118 118"
      : "M146 116 L84 188 L108 236";
    const bolt3BranchB = isTopTarget
      ? "M214 86 L274 128 L254 162"
      : "M222 212 L292 288 L268 342";

    const buildBoltSvg = (mainD, brA, brB, delaySec) => `
      <svg class="vfx-rag-bolt-svg" style="--bolt-delay:${delaySec}s;" viewBox="0 0 360 640" preserveAspectRatio="none">
        <path class="is-glow" d="${mainD}"/>
        <path class="is-crimson" d="${mainD}"/>
        <path class="is-platinum" d="${mainD}"/>
        <path class="is-branch" d="${brA}"/>
        <path class="is-branch-core" d="${brA}"/>
        <path class="is-branch" d="${brB}"/>
        <path class="is-branch-core" d="${brB}"/>
        <circle cx="182" cy="${impactSvgY}" r="22" fill="#FFFFFF" opacity="0.88"/>
      </svg>`;

    // Phase 4: 22 Crimson & Gold spark embers bursting outward
    let embersHtml = "";
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      const dist = 70 + Math.round(Math.random() * 145);
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist);
      const size = 4 + (i % 4) * 2;
      const color = i % 2 === 0 ? "#F5C542" : "#FF2A54";
      const delay = (1.56 + (i % 7) * 0.09).toFixed(2);
      embersHtml += `<span class="vfx-rag-ember" style="--ember-origin-y:${impactY};--ember-dx:${dx}px;--ember-dy:${dy}px;--ember-size:${size}px;--ember-color:${color};--ember-delay:${delay}s;"></span>`;
    }

    return `
      <div class="vfx-ragnarok-scene">
        <div class="vfx-ragnarok-blackout"></div>

        <!-- Phase 1: 4-Element Convergence Orbs + Light Streaks -->
        <div class="vfx-rag-orb-track vfx-rag-orb-tl">
          <div class="vfx-rag-comet"><span class="vfx-rag-comet-head"></span><span class="vfx-rag-comet-tail"></span></div>
        </div>
        <div class="vfx-rag-orb-track vfx-rag-orb-tr">
          <div class="vfx-rag-comet"><span class="vfx-rag-comet-head"></span><span class="vfx-rag-comet-tail"></span></div>
        </div>
        <div class="vfx-rag-orb-track vfx-rag-orb-bl">
          <div class="vfx-rag-comet"><span class="vfx-rag-comet-head"></span><span class="vfx-rag-comet-tail"></span></div>
        </div>
        <div class="vfx-rag-orb-track vfx-rag-orb-br">
          <div class="vfx-rag-comet"><span class="vfx-rag-comet-head"></span><span class="vfx-rag-comet-tail"></span></div>
        </div>
        <div class="vfx-rag-singularity"></div>
        <div class="vfx-anchor-center vfx-rag-converge-ring"></div>

        <!-- Phase 2: Giant Dual Rotating Apocalypse Circle + Title -->
        <div class="vfx-ragnarok-ring-outer">
          <svg viewBox="0 0 320 320" fill="none">
            <circle cx="160" cy="160" r="150" stroke="currentColor" stroke-width="1.6" stroke-dasharray="10 6"/>
            <circle cx="160" cy="160" r="134" stroke="currentColor" stroke-width="0.9" opacity="0.8"/>
            <circle cx="160" cy="160" r="106" stroke="currentColor" stroke-width="0.8" stroke-dasharray="4 4" opacity="0.65"/>
            <polygon points="160,12 288,234 32,234" stroke="currentColor" stroke-width="1.35"/>
            <polygon points="160,308 288,86 32,86" stroke="currentColor" stroke-width="0.9" opacity="0.72"/>
          </svg>
        </div>
        <div class="vfx-ragnarok-ring-inner">
          <svg viewBox="0 0 240 240" fill="none">
            <circle cx="120" cy="120" r="110" stroke="currentColor" stroke-width="2" stroke-dasharray="7 4"/>
            <circle cx="120" cy="120" r="82" stroke="#FFF3CF" stroke-width="0.9" opacity="0.75"/>
            <polygon points="120,12 214,174 26,174" stroke="currentColor" stroke-width="1.6"/>
            <polygon points="120,228 214,66 26,66" stroke="currentColor" stroke-width="1.6"/>
          </svg>
        </div>
        <div class="vfx-rag-title-band"></div>
        <div class="vfx-ragnarok-title">RAGNAROK</div>

        <!-- Phase 3: Triple Staggered Lightning Strikes + Impact Shockwaves + Whiteouts -->
        ${buildBoltSvg(bolt1Main, bolt1BranchA, bolt1BranchB, 1.50)}
        ${buildBoltSvg(bolt2Main, bolt2BranchA, bolt2BranchB, 1.74)}
        ${buildBoltSvg(bolt3Main, bolt3BranchA, bolt3BranchB, 1.98)}

        <div class="vfx-anchor-${targetAnchor} vfx-rag-impact-ring" style="--ring-delay:1.51s;--ring-color:#FFF3CF;"></div>
        <div class="vfx-anchor-${targetAnchor} vfx-rag-impact-ring" style="--ring-delay:1.75s;--ring-color:#FF2A54;"></div>
        <div class="vfx-anchor-${targetAnchor} vfx-rag-impact-ring" style="--ring-delay:1.99s;--ring-color:#F5C542;"></div>

        <div class="vfx-ragnarok-whiteout" style="--flash-delay:1.50s;"></div>
        <div class="vfx-ragnarok-whiteout" style="--flash-delay:1.74s;"></div>
        <div class="vfx-ragnarok-whiteout" style="--flash-delay:1.98s;"></div>

        <!-- Phase 4: Crimson & Gold Spark Embers -->
        ${embersHtml}
      </div>`;
  }

  // ==================== 4. BATTLE ACTION VFX ENGINE ====================
  function runSingleActionVfx(type, fromSide, options) {
    const stage = getOrCreateStage();
    const sides = resolveSides(fromSide);
    const node = document.createElement("div");
    node.className = "vfx-node";
    node.dataset.vfxType = type;
    node.dataset.vfxSide = fromSide;

    let durationMs = 520;

    switch (type) {
      case "strike": {
        durationMs = 460;
        const anchor = options.isReflected ? sides.sourceAnchor : sides.targetAnchor;
        node.innerHTML = `
          <div class="vfx-anchor-${anchor}">
            <div class="vfx-slash-wrap">
              <div class="vfx-slash-flash"></div>
              <svg class="vfx-slash-svg" viewBox="0 0 180 180">
                <path class="vfx-slash-arc vfx-slash-arc--1" d="M26 154 Q92 84 158 24"/>
                <path class="vfx-slash-arc vfx-slash-arc--core vfx-slash-arc--1" d="M26 154 Q92 84 158 24"/>
              </svg>
            </div>
          </div>`;
        triggerShake("light");
        break;
      }

      case "overkill": {
        durationMs = 660;
        const anchor = options.isReflected ? sides.sourceAnchor : sides.targetAnchor;
        node.innerHTML = `
          <div class="vfx-anchor-${anchor}">
            <div class="vfx-slash-wrap is-overkill">
              <div class="vfx-slash-flash"></div>
              <svg class="vfx-slash-svg" viewBox="0 0 200 200">
                <path class="vfx-slash-arc vfx-slash-arc--1" d="M24 172 Q98 96 178 24"/>
                <path class="vfx-slash-arc vfx-slash-arc--core vfx-slash-arc--1" d="M24 172 Q98 96 178 24"/>
                <path class="vfx-slash-arc vfx-slash-arc--2" d="M26 30 Q100 102 176 174"/>
                <path class="vfx-slash-arc vfx-slash-arc--core vfx-slash-arc--2" d="M26 30 Q100 102 176 174"/>
                <path class="vfx-slash-arc vfx-slash-arc--3" d="M18 106 Q102 96 184 90"/>
                <path class="vfx-slash-arc vfx-slash-arc--core vfx-slash-arc--3" d="M18 106 Q102 96 184 90"/>
              </svg>
            </div>
          </div>`;
        triggerShake("mid");
        break;
      }

      case "pierce":
      case "penetrate": {
        const isBig = type === "penetrate";
        durationMs = isBig ? 580 : 480;
        node.innerHTML = `
          <div class="vfx-laser-beam ${sides.toDirClass}${isBig ? " is-catastrophe" : ""}"></div>
          <div class="vfx-anchor-${sides.targetAnchor} vfx-star-spark">
            <svg viewBox="0 0 88 88" fill="none">
              <path d="M44 4L50 38L84 44L50 50L44 84L38 50L4 44L38 38Z" fill="#FFF3CF" stroke="#38BDF8" stroke-width="1.5"/>
              <circle cx="44" cy="44" r="9" fill="#FFFFFF"/>
            </svg>
          </div>`;
        triggerShake(isBig ? "mid" : "light");
        break;
      }

      case "shield":
      case "aegis": {
        const isAegis = type === "aegis";
        durationMs = isAegis && options.isReflected ? 660 : 620;
        const strokeColor = isAegis ? "#FFF3CF" : "#38BDF8";
        const fillColor = isAegis ? "rgba(56,189,248,0.22)" : "rgba(37,99,235,0.18)";
        node.innerHTML = `
          <div class="vfx-anchor-${sides.sourceAnchor} vfx-hex-shield${isAegis ? " is-aegis" : ""}">
            <svg viewBox="0 0 140 140" fill="none">
              <polygon points="70,8 124,39 124,101 70,132 16,101 16,39" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2.2"/>
              <polygon points="70,22 112,46 112,94 70,118 28,94 28,46" stroke="#E6CF96" stroke-width="1" stroke-dasharray="5 3" opacity="0.85"/>
              <line x1="70" y1="8" x2="70" y2="132" stroke="${strokeColor}" stroke-width="0.7" opacity="0.45"/>
              <line x1="16" y1="39" x2="124" y2="101" stroke="${strokeColor}" stroke-width="0.7" opacity="0.45"/>
              <line x1="124" y1="39" x2="16" y2="101" stroke="${strokeColor}" stroke-width="0.7" opacity="0.45"/>
            </svg>
          </div>
          ${isAegis && options.isReflected ? `<div class="vfx-anchor-${sides.sourceAnchor} vfx-reflect-flash"></div>` : ""}`;
        if (isAegis && options.isReflected) {
          triggerShake("mid");
        }
        break;
      }

      case "drain": {
        const fizzle = Boolean(options.isDrainFailed);
        durationMs = fizzle ? 600 : 700;
        const orbCount = 10;
        let orbsHtml = "";
        for (let i = 0; i < orbCount; i++) {
          const ox = Math.round((Math.random() - 0.5) * 64);
          const curve = Math.round((Math.random() - 0.5) * 56);
          const size = 6 + (i % 4) * 2;
          const delay = (i * 0.032).toFixed(3);
          orbsHtml += `<span class="vfx-drain-orb" style="--vfx-ox:${ox}px;--vfx-curve:${curve}px;--vfx-size:${size}px;--vfx-delay:${delay}s;"></span>`;
        }
        node.innerHTML = `
          <div class="vfx-drain-stream ${sides.returnDirClass}${fizzle ? " is-fizzle" : ""}">
            ${orbsHtml}
          </div>`;
        break;
      }

      case "heal": {
        durationMs = 700;
        const fieldClass = sides.sourceAnchor === "top" ? "is-top" : "is-bottom";
        let motes = "";
        for (let i = 0; i < 8; i++) {
          const x = 14 + Math.round((i / 7) * 72 + (Math.random() - 0.5) * 8);
          const drift = Math.round((Math.random() - 0.5) * 24);
          const size = 5 + (i % 3) * 2;
          const delay = (i * 0.045).toFixed(3);
          motes += `<span class="vfx-heal-mote" style="--vfx-x:${x}%;--vfx-drift:${drift}px;--vfx-size:${size}px;--vfx-delay:${delay}s;"></span>`;
        }
        for (let i = 0; i < 4; i++) {
          const x = 22 + i * 19;
          const drift = Math.round((Math.random() - 0.5) * 16);
          const delay = (0.06 + i * 0.09).toFixed(3);
          motes += `
            <span class="vfx-heal-star" style="--vfx-x:${x}%;--vfx-drift:${drift}px;--vfx-size:15px;--vfx-delay:${delay}s;">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10Z"/></svg>
            </span>`;
        }
        node.innerHTML = `<div class="vfx-heal-field ${fieldClass}">${motes}</div>`;
        break;
      }

      case "eclipse": {
        durationMs = 920;
        node.innerHTML = `
          <div class="vfx-eclipse-scene">
            <div class="vfx-eclipse-veil"></div>
            <div class="vfx-eclipse-core">
              <div class="vfx-eclipse-ripple" style="--vfx-delay:0.24s;"></div>
              <div class="vfx-eclipse-ripple" style="--vfx-delay:0.38s;"></div>
              <div class="vfx-eclipse-corona"></div>
              <div class="vfx-eclipse-moon"></div>
              <div class="vfx-eclipse-diamond">
                <svg viewBox="0 0 44 44" fill="currentColor">
                  <path d="M22 0L25.5 18.5L44 22L25.5 25.5L22 44L18.5 25.5L0 22L18.5 18.5Z"/>
                </svg>
              </div>
            </div>
          </div>`;
        break;
      }

      case "oracle": {
        durationMs = 920;
        node.innerHTML = `
          <div class="vfx-oracle-scene">
            <div class="vfx-oracle-veil"></div>
            <div class="vfx-oracle-circle">
              <svg viewBox="0 0 200 200" fill="none">
                <circle cx="100" cy="100" r="90" stroke="currentColor" stroke-width="1.2" stroke-dasharray="6 4"/>
                <circle cx="100" cy="100" r="68" stroke="currentColor" stroke-width="0.8" opacity="0.65"/>
                <polygon points="100,14 174,142 26,142" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
                <polygon points="100,186 174,58 26,58" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
              </svg>
            </div>
            <div class="vfx-oracle-eye">
              <svg viewBox="0 0 144 78" fill="none">
                <path d="M6 39Q72 -8 138 39Q72 86 6 39Z" fill="rgba(7,8,15,0.88)" stroke="currentColor" stroke-width="1.8"/>
                <circle cx="72" cy="39" r="20" stroke="#E6CF96" stroke-width="1.4" fill="rgba(230,207,150,0.16)"/>
                <polygon points="72,26 78,39 72,52 66,39" fill="#FFF3CF"/>
                <circle cx="72" cy="39" r="3" fill="#07080F"/>
              </svg>
            </div>
            <div class="vfx-oracle-scan-beam ${sides.toDirClass}"></div>
          </div>`;
        break;
      }

      case "sacrifice": {
        durationMs = 720;
        const startY = sides.sourceAnchor === "bottom" ? 155 : -155;
        let orbs = "";
        for (let i = 0; i < 8; i++) {
          const sx = Math.round((Math.random() - 0.5) * 140);
          const sy = startY + Math.round((Math.random() - 0.5) * 40);
          const delay = (i * 0.024).toFixed(3);
          orbs += `<span class="vfx-sacrifice-orb" style="--vfx-sx:${sx}px;--vfx-sy:${sy}px;--vfx-delay:${delay}s;"></span>`;
        }
        node.innerHTML = `
          <div class="vfx-sacrifice-scene">
            <div class="vfx-sacrifice-veil"></div>
            ${orbs}
            <div class="vfx-sacrifice-circle">
              <svg viewBox="0 0 160 160" fill="none">
                <circle cx="80" cy="80" r="70" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 3"/>
                <polygon points="80,14 138,116 22,116" stroke="currentColor" stroke-width="1.2"/>
                <polygon points="80,146 138,44 22,44" stroke="#E6CF96" stroke-width="0.9" opacity="0.75"/>
              </svg>
            </div>
            <div class="vfx-sacrifice-wave ${sides.toDirClass}"></div>
          </div>`;
        triggerShake("light");
        break;
      }

      case "ragnarok": {
        durationMs = 2820;
        node.innerHTML = buildRagnarokHtml(sides.targetAnchor);
        // Multi-stage impact shakes synced to convergence & 3 lightning strikes
        setTimeout(() => triggerShake("mid"), 780);
        setTimeout(() => triggerShake("ragnarok"), 1500);
        setTimeout(() => triggerShake("ragnarok"), 1740);
        setTimeout(() => triggerShake("ragnarok"), 1980);
        break;
      }

      default:
        return Promise.resolve();
    }

    stage.appendChild(node);
    playSfx(type, options);

    return new Promise((resolve) => {
      setTimeout(() => {
        if (node.parentNode) node.parentNode.removeChild(node);
        resolve();
      }, durationMs);
    });
  }

  function playActionVfx(actionType, fromSide = "me", options = {}) {
    const type = normalizeType(actionType, options);
    if (!type) return Promise.resolve();

    // Queue fullscreen special effects (ECLIPSE / ORACLE / SACRIFICE / RAGNAROK) sequentially
    if (FULLSCREEN_QUEUED_TYPES.has(type)) {
      return enqueueFullscreenVfx(() => runSingleActionVfx(type, fromSide, options));
    }

    // Play regular combat & fusion effects immediately
    return runSingleActionVfx(type, fromSide, options);
  }

  // ==================== PUBLIC API ====================
  window.ArcanaVFX = {
    getCardIconSvg,
    getRagnarokWatermarkSvg,
    getCardClass,
    playActionVfx,
    playSfx,
    triggerShake
  };
})();
