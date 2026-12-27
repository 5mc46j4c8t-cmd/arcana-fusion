/**
 * ARCANA FUSION — Contract Arcana ("契約アルカナ") System
 * File: arcana.js
 * Exposes all data, logic, SVG sigils, animations, and Web Audio SFX on window.ArcanaSystem
 */
(() => {
  "use strict";

  const SOUND_PREF_KEY = "af_sound_v32";
  const WORLD_TRIGGER_KINDS = new Set(["sacrifice", "eclipse", "oracle"]);
  const ATTACK_BASE_DAMAGE = {
    strike: 3,
    overkill: 6,
    pierce: 2,
    catastrophe: 4,
    drain: 2,
    ragnarok: 8
  };

  // ==================== 5 CONTRACT ARCANA DEFINITIONS ====================
  const DEFS = {
    fool: {
      id: "fool",
      numeral: "0",
      nameJa: "愚者",
      nameEn: "THE FOOL",
      shortRule: "手札2枚以下で攻撃+2",
      effectDesc: "ターン開始時（ドロー後）の手札が2枚以下のとき、自身の攻撃カードのダメージが+2される。",
      conditionDesc: "発動条件: ターン開始時（ドロー後）の手札枚数 2枚以下",
      accentColor: "#FF2A54"
    },
    lovers: {
      id: "lovers",
      numeral: "VI",
      nameJa: "恋人",
      nameEn: "THE LOVERS",
      shortRule: "純同種2枚融合を強化",
      effectDesc: "COREを使わない同種2枚融合（STRIKE×2 / PIERCE×2）の攻撃値が+1される。SHIELD×2のAEGISは発動時にHP+1回復する。",
      conditionDesc: "発動条件: COREなしの同種2枚融合を実行",
      accentColor: "#FF4DA6"
    },
    wheel: {
      id: "wheel",
      numeral: "X",
      nameJa: "運命の輪",
      nameEn: "WHEEL OF FORTUNE",
      shortRule: "奇数:攻+1 / 偶数:被ダメ-1",
      effectDesc: "奇数ターンは自身の攻撃カードのダメージが+1され、偶数ターンは受けるダメージ（反射含む）を-1軽減する（最小0）。",
      conditionDesc: "発動条件: 常時発動（ターン数の奇偶で効果切替）",
      accentColor: "#FFB830",
      accentColorEven: "#38BDF8"
    },
    justice: {
      id: "justice",
      numeral: "XI",
      nameJa: "正義",
      nameEn: "JUSTICE",
      shortRule: "HP劣勢時 攻+1＆被ダメ-1",
      effectDesc: "ターン開始時のHPが相手より低いとき、自身の攻撃値が+1され、受けるダメージ（反射含む）を-1軽減する（最小0）。",
      conditionDesc: "発動条件: ターン開始時に 自分のHP ＜ 相手のHP",
      accentColor: "#F5C542"
    },
    world: {
      id: "world",
      numeral: "XXI",
      nameJa: "世界",
      nameEn: "THE WORLD",
      shortRule: "秘術の次ターン全強化",
      effectDesc: "SACRIFICE・ECLIPSE・ORACLEのいずれかを発動した次のターン、攻撃+2・回復+2・被ダメ-1（最小0）の全強化状態となる。",
      conditionDesc: "発動条件: 前ターンに SACRIFICE / ECLIPSE / ORACLE を発動",
      accentColor: "#E2E8F0"
    }
  };

  const IDS = Object.keys(DEFS);

  // ==================== DEDICATED GEOMETRIC SVG SIGILS ====================
  function getSvg(arcanaId, size = 20) {
    const attr = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (arcanaId) {
      case "fool":
        return `<svg ${attr}>
          <path d="M5.2 5.8A9.2 9.2 0 0 1 16.5 3.9"/>
          <path d="M19.8 7.2A9.2 9.2 0 0 1 18.6 18.4"/>
          <path d="M14.2 20.9A9.2 9.2 0 0 1 3.3 14.4"/>
          <path d="M3.1 10.2L4.9 9.1"/>
          <path d="M18.9 4.5L20.4 3.2"/>
          <polygon points="12,18.2 10.3,13.6 5.6,12.2 10.3,10.8 12,6.2 13.7,10.8 18.4,12.2 13.7,13.6" fill="currentColor" fill-opacity="0.18"/>
          <line x1="12" y1="18.2" x2="12" y2="21.5"/>
        </svg>`;

      case "lovers":
        return `<svg ${attr}>
          <polygon points="9.2,4 15.2,12 9.2,20 3.2,12"/>
          <polygon points="14.8,4 20.8,12 14.8,20 8.8,12"/>
          <polygon points="12,8.4 14.6,12 12,15.6 9.4,12" fill="currentColor" fill-opacity="0.32" stroke="none"/>
        </svg>`;

      case "wheel":
        return `<svg ${attr}>
          <circle cx="12" cy="12" r="7.4"/>
          <circle cx="12" cy="12" r="2.3" fill="currentColor" fill-opacity="0.25"/>
          <line x1="12" y1="2" x2="12" y2="9.7"/>
          <line x1="12" y1="14.3" x2="12" y2="22"/>
          <line x1="2" y1="12" x2="9.7" y2="12"/>
          <line x1="14.3" y1="12" x2="22" y2="12"/>
          <line x1="4.9" y1="4.9" x2="10.4" y2="10.4"/>
          <line x1="13.6" y1="13.6" x2="19.1" y2="19.1"/>
          <line x1="19.1" y1="4.9" x2="13.6" y2="10.4"/>
          <line x1="10.4" y1="13.6" x2="4.9" y2="19.1"/>
        </svg>`;

      case "justice":
        return `<svg ${attr}>
          <line x1="12" y1="2.2" x2="12" y2="21.5"/>
          <line x1="9.2" y1="17.8" x2="14.8" y2="17.8"/>
          <line x1="4.2" y1="7.5" x2="19.8" y2="7.5"/>
          <polygon points="4.2,7.5 1.9,13.2 6.5,13.2" fill="currentColor" fill-opacity="0.16"/>
          <polygon points="19.8,7.5 17.5,13.2 22.1,13.2" fill="currentColor" fill-opacity="0.16"/>
          <polygon points="12,2.2 13.5,5.2 12,6.4 10.5,5.2" fill="currentColor"/>
        </svg>`;

      case "world":
        return `<svg ${attr}>
          <path d="M9.6 20.6A8.8 8.8 0 0 1 7.2 4.6"/>
          <path d="M14.4 20.6A8.8 8.8 0 0 0 16.8 4.6"/>
          <path d="M4.2 9.4L2.4 8.2"/>
          <path d="M3.6 13.4L1.8 13.1"/>
          <path d="M5.4 17.2L3.8 18"/>
          <path d="M19.8 9.4L21.6 8.2"/>
          <path d="M20.4 13.4L22.2 13.1"/>
          <path d="M18.6 17.2L20.2 18"/>
          <polygon points="12,4.4 13.8,10.2 19.6,12 13.8,13.8 12,19.6 10.2,13.8 4.4,12 10.2,10.2" fill="currentColor" fill-opacity="0.25"/>
        </svg>`;

      default:
        return `<svg ${attr}><circle cx="12" cy="12" r="8"/></svg>`;
    }
  }

  // Unified Arcane Circle & Starburst SVG for Tarot Back (matches normal card back & title emblem)
  function getTarotBackArcaneSvg() {
    return `<svg viewBox="0 0 100 156" fill="none" aria-hidden="true">
      <line x1="50" y1="8" x2="50" y2="148" stroke="#E6CF96" stroke-width="0.6" opacity="0.35"/>
      <line x1="12" y1="78" x2="88" y2="78" stroke="#E6CF96" stroke-width="0.6" opacity="0.35"/>
      <polygon points="50,12 53,18 50,24 47,18" fill="#E6CF96" opacity="0.72"/>
      <polygon points="50,132 53,138 50,144 47,138" fill="#E6CF96" opacity="0.72"/>
      <circle cx="50" cy="78" r="36" stroke="#E6CF96" stroke-width="1.15" stroke-dasharray="4 3" opacity="0.9"/>
      <circle cx="50" cy="78" r="29" stroke="#E6CF96" stroke-width="0.7" opacity="0.55"/>
      <circle cx="50" cy="78" r="19" stroke="#E6CF96" stroke-width="0.75" stroke-dasharray="2.5 2.5" opacity="0.7"/>
      <polygon points="50,42 81,96 19,96" stroke="#E6CF96" stroke-width="1.05" opacity="0.88"/>
      <polygon points="50,114 81,60 19,60" stroke="#E6CF96" stroke-width="1.05" opacity="0.88"/>
      <polygon points="50,52 55.5,72.5 76,78 55.5,83.5 50,104 44.5,83.5 24,78 44.5,72.5" fill="rgba(230,207,150,0.12)" stroke="#FFF1C9" stroke-width="0.9"/>
      <circle cx="50" cy="78" r="5" fill="#E6CF96"/>
      <circle cx="50" cy="78" r="2.1" fill="#07080F"/>
    </svg>`;
  }

  // Unified Arcane Circle & Starburst Watermark SVG for Tarot Front
  function getTarotFrontArcaneSvg() {
    return `<svg viewBox="0 0 114 180" fill="none" aria-hidden="true">
      <circle cx="57" cy="84" r="46" stroke="#E6CF96" stroke-width="0.85" stroke-dasharray="5 3.5" opacity="0.6"/>
      <circle cx="57" cy="84" r="36" stroke="#E6CF96" stroke-width="0.6" opacity="0.4"/>
      <polygon points="57,38 96,106 18,106" stroke="#E6CF96" stroke-width="0.65" opacity="0.38"/>
      <polygon points="57,130 96,62 18,62" stroke="#E6CF96" stroke-width="0.65" opacity="0.38"/>
      <line x1="57" y1="14" x2="57" y2="166" stroke="#E6CF96" stroke-width="0.5" opacity="0.25"/>
      <line x1="12" y1="84" x2="102" y2="84" stroke="#E6CF96" stroke-width="0.5" opacity="0.25"/>
      <polygon points="15,15 17.5,18.5 15,22 12.5,18.5" fill="#E6CF96" opacity="0.6"/>
      <polygon points="99,15 101.5,18.5 99,22 96.5,18.5" fill="#E6CF96" opacity="0.6"/>
      <polygon points="15,158 17.5,161.5 15,165 12.5,161.5" fill="#E6CF96" opacity="0.6"/>
      <polygon points="99,158 101.5,161.5 99,165 96.5,161.5" fill="#E6CF96" opacity="0.6"/>
    </svg>`;
  }

  function getThemeClass(arcanaId, turn = 1) {
    if (arcanaId === "wheel") {
      return turn % 2 === 1 ? "arcana-theme-wheel-odd" : "arcana-theme-wheel-even";
    }
    return DEFS[arcanaId] ? `arcana-theme-${arcanaId}` : "";
  }

  function isPurePair(cardTypes) {
    if (!Array.isArray(cardTypes) || cardTypes.length !== 2) return false;
    const [a, b] = cardTypes;
    return a === b && (a === "strike" || a === "pierce" || a === "shield");
  }

  function isWorldTrigger(kind) {
    return WORLD_TRIGGER_KINDS.has(kind);
  }

  // ==================== WEB AUDIO API ARCANA SFX ====================
  let audioCtx = null;

  function getSoundSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SOUND_PREF_KEY) || "null");
      if (saved) {
        return {
          seOn: saved.seOn !== false,
          seVol: typeof saved.seVol === "number" ? saved.seVol : 0.75
        };
      }
    } catch (_) {}
    return { seOn: true, seVol: 0.75 };
  }

  function getAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTarotFlipAndFifthChord() {
    const prefs = getSoundSettings();
    if (!prefs.seOn || prefs.seVol <= 0) return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = prefs.seVol;

    const dur = 0.19;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.Q.setValueAtTime(1.8, now);
    flt.frequency.setValueAtTime(900, now);
    flt.frequency.exponentialRampToValueAtTime(3400, now + dur);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(flt).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    const notes = [
      { f: 293.66, type: "triangle", gain: 0.16, delay: 0.06, len: 1.15 },
      { f: 440.00, type: "triangle", gain: 0.15, delay: 0.09, len: 1.18 },
      { f: 587.33, type: "sine",     gain: 0.12, delay: 0.12, len: 1.25 },
      { f: 880.00, type: "sine",     gain: 0.08, delay: 0.15, len: 1.30 }
    ];

    notes.forEach((n) => {
      const t0 = now + n.delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(n.gain * vol, t0 + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + n.len);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + n.len + 0.04);
    });
  }

  function playCrystalBell() {
    const prefs = getSoundSettings();
    if (!prefs.seOn || prefs.seVol <= 0) return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = prefs.seVol;

    const partials = [
      { f: 1318.51, gain: 0.16, len: 0.62, delay: 0 },
      { f: 1975.53, gain: 0.10, len: 0.52, delay: 0.015 },
      { f: 2637.02, gain: 0.07, len: 0.44, delay: 0.03 },
      { f: 3951.07, gain: 0.035, len: 0.30, delay: 0.045 }
    ];

    partials.forEach((p) => {
      const t0 = now + p.delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(p.gain * vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + p.len);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + p.len + 0.03);
    });
  }

  // ==================== 1. DRAW PAIR ====================
  function drawPair() {
    const pool = IDS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return [pool[0], pool[1]];
  }

  // ==================== 2. GET MODIFIERS ====================
  function getModifiers(ctx = {}) {
    const arcanaId = ctx.arcanaId || null;
    const turn = Number(ctx.turn) || 1;
    const handCount = typeof ctx.handCount === "number" ? ctx.handCount : 4;
    const myHp = typeof ctx.myHp === "number" ? ctx.myHp : 15;
    const oppHp = typeof ctx.oppHp === "number" ? ctx.oppHp : 15;
    const cardTypes = Array.isArray(ctx.selectedCardTypes)
      ? ctx.selectedCardTypes
      : (Array.isArray(ctx.cardTypes) ? ctx.cardTypes : []);
    const selectedKind = ctx.selectedKind || ctx.kind || "";
    const worldActive = Boolean(ctx.worldActive || ctx.worldReady);

    const purePair = isPurePair(cardTypes);
    const result = {
      arcanaId,
      atkBonus: 0,
      dmgReduce: 0,
      healBonus: 0,
      aegisHealBonus: 0,
      active: false,
      activeTag: "",
      label: DEFS[arcanaId] ? DEFS[arcanaId].nameJa : "",
      themeClass: getThemeClass(arcanaId, turn),
      isWorldLiberated: false,
      isPurePair: purePair
    };

    switch (arcanaId) {
      case "fool": {
        if (handCount <= 2) {
          result.atkBonus = 2;
          result.active = true;
          result.activeTag = "ATK+2";
        }
        break;
      }

      case "lovers": {
        if (purePair) {
          if (selectedKind === "aegis" || cardTypes[0] === "shield") {
            result.aegisHealBonus = 1;
            result.active = true;
            result.activeTag = "HP+1";
          } else {
            result.atkBonus = 1;
            result.active = true;
            result.activeTag = "ATK+1";
          }
        }
        break;
      }

      case "wheel": {
        result.active = true;
        if (turn % 2 === 1) {
          result.atkBonus = 1;
          result.activeTag = "ATK+1";
        } else {
          result.dmgReduce = 1;
          result.activeTag = "DMG-1";
        }
        break;
      }

      case "justice": {
        if (myHp < oppHp) {
          result.atkBonus = 1;
          result.dmgReduce = 1;
          result.active = true;
          result.activeTag = "ATK+1 / -1";
        }
        break;
      }

      case "world": {
        if (worldActive) {
          result.atkBonus = 2;
          result.healBonus = 2;
          result.dmgReduce = 1;
          result.active = true;
          result.isWorldLiberated = true;
          result.activeTag = "ALL UP";
        }
        break;
      }

      default:
        break;
    }

    return result;
  }

  // ==================== 3. UNIFIED DAMAGE & HEAL CALCULATOR ====================
  function resolveSingleExchange(atkKind, targetDef, atkMod = {}, defMod = {}) {
    const base = ATTACK_BASE_DAMAGE[atkKind] || 0;
    const atkBonus = base > 0 ? (Number(atkMod.atkBonus) || 0) : 0;
    const defReduce = Number(defMod.dmgReduce) || 0;
    const selfReduce = Number(atkMod.dmgReduce) || 0;

    // Step 1: Base + Attack Buff
    const power = base > 0 ? base + atkBonus : 0;

    let rawToTarget = 0;
    let rawToSelf = 0;
    let reflected = false;
    let shieldPierced = false;

    // Step 2: SHIELD / AEGIS Interaction
    switch (atkKind) {
      case "strike":
        if (targetDef === "shield") {
          rawToTarget = 0;
        } else if (targetDef === "aegis") {
          rawToSelf = power;
          reflected = true;
        } else {
          rawToTarget = power;
        }
        break;

      case "overkill":
        if (targetDef === "shield") {
          rawToTarget = Math.ceil(power / 2);
          shieldPierced = true;
        } else if (targetDef === "aegis") {
          rawToSelf = power;
          reflected = true;
        } else {
          rawToTarget = power;
        }
        break;

      case "pierce":
        if (targetDef === "shield") {
          rawToTarget = power;
          shieldPierced = true;
        } else if (targetDef === "aegis") {
          rawToTarget = 0;
        } else {
          rawToTarget = power;
        }
        break;

      case "catastrophe":
        if (targetDef === "shield") {
          rawToTarget = power;
          shieldPierced = true;
        } else if (targetDef === "aegis") {
          rawToTarget = Math.ceil(power / 2);
          shieldPierced = true;
        } else {
          rawToTarget = power;
        }
        break;

      case "drain":
        if (targetDef === "shield") {
          rawToTarget = 0;
        } else if (targetDef === "aegis") {
          rawToSelf = power;
          reflected = true;
        } else {
          rawToTarget = power;
        }
        break;

      case "ragnarok":
        rawToTarget = power;
        shieldPierced = targetDef !== "none";
        break;

      default:
        break;
    }

    // Step 3: Damage Reduction (if >= 1, reduce by dmgReduce, min 0; reflection also reduced)
    let dmgToTarget = rawToTarget;
    let targetReducedBy = 0;
    if (dmgToTarget >= 1 && defReduce > 0) {
      const reduced = Math.max(0, dmgToTarget - defReduce);
      targetReducedBy = dmgToTarget - reduced;
      dmgToTarget = reduced;
    }

    let dmgToSelf = rawToSelf;
    let selfReducedBy = 0;
    if (dmgToSelf >= 1 && selfReduce > 0) {
      const reduced = Math.max(0, dmgToSelf - selfReduce);
      selfReducedBy = dmgToSelf - reduced;
      dmgToSelf = reduced;
    }

    // Step 4: Heal Calculation (DRAIN independent: final dealt == 0 => no heal & noDrain flag)
    const healBonus = Number(atkMod.healBonus) || 0;
    const aegisHealBonus = Number(atkMod.aegisHealBonus) || 0;
    let healAmount = 0;
    let noDrain = false;

    if (atkKind === "heal" || atkKind === "ragnarok") {
      healAmount = 4 + healBonus;
    } else if (atkKind === "aegis") {
      if (aegisHealBonus > 0) {
        healAmount = aegisHealBonus + healBonus;
      }
    } else if (atkKind === "drain") {
      if (dmgToTarget > 0) {
        healAmount = 2 + healBonus;
      } else {
        healAmount = 0;
        noDrain = true;
      }
    }

    return {
      basePower: base,
      atkBonusApplied: atkBonus,
      power,
      dmgToTarget,
      dmgToSelf,
      targetReducedBy,
      selfReducedBy,
      reflected,
      shieldPierced,
      healAmount,
      noDrain
    };
  }

  function calcDamageAndHeal(arg1, arg2, arg3, arg4) {
    if (arg1 && typeof arg1 === "object" && arg1.p1 && arg1.p2) {
      const p1 = arg1.p1;
      const p2 = arg1.p2;
      const def1 = p1.kind === "aegis" ? "aegis" : p1.kind === "shield" ? "shield" : "none";
      const def2 = p2.kind === "aegis" ? "aegis" : p2.kind === "shield" ? "shield" : "none";

      const r1 = resolveSingleExchange(p1.kind, def2, p1.mod || {}, p2.mod || {});
      const r2 = resolveSingleExchange(p2.kind, def1, p2.mod || {}, p1.mod || {});

      return {
        p1: r1,
        p2: r2,
        p1DmgDealt: r1.dmgToTarget + (r2.reflected ? r2.dmgToSelf : 0),
        p2DmgDealt: r2.dmgToTarget + (r1.reflected ? r1.dmgToSelf : 0),
        p1DmgTaken: r2.dmgToTarget + r1.dmgToSelf,
        p2DmgTaken: r1.dmgToTarget + r2.dmgToSelf,
        p1HealAmount: r1.healAmount,
        p2HealAmount: r2.healAmount,
        p1NoDrain: r1.noDrain,
        p2NoDrain: r2.noDrain
      };
    }

    return resolveSingleExchange(arg1, arg2 || "none", arg3 || {}, arg4 || {});
  }

  // ==================== 4. CPU EVALUATION BONUS ====================
  function scoreCpuBonus(arcanaId, ctx = {}) {
    if (!arcanaId || !DEFS[arcanaId]) return 0;

    const kind = ctx.kind || "";
    const cardTypes = Array.isArray(ctx.cardTypes) ? ctx.cardTypes : [];
    const cardsUsed = cardTypes.length || (ctx.isFusion ? 2 : 1);
    const turn = Number(ctx.turn) || 1;
    const handCount = typeof ctx.handCount === "number" ? ctx.handCount : 4;
    const myHp = typeof ctx.myHp === "number" ? ctx.myHp : 15;
    const oppHp = typeof ctx.oppHp === "number" ? ctx.oppHp : 15;
    const worldActive = Boolean(ctx.worldActive || ctx.worldReady);

    const isAttack = Boolean(ATTACK_BASE_DAMAGE[kind]);
    const isHeal = kind === "heal" || kind === "drain" || kind === "ragnarok";
    const isDefense = kind === "shield" || kind === "aegis";

    let bonus = 0;

    switch (arcanaId) {
      case "fool": {
        if (handCount <= 2) {
          if (isAttack) bonus += 3.2;
          if (kind === "core" || kind === "sacrifice") bonus -= 1.8;
        } else {
          if (cardsUsed >= 2) bonus += 2.2;
          if (handCount - cardsUsed + 1 <= 2) bonus += 1.6;
          if (kind === "core" || kind === "sacrifice") bonus -= 1.4;
        }
        break;
      }

      case "lovers": {
        if (isPurePair(cardTypes)) {
          bonus += kind === "aegis" ? 2.4 : 2.8;
        } else if (ctx.isFusion && cardTypes.includes("core")) {
          bonus -= 0.3;
        }
        break;
      }

      case "wheel": {
        if (turn % 2 === 1) {
          if (isAttack) bonus += 1.8;
        } else {
          if (isDefense || isHeal) bonus += 1.2;
          if (kind === "sacrifice" && myHp >= 6) bonus += 0.8;
        }
        break;
      }

      case "justice": {
        if (myHp < oppHp) {
          if (isAttack) bonus += 1.8;
          if (isHeal || isDefense) bonus += 1.0;
        }
        break;
      }

      case "world": {
        if (worldActive) {
          if (isAttack) bonus += 3.4;
          if (isHeal) bonus += 2.6;
          if (kind === "drain") bonus += 1.2;
          if (isWorldTrigger(kind)) bonus -= 0.8;
        } else if (isWorldTrigger(kind)) {
          if (kind === "sacrifice") {
            bonus += myHp >= 7 ? 2.2 : -1.0;
          } else {
            bonus += 2.4;
          }
        }
        break;
      }

      default:
        break;
    }

    return bonus;
  }

  // ==================== 5. MATCH-START REVEAL CUT-IN OVERLAY ====================
  function getMountRoot() {
    return document.getElementById("screen-game") || document.getElementById("app") || document.body;
  }

  function buildTarotSlotHtml(arcanaId, position, ownerLabel) {
    const def = DEFS[arcanaId] || DEFS.fool;
    const themeClass = getThemeClass(arcanaId, 1);
    return `
      <div class="arcana-reveal-slot arcana-reveal-slot--${position} ${themeClass}" data-reveal-slot="${position}">
        <div class="arcana-reveal-owner">${escapeHtml(ownerLabel)}</div>
        <div class="arcana-tarot-scene">
          <div class="arcana-tarot-card" data-reveal-card="${position}">
            <div class="arcana-tarot-face arcana-tarot-back">
              <div class="arcana-tarot-back-art">${getTarotBackArcaneSvg()}</div>
              <div class="arcana-tarot-back-label">ARCANA</div>
            </div>
            <div class="arcana-tarot-face arcana-tarot-front">
              <div class="arcana-tarot-front-bg">${getTarotFrontArcaneSvg()}</div>
              <div class="arcana-tarot-shimmer"></div>
              <div class="arcana-tarot-numeral">${def.numeral}</div>
              <div class="arcana-tarot-emblem">${getSvg(arcanaId, 30)}</div>
              <div class="arcana-tarot-titles">
                <div class="arcana-tarot-title">${def.nameJa}</div>
                <div class="arcana-tarot-sub">${def.shortRule}</div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function playRevealCutin(myId, oppId, onComplete, options = {}) {
    const root = getMountRoot();
    if (!root || !DEFS[myId] || !DEFS[oppId]) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    root.querySelectorAll(".arcana-reveal-overlay").forEach((el) => el.remove());

    const oppOwner = options.oppLabel || "OPPONENT ARCANA";
    const myOwner = options.myLabel || "YOUR CONTRACT ARCANA";

    const overlay = document.createElement("div");
    overlay.className = "arcana-reveal-overlay";
    overlay.innerHTML = `
      <div class="arcana-reveal-header">CONTRACT ARCANA REVEAL</div>
      <div class="arcana-reveal-stage">
        ${buildTarotSlotHtml(oppId, "top", oppOwner)}
        <div class="arcana-reveal-divider"></div>
        ${buildTarotSlotHtml(myId, "bottom", myOwner)}
      </div>`;

    root.appendChild(overlay);

    let finished = false;
    const timers = [];

    const cleanupAndFinish = () => {
      if (finished) return;
      finished = true;
      timers.forEach((t) => clearTimeout(t));
      overlay.remove();
      if (typeof onComplete === "function") onComplete();
    };

    overlay.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      cleanupAndFinish();
    }, { once: true });

    // Ensure initial back-face layout is painted before starting transitions
    requestAnimationFrame(() => {
      if (finished) return;
      void overlay.offsetWidth;
      overlay.classList.add("is-visible");
    });

    // 400ms: Guaranteed 3D flip to front face + Tarot Flip SFX & Fifth Chord
    timers.push(setTimeout(() => {
      if (finished) return;
      playTarotFlipAndFifthChord();
      overlay.querySelectorAll(".arcana-tarot-card").forEach((card) => {
        void card.offsetWidth;
        card.classList.add("is-flipped");
      });
    }, 400));

    // 1860ms: Converge into HP-bar badge positions
    timers.push(setTimeout(() => {
      if (finished) return;
      overlay.querySelectorAll(".arcana-reveal-slot").forEach((s) => s.classList.add("is-converging"));
      overlay.classList.add("is-closing");
    }, 1860));

    // 2480ms: Complete
    timers.push(setTimeout(() => {
      cleanupAndFinish();
    }, 2480));
  }

  // ==================== 6. BADGE RENDERING ====================
  const wheelAngleMap = new WeakMap();
  const prevTurnMap = new WeakMap();

  function renderBadge(containerEl, arcanaId, badgeState = {}) {
    if (!containerEl || !DEFS[arcanaId]) return null;

    const def = DEFS[arcanaId];
    const turn = Number(badgeState.turn) || 1;
    const isActive = Boolean(badgeState.active);
    const activeTag = badgeState.activeTag || "";
    const themeClass = getThemeClass(arcanaId, turn);
    const side = badgeState.side || (containerEl.id && containerEl.id.includes("top") ? "top" : "bottom");

    const prevTurn = prevTurnMap.get(containerEl);
    const isWheel = arcanaId === "wheel";
    let shouldSpin = false;
    let wheelFromDeg = wheelAngleMap.get(containerEl) || 0;

    if (isWheel) {
      if (typeof prevTurn === "number" && prevTurn !== turn) {
        shouldSpin = true;
        wheelAngleMap.set(containerEl, wheelFromDeg + 45);
      } else if (typeof prevTurn !== "number") {
        wheelFromDeg = turn % 2 === 1 ? 0 : 45;
        wheelAngleMap.set(containerEl, wheelFromDeg);
      }
      prevTurnMap.set(containerEl, turn);
    }

    const wheelClass = isWheel
      ? `arcana-wheel-rotator ${turn % 2 === 1 ? "is-wheel-odd" : "is-wheel-even"}${shouldSpin ? " is-wheel-turning" : ""}`
      : "";
    const wheelStyle = isWheel && shouldSpin ? ` style="--wheel-from:${wheelFromDeg}deg;"` : "";

    containerEl.innerHTML = `
      <button type="button"
        class="arcana-emblem ${themeClass} ${isActive ? "is-active" : "is-inactive"}"
        data-arcana-id="${arcanaId}"
        data-arcana-side="${side}"
        aria-label="${def.nameJa} (${def.nameEn})">
        <span class="arcana-emblem-inner">
          <span class="arcana-emblem-sigil ${wheelClass}"${wheelStyle}>${getSvg(arcanaId, 13)}</span>
          <span class="arcana-emblem-name">${def.nameJa}</span>
          ${activeTag ? `<span class="arcana-emblem-tag">${escapeHtml(activeTag)}</span>` : ""}
        </span>
      </button>`;

    const btn = containerEl.querySelector(".arcana-emblem");
    if (btn) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (typeof badgeState.onTap === "function") {
          badgeState.onTap(arcanaId, badgeState);
        } else {
          openDetailModal(arcanaId, {
            side,
            turn,
            active: isActive,
            activeTag
          });
        }
      });
    }

    return btn;
  }

  // ==================== 7. DETAIL MINI POPUP ====================
  function closeDetailModal() {
    const root = getMountRoot();
    if (!root) return;
    root.querySelectorAll(".arcana-popup-backdrop, .arcana-detail-popup").forEach((el) => {
      el.classList.remove("is-open");
      setTimeout(() => el.remove(), 200);
    });
  }

  function openDetailModal(arcanaId, options = {}) {
    const def = DEFS[arcanaId];
    const root = getMountRoot();
    if (!def || !root) return;

    const existing = root.querySelector(".arcana-detail-popup");
    if (existing && existing.dataset.arcanaId === arcanaId && existing.dataset.side === (options.side || "bottom")) {
      closeDetailModal();
      return;
    }
    root.querySelectorAll(".arcana-popup-backdrop, .arcana-detail-popup").forEach((el) => el.remove());

    const turn = Number(options.turn) || 1;
    const isActive = Boolean(options.active);
    const side = options.side === "top" ? "top" : "bottom";
    const themeClass = getThemeClass(arcanaId, turn);
    const stateText = isActive
      ? (options.activeTag ? `ACTIVE: ${options.activeTag}` : "ACTIVE")
      : "STANDBY";

    const backdrop = document.createElement("div");
    backdrop.className = "arcana-popup-backdrop";

    const popup = document.createElement("div");
    popup.className = `arcana-detail-popup ${themeClass} is-${side}${isActive ? " is-active" : ""}`;
    popup.dataset.arcanaId = arcanaId;
    popup.dataset.side = side;
    popup.innerHTML = `
      <div class="arcana-popup-header">
        <div class="arcana-popup-identity">
          <span class="arcana-popup-sigil">${getSvg(arcanaId, 13)}</span>
          <div>
            <div class="arcana-popup-title">${def.numeral}. ${def.nameJa}</div>
            <span class="arcana-popup-en">${def.nameEn}</span>
          </div>
        </div>
        <span class="arcana-popup-state">${escapeHtml(stateText)}</span>
      </div>
      <div class="arcana-popup-body">${escapeHtml(def.effectDesc)}</div>
      <div class="arcana-popup-rule">${escapeHtml(def.conditionDesc)}</div>`;

    backdrop.addEventListener("click", closeDetailModal);
    popup.addEventListener("click", closeDetailModal);

    root.appendChild(backdrop);
    root.appendChild(popup);

    void popup.offsetWidth;
    backdrop.classList.add("is-open");
    popup.classList.add("is-open");
  }

  // ==================== 8. RESOLUTION FLASH, LABEL & WORLD ARENA GLOW ====================
  function flashEffect(target, labelText, options = {}) {
    const side = target === "top" ? "top" : target === "bottom" ? "bottom" : (options.side || "bottom");
    const arcanaId = options.arcanaId || null;
    const turn = Number(options.turn) || 1;
    const isNegate = Boolean(options.isNegate) || (typeof labelText === "string" && labelText.includes("NO DRAIN"));

    let badgeEl = null;
    if (target instanceof HTMLElement) {
      badgeEl = target.classList.contains("arcana-emblem")
        ? target
        : target.querySelector(".arcana-emblem");
    } else if (typeof target === "string") {
      badgeEl = document.querySelector(`.arcana-emblem[data-arcana-side="${target}"]`);
    }

    if (badgeEl) {
      badgeEl.classList.remove("is-flashing");
      void badgeEl.offsetWidth;
      badgeEl.classList.add("is-flashing");
      setTimeout(() => badgeEl.classList.remove("is-flashing"), 660);
    }

    if (options.silent !== true) {
      playCrystalBell();
    }

    if (labelText) {
      const arena = document.getElementById("battle-arena") || getMountRoot();
      if (arena) {
        const themeClass = arcanaId
          ? getThemeClass(arcanaId, turn)
          : (badgeEl ? Array.from(badgeEl.classList).find((c) => c.startsWith("arcana-theme-")) || "" : "");

        const label = document.createElement("div");
        label.className = `arcana-mod-label arcana-mod-label--${side} ${themeClass}${isNegate ? " is-negate" : ""}`;
        label.textContent = labelText;

        if (typeof options.offsetY === "number") {
          label.style.marginTop = `${options.offsetY}px`;
        }

        arena.appendChild(label);
        setTimeout(() => label.remove(), 1400);
      }
    }
  }

  function setWorldArenaGlow(isActive) {
    const arena = document.getElementById("battle-arena");
    if (arena) {
      arena.classList.toggle("arcana-world-active", Boolean(isActive));
    }
  }

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // ==================== PUBLIC API ====================
  window.ArcanaSystem = {
    DEFS,
    IDS,
    getDef: (id) => DEFS[id] || null,
    getSvg,
    getThemeClass,
    isPurePair,
    isWorldTrigger,
    drawPair,
    getModifiers,
    calcDamageAndHeal,
    scoreCpuBonus,
    playRevealCutin,
    renderBadge,
    openDetailModal,
    closeDetailModal,
    flashEffect,
    setWorldArenaGlow,
    playCrystalBell
  };
})();
