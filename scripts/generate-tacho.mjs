#!/usr/bin/env node
/**
 * Genera las poses SVG de Tacho (PLAN.md §1b) y los iconos de la PWA.
 *
 *   node scripts/generate-tacho.mjs
 *
 * Estilo: ilustración plana de cuerpo entero, sin contornos, proporciones
 * alargadas y formas sencillas. Tacho tiene el pelo oscuro y rizado, corto
 * por los lados, y una barba poblada. Lleva camiseta naranja (el color de la
 * app), vaqueros y zapatillas.
 *
 * Se pueden sustituir por las de un ilustrador dejando los mismos nombres en
 * `public/tacho/<pose>.svg`. Los colores son parte del dibujo (no de la
 * interfaz), por eso viven aquí y no en los tokens del tema.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");

const C = {
  skin: "#f0c09c",
  skinShade: "#dfa27d",
  nose: "#e58e6d",
  hair: "#33241d",
  hairLight: "#4a3429",
  shirt: "#e0702f",
  shirtShade: "#c45a22",
  jeans: "#2f5a86",
  jeansShade: "#264a70",
  shoe: "#2e2f3a",
  sole: "#f4efe6",
  eye: "#241812",
  white: "#ffffff",
  mouth: "#9c2f2a",
  tongue: "#e2675f",
  tear: "#6fa8e8",
  phone: "#2b2b33",
  azulejo: "#2c5da8",
  shadow: "#000000",
  confetti: ["#e0702f", "#2c5da8", "#f2b632", "#3aa76d", "#e2675f"],
  bg: "#c2552a",
};

const stroke = (color, width) =>
  `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

// ---------- Cuerpo ----------

const shadow = `<ellipse cx="100" cy="192" rx="36" ry="4.5" fill="${C.shadow}" opacity="0.12"/>`;

const legs = `
  <path d="M80 120 L120 120 L119.5 183 L102.5 183 L100 138 L97.5 183 L80.5 183 Z" fill="${C.jeans}"/>
  <path d="M100 126 L100 138 L102.5 183 L106 183 L102 134 Z" fill="${C.jeansShade}"/>`;

const shoes = `
  <path d="M80 181 L98 181 L98.5 188 L74 189 Q72 183 80 181 Z" fill="${C.shoe}"/>
  <path d="M73.6 187 L98.5 187 L98.5 190 L74 190 Z" fill="${C.sole}"/>
  <path d="M102 181 L120 181 Q128 183 126 189 L101.5 188 Z" fill="${C.shoe}"/>
  <path d="M101.5 187 L126.4 187 L126 190 L101.5 190 Z" fill="${C.sole}"/>`;

const torso = `
  <path d="M79 86 Q80 78 92 76 L108 76 Q120 78 121 86 L123 126 Q100 130 77 126 Z" fill="${C.shirt}"/>
  <path d="M93 76 L107 76 Q104 84 100 84 Q96 84 93 76 Z" fill="${C.shirtShade}"/>`;

const neck = `<rect x="94" y="64" width="12" height="16" rx="4" fill="${C.skinShade}"/>`;

// ---------- Cabeza ----------

const ears = `
  <ellipse cx="82" cy="47" rx="3.6" ry="5" fill="${C.skinShade}"/>
  <ellipse cx="118" cy="47" rx="3.6" ry="5" fill="${C.skinShade}"/>`;

const headShape = `<ellipse cx="100" cy="45" rx="18" ry="21.5" fill="${C.skin}"/>`;

/** Pelo rizado y corto por los lados. */
const hair = `
  <g fill="${C.hair}">
    <path d="M81.5 44 C80 30 88 20.5 100 20.5 C112 20.5 120 30 118.5 44 C116 37 113 33.5 108 32 C103 34 97 34 92 32 C87 33.5 84 37 81.5 44 Z"/>
    <circle cx="86" cy="29" r="6.5"/>
    <circle cx="93" cy="23.5" r="7"/>
    <circle cx="101.5" cy="21.5" r="7.5"/>
    <circle cx="110" cy="24" r="7"/>
    <circle cx="115.5" cy="30.5" r="5.5"/>
    <circle cx="82.5" cy="35.5" r="4.5"/>
    <circle cx="118" cy="37" r="3.8"/>
  </g>
  <g fill="${C.hairLight}">
    <circle cx="95" cy="22" r="2.2"/>
    <circle cx="104" cy="20" r="2"/>
    <circle cx="111.5" cy="24.5" r="1.8"/>
    <circle cx="87.5" cy="27.5" r="1.8"/>
  </g>`;

/** Barba poblada que une con las patillas. */
const beard = `
  <path d="M81.3 41 C79.5 54 84 71.5 100 79 C116 71.5 120.5 54 118.7 41 L115.5 43.5 C114.5 51.5 109.5 56 100 56.5 C90.5 56 85.5 51.5 84.5 43.5 Z" fill="${C.hair}"/>
  <path d="M90 56.5 Q100 51.5 110 56.5 Q105 59.5 100 58 Q95 59.5 90 56.5 Z" fill="${C.hair}"/>`;

const nose = `<path d="M100 44.5 Q96.8 50.5 97.8 51.6 Q100 52.8 102.2 51.6 Q103 50.4 100 44.5 Z" fill="${C.nose}"/>`;

const brows = {
  normal: `
    <path d="M88.5 37.5 Q92.5 35.2 96.5 37" ${stroke(C.hair, 2.6)}/>
    <path d="M103.5 37 Q107.5 35.2 111.5 37.5" ${stroke(C.hair, 2.6)}/>`,
  sad: `
    <path d="M88.5 38.5 L96 36" ${stroke(C.hair, 2.6)}/>
    <path d="M104 36 L111.5 38.5" ${stroke(C.hair, 2.6)}/>`,
  raised: `
    <path d="M88.5 37.5 Q92.5 35.2 96.5 37" ${stroke(C.hair, 2.6)}/>
    <path d="M103.5 34.5 Q107.5 32 111.5 34" ${stroke(C.hair, 2.6)}/>`,
  happy: `
    <path d="M88.5 36.5 Q92.5 34 96.5 36" ${stroke(C.hair, 2.6)}/>
    <path d="M103.5 36 Q107.5 34 111.5 36.5" ${stroke(C.hair, 2.6)}/>`,
};

const eyes = {
  open: `
    <ellipse cx="92.5" cy="43" rx="2.2" ry="2.8" fill="${C.eye}"/>
    <ellipse cx="107.5" cy="43" rx="2.2" ry="2.8" fill="${C.eye}"/>
    <circle cx="93.3" cy="42" r="0.8" fill="${C.white}"/>
    <circle cx="108.3" cy="42" r="0.8" fill="${C.white}"/>`,
  happy: `
    <path d="M89.5 44 Q92.5 39.5 95.5 44" ${stroke(C.eye, 2.2)}/>
    <path d="M104.5 44 Q107.5 39.5 110.5 44" ${stroke(C.eye, 2.2)}/>`,
  closed: `
    <path d="M89.5 43 Q92.5 46 95.5 43" ${stroke(C.eye, 2)}/>
    <path d="M104.5 43 Q107.5 46 110.5 43" ${stroke(C.eye, 2)}/>`,
  sad: `
    <ellipse cx="92.5" cy="44" rx="2" ry="2.5" fill="${C.eye}"/>
    <ellipse cx="107.5" cy="44" rx="2" ry="2.5" fill="${C.eye}"/>
    <circle cx="93.2" cy="43.2" r="0.7" fill="${C.white}"/>
    <circle cx="108.2" cy="43.2" r="0.7" fill="${C.white}"/>`,
  wink: `
    <ellipse cx="92.5" cy="43" rx="2.2" ry="2.8" fill="${C.eye}"/>
    <circle cx="93.3" cy="42" r="0.8" fill="${C.white}"/>
    <path d="M104.5 44 Q107.5 40.5 110.5 44" ${stroke(C.eye, 2.2)}/>`,
  side: `
    <ellipse cx="94" cy="42.5" rx="2.2" ry="2.8" fill="${C.eye}"/>
    <ellipse cx="109" cy="42.5" rx="2.2" ry="2.8" fill="${C.eye}"/>
    <circle cx="94.8" cy="41.5" r="0.8" fill="${C.white}"/>
    <circle cx="109.8" cy="41.5" r="0.8" fill="${C.white}"/>`,
};

/** Bocas: van encima de la barba, bajo el bigote. */
const mouths = {
  bigSmile: `
    <path d="M92 59 Q100 70 108 59 Z" fill="${C.mouth}"/>
    <path d="M93.4 59.4 L106.6 59.4 Q106 61.6 100 61.8 Q94 61.6 93.4 59.4 Z" fill="${C.white}"/>
    <path d="M95.5 65 Q100 62.5 104.5 65 Q100 68 95.5 65 Z" fill="${C.tongue}"/>`,
  smile: `<path d="M94 60 Q100 65.5 106 60 Q100 63 94 60 Z" fill="${C.mouth}"/>`,
  o: `<ellipse cx="100" cy="62" rx="2.8" ry="3.2" fill="${C.mouth}"/>`,
  frown: `<path d="M94.5 64 Q100 58.5 105.5 64 Q100 61.5 94.5 64 Z" fill="${C.mouth}"/>`,
  hmm: `<path d="M95 61.5 Q100.5 59.5 105.5 61" ${stroke(C.mouth, 2.2)}/>`,
};

const mustache = `<path d="M90.5 57.5 Q95 54 100 56.2 Q105 54 109.5 57.5 Q105 59.4 100 58.3 Q95 59.4 90.5 57.5 Z" fill="${C.hair}"/>`;

function head({ eyes: e, brows: b, mouth: m }) {
  return `${neck}${ears}${headShape}${hair}${beard}${mouths[m]}${mustache}${nose}${brows[b]}${eyes[e]}`;
}

// ---------- Brazos ----------

const SHOULDER_L = [81, 85];
const SHOULDER_R = [119, 85];

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** Brazo: piel del hombro a la mano pasando por el codo; manga corta encima. */
function arm(shoulder, elbow, hand, { fist = false } = {}) {
  const sleeveEnd = lerp(shoulder, elbow, 0.55);
  return `
    <path d="M${pt(shoulder)} L${pt(elbow)} L${pt(hand)}" ${stroke(C.skin, 7.5)}/>
    <path d="M${pt(shoulder)} L${pt(sleeveEnd)}" ${stroke(C.shirt, 12)}/>
    <circle cx="${hand[0]}" cy="${hand[1]}" r="${fist ? 5 : 4.6}" fill="${C.skin}"/>`;
}

const ARMS = {
  down: () => arm(SHOULDER_L, [77, 104], [76, 123]) + arm(SHOULDER_R, [123, 104], [124, 123]),
  hips: () => arm(SHOULDER_L, [64, 103], [81, 121]) + arm(SHOULDER_R, [136, 103], [119, 121]),
  wave: () =>
    arm(SHOULDER_L, [64, 103], [81, 121]) +
    arm(SHOULDER_R, [137, 72], [141, 49]) +
    `<path d="M150 40 Q155 46 152 53 M133 38 Q134 33 139 31" ${stroke(C.shirtShade, 2)}/>`,
  up: () =>
    arm(SHOULDER_L, [66, 66], [60, 45], { fist: true }) +
    arm(SHOULDER_R, [134, 66], [140, 45], { fist: true }),
  chin: () => arm(SHOULDER_L, [80, 106], [113, 104]) + arm(SHOULDER_R, [130, 100], [106, 76]),
  sad: () => arm(SHOULDER_L, [80, 104], [82, 124]) + arm(SHOULDER_R, [120, 104], [118, 124]),
  phone: () =>
    arm(SHOULDER_L, [64, 103], [81, 121]) +
    arm(SHOULDER_R, [138, 92], [140, 70]) +
    `<rect x="133" y="47" width="15" height="25" rx="3" fill="${C.phone}"/>
     <circle cx="140.5" cy="52.5" r="2.6" fill="${C.azulejo}"/>
     <circle cx="140.5" cy="52.5" r="1" fill="${C.white}"/>
     <circle cx="140" cy="69" r="4.8" fill="${C.skin}"/>
     <path d="M153 40 L158 35 M155 48 L162 48 M150 36 L151 29" ${stroke(C.confetti[2], 2.2)}/>`,
  wheel: () => arm(SHOULDER_L, [77, 104], [76, 123]) + arm(SHOULDER_R, [138, 98], [150, 106]),
};

// ---------- Accesorios ----------

const props = {
  none: "",
  confetti: `
    <g>
      <rect x="30" y="30" width="7" height="4.5" rx="1.2" fill="${C.confetti[0]}" transform="rotate(-20 33 32)"/>
      <rect x="160" y="26" width="7" height="4.5" rx="1.2" fill="${C.confetti[1]}" transform="rotate(25 163 28)"/>
      <rect x="46" y="12" width="6" height="4" rx="1.2" fill="${C.confetti[2]}" transform="rotate(40 49 14)"/>
      <rect x="146" y="10" width="6" height="4" rx="1.2" fill="${C.confetti[3]}" transform="rotate(-35 149 12)"/>
      <rect x="22" y="70" width="6" height="4" rx="1.2" fill="${C.confetti[4]}" transform="rotate(15 25 72)"/>
      <rect x="172" y="66" width="6" height="4" rx="1.2" fill="${C.confetti[0]}" transform="rotate(-15 175 68)"/>
      <circle cx="74" cy="12" r="2.5" fill="${C.confetti[1]}"/>
      <circle cx="128" cy="8" r="2.2" fill="${C.confetti[3]}"/>
      <circle cx="178" cy="100" r="2.2" fill="${C.confetti[2]}"/>
      <circle cx="22" cy="104" r="2.2" fill="${C.confetti[1]}"/>
      <circle cx="160" cy="130" r="2" fill="${C.confetti[4]}"/>
      <circle cx="40" cy="136" r="2" fill="${C.confetti[3]}"/>
    </g>`,
  thought: `
    <circle cx="128" cy="26" r="3" fill="${C.white}" stroke="${C.hair}" stroke-width="1.6"/>
    <circle cx="137" cy="17" r="4.5" fill="${C.white}" stroke="${C.hair}" stroke-width="1.6"/>
    <ellipse cx="156" cy="12" rx="14" ry="10" fill="${C.white}" stroke="${C.hair}" stroke-width="1.6"/>
    <text x="156" y="17.5" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="${C.azulejo}">?</text>`,
  tear: `<path d="M89 47 Q86 52.5 88.5 55 Q91.5 56 92 52 Q91.5 49.5 89 47 Z" fill="${C.tear}"/>`,
  zzz: `
    <g font-family="Inter, system-ui, sans-serif" font-weight="800" fill="${C.azulejo}">
      <text x="122" y="40" font-size="11">z</text>
      <text x="131" y="31" font-size="14">z</text>
      <text x="142" y="21" font-size="17">Z</text>
    </g>`,
  wheel: (() => {
    const cx = 163;
    const cy = 128;
    const r = 26;
    const colors = [C.shirt, C.white, C.azulejo, C.confetti[2], C.confetti[3], C.white];
    const slices = colors
      .map((color, i) => {
        const a0 = (i * 60 * Math.PI) / 180;
        const a1 = ((i + 1) * 60 * Math.PI) / 180;
        return `<path d="M${cx} ${cy} L${pt([cx + r * Math.cos(a0), cy + r * Math.sin(a0)])} A${r} ${r} 0 0 1 ${pt([cx + r * Math.cos(a1), cy + r * Math.sin(a1)])} Z" fill="${color}"/>`;
      })
      .join("");
    return `
      <g>
        <rect x="160.5" y="150" width="5" height="34" rx="2" fill="${C.hair}"/>
        <rect x="150" y="182" width="26" height="5" rx="2.5" fill="${C.hair}"/>
        <circle cx="${cx}" cy="${cy}" r="${r + 2.5}" fill="${C.hair}"/>
        ${slices}
        <circle cx="${cx}" cy="${cy}" r="4" fill="${C.hair}"/>
        <path d="M${cx} ${cy - r - 9} L${cx - 5} ${cy - r - 1} L${cx + 5} ${cy - r - 1} Z" fill="${C.mouth}"/>
        <path d="M188 110 Q194 124 189 138 M138 140 Q134 150 140 160" ${stroke(C.shirtShade, 2)}/>
      </g>`;
  })(),
};

// ---------- Poses ----------

const POSES = {
  saluda: {
    face: { eyes: "open", brows: "happy", mouth: "bigSmile" },
    arms: "wave",
    prop: "none",
    label: "Tacho saludando",
  },
  contento: {
    face: { eyes: "happy", brows: "happy", mouth: "bigSmile" },
    arms: "hips",
    prop: "none",
    label: "Tacho contento",
  },
  celebra: {
    face: { eyes: "happy", brows: "happy", mouth: "bigSmile" },
    arms: "up",
    prop: "confetti",
    lift: -4,
    label: "Tacho celebrando con confeti",
  },
  piensa: {
    face: { eyes: "side", brows: "raised", mouth: "hmm" },
    arms: "chin",
    prop: "thought",
    label: "Tacho pensando",
  },
  triste: {
    face: { eyes: "sad", brows: "sad", mouth: "frown" },
    arms: "sad",
    prop: "tear",
    label: "Tacho triste",
  },
  duerme: {
    face: { eyes: "closed", brows: "normal", mouth: "o" },
    arms: "down",
    prop: "zzz",
    tilt: -9,
    label: "Tacho durmiendo",
  },
  foto: {
    face: { eyes: "wink", brows: "happy", mouth: "smile" },
    arms: "phone",
    prop: "none",
    label: "Tacho haciendo una foto con el móvil",
  },
  ruleta: {
    face: { eyes: "open", brows: "happy", mouth: "bigSmile" },
    arms: "wheel",
    prop: "wheel",
    label: "Tacho girando la ruleta",
  },
};

function character(pose) {
  const p = POSES[pose];
  const faceSvg = head(p.face);
  const headGroup = p.tilt ? `<g transform="rotate(${p.tilt} 100 70)">${faceSvg}</g>` : faceSvg;
  const body = `${legs}${shoes}${torso}${headGroup}${ARMS[p.arms]()}`;
  const lifted = p.lift ? `<g transform="translate(0 ${p.lift})">${body}</g>` : body;
  // La ruleta va detrás de la mano que la gira.
  const prop = props[p.prop];
  return p.prop === "wheel" ? `${shadow}${prop}${lifted}` : `${shadow}${lifted}${prop}`;
}

function svgDoc(inner, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label}">
  <title>${label}</title>${inner}
</svg>
`;
}

/** Solo la cara (con hombros), sin fondo: para tamaños pequeños como avatares o la barra lateral. */
function faceSvg() {
  const shoulders = `<path d="M74 92 Q76 78 92 76 L108 76 Q124 78 126 92 Z" fill="${C.shirt}"/>`;
  const label = "Cara de Tacho";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="62 13 76 76" role="img" aria-label="${label}">
  <title>${label}</title>${shoulders}${head({ eyes: "happy", brows: "happy", mouth: "bigSmile" })}
</svg>
`;
}

/** Cabeza de Tacho sobre fondo de marca, para iconos. `padding` en unidades del viewBox. */
function iconSvg({ padding = 0, rounded = true } = {}) {
  const face = `<path d="M78 92 Q80 78 92 76 L108 76 Q120 78 122 92 Z" fill="${C.shirt}"/>${head({ eyes: "happy", brows: "happy", mouth: "bigSmile" })}`;
  // La cabeza ocupa aprox. x 76..124, y 13..86 → la centramos en el icono.
  const box = { x: 70, y: 13, w: 60, h: 79 };
  const scale = (200 - padding * 2) / box.h;
  const tx = 100 - (box.x + box.w / 2) * scale;
  const ty = padding - box.y * scale;
  const bg = rounded
    ? `<rect width="200" height="200" rx="44" fill="${C.bg}"/>`
    : `<rect width="200" height="200" fill="${C.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${bg}<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${face}</g></svg>
`;
}

async function main() {
  const tachoDir = path.join(root, "public", "tacho");
  const iconsDir = path.join(root, "public", "icons");
  await mkdir(tachoDir, { recursive: true });
  await mkdir(iconsDir, { recursive: true });

  for (const pose of Object.keys(POSES)) {
    await writeFile(path.join(tachoDir, `${pose}.svg`), svgDoc(character(pose), POSES[pose].label));
  }

  await writeFile(path.join(tachoDir, "cara.svg"), faceSvg());

  const anyIcon = iconSvg({ padding: 22 });
  const maskable = iconSvg({ padding: 44, rounded: false });
  await writeFile(path.join(root, "src", "app", "icon.svg"), anyIcon);
  await writeFile(path.join(iconsDir, "icon.svg"), anyIcon);

  const png = (svg, size, file) =>
    sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toFile(file);

  await png(anyIcon, 192, path.join(iconsDir, "icon-192.png"));
  await png(anyIcon, 512, path.join(iconsDir, "icon-512.png"));
  await png(maskable, 512, path.join(iconsDir, "maskable-512.png"));
  await png(maskable, 192, path.join(iconsDir, "maskable-192.png"));
  await png(
    iconSvg({ padding: 26, rounded: false }),
    180,
    path.join(root, "src", "app", "apple-icon.png"),
  );

  console.log(`Generadas ${Object.keys(POSES).length} poses y los iconos de la PWA.`);
}

await main();
