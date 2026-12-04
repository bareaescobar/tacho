#!/usr/bin/env node
/**
 * Genera las poses SVG de Tacho (PLAN.md §1b) y los iconos de la PWA.
 *
 *   node scripts/generate-tacho.mjs
 *
 * Son ilustraciones sencillas, planas y redondeadas. Se pueden sustituir por
 * las de un ilustrador dejando los mismos nombres en `public/tacho/<pose>.svg`.
 * Los colores de la ilustración son parte del dibujo (no de la interfaz),
 * por eso viven aquí y no en los tokens del tema.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");

const C = {
  skin: "#f4c7a1",
  skinShade: "#e5a97f",
  hair: "#3a2a22",
  shirt: "#d9662f",
  shirtShade: "#b9522a",
  scarf: "#2c5da8",
  white: "#ffffff",
  eye: "#2b1e19",
  mouth: "#8e2b25",
  tongue: "#e86f6a",
  cheek: "#f29a8a",
  tear: "#6fa8e8",
  phone: "#2b2b33",
  confetti: ["#d9662f", "#2c5da8", "#f2b632", "#3aa76d", "#e86f6a"],
  bg: "#c2552a",
};

const stroke = (color, width) =>
  `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

// ---------- Piezas ----------

const body = `
  <path d="M46 202 C46 152 70 128 100 128 C130 128 154 152 154 202 Z" fill="${C.shirt}"/>
  <path d="M100 128 C86 128 74 132 66 140 C78 136 90 135 100 135 C110 135 122 136 134 140 C126 132 114 128 100 128 Z" fill="${C.shirtShade}"/>`;

const scarf = `
  <path d="M78 126 L122 126 L100 152 Z" fill="${C.scarf}"/>
  <circle cx="92" cy="132" r="2.2" fill="${C.white}"/>
  <circle cx="108" cy="132" r="2.2" fill="${C.white}"/>
  <circle cx="100" cy="142" r="2.2" fill="${C.white}"/>`;

const head = `
  <circle cx="55" cy="88" r="9" fill="${C.skinShade}"/>
  <circle cx="145" cy="88" r="9" fill="${C.skinShade}"/>
  <circle cx="100" cy="84" r="46" fill="${C.skin}"/>`;

const hair = `
  <g fill="${C.hair}">
    <circle cx="68" cy="56" r="15"/>
    <circle cx="84" cy="44" r="17"/>
    <circle cx="103" cy="40" r="18"/>
    <circle cx="122" cy="45" r="17"/>
    <circle cx="137" cy="58" r="14"/>
    <circle cx="58" cy="70" r="10"/>
    <circle cx="143" cy="71" r="9"/>
    <path d="M56 78 C54 50 76 36 100 36 C124 36 146 50 144 78 C136 64 120 58 100 58 C80 58 64 64 56 78 Z"/>
  </g>`;

const cheeks = `
  <circle cx="73" cy="101" r="7" fill="${C.cheek}" opacity="0.6"/>
  <circle cx="127" cy="101" r="7" fill="${C.cheek}" opacity="0.6"/>`;

const eyes = {
  open: `
    <ellipse cx="84" cy="86" rx="5" ry="6.5" fill="${C.eye}"/>
    <ellipse cx="116" cy="86" rx="5" ry="6.5" fill="${C.eye}"/>
    <circle cx="86" cy="83.5" r="1.7" fill="${C.white}"/>
    <circle cx="118" cy="83.5" r="1.7" fill="${C.white}"/>`,
  happy: `
    <path d="M77 89 Q84 79 91 89" ${stroke(C.eye, 4)}/>
    <path d="M109 89 Q116 79 123 89" ${stroke(C.eye, 4)}/>`,
  closed: `
    <path d="M77 86 Q84 93 91 86" ${stroke(C.eye, 3.5)}/>
    <path d="M109 86 Q116 93 123 86" ${stroke(C.eye, 3.5)}/>`,
  sad: `
    <ellipse cx="84" cy="88" rx="4.5" ry="5.5" fill="${C.eye}"/>
    <ellipse cx="116" cy="88" rx="4.5" ry="5.5" fill="${C.eye}"/>
    <circle cx="85.5" cy="86" r="1.5" fill="${C.white}"/>
    <circle cx="117.5" cy="86" r="1.5" fill="${C.white}"/>
    <path d="M75 77 L90 73" ${stroke(C.hair, 3.5)}/>
    <path d="M110 73 L125 77" ${stroke(C.hair, 3.5)}/>`,
  thinking: `
    <ellipse cx="84" cy="87" rx="5" ry="6" fill="${C.eye}"/>
    <ellipse cx="116" cy="85" rx="5" ry="6.5" fill="${C.eye}"/>
    <circle cx="86" cy="85" r="1.6" fill="${C.white}"/>
    <circle cx="118" cy="82.5" r="1.7" fill="${C.white}"/>
    <path d="M108 72 Q116 66 125 71" ${stroke(C.hair, 3.5)}/>`,
  wink: `
    <ellipse cx="84" cy="86" rx="5" ry="6.5" fill="${C.eye}"/>
    <circle cx="86" cy="83.5" r="1.7" fill="${C.white}"/>
    <path d="M109 88 Q116 82 123 88" ${stroke(C.eye, 4)}/>`,
};

const mouths = {
  bigSmile: `
    <path d="M83 102 Q100 124 117 102 Z" fill="${C.mouth}"/>
    <path d="M91 112 Q100 107 109 112 Q100 119 91 112 Z" fill="${C.tongue}"/>`,
  smile: `<path d="M88 105 Q100 116 112 105" ${stroke(C.mouth, 4)}/>`,
  o: `<ellipse cx="100" cy="109" rx="5" ry="6" fill="${C.mouth}"/>`,
  frown: `<path d="M88 113 Q100 103 112 113" ${stroke(C.mouth, 4)}/>`,
  hmm: `<path d="M91 109 Q101 105 110 107" ${stroke(C.mouth, 4)}/>`,
};

const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.skin}"/>`;
const arm = (d) => `<path d="${d}" ${stroke(C.shirt, 15)}/>`;

const arms = {
  down: `${hand(52, 184)}${hand(148, 184)}`,
  wave: `
    ${hand(52, 184)}
    ${arm("M144 150 Q170 136 168 104")}
    ${hand(168, 98)}
    <path d="M182 86 Q188 94 184 104" ${stroke(C.shirtShade, 3)}/>
    <path d="M154 82 Q156 74 164 72" ${stroke(C.shirtShade, 3)}/>`,
  up: `
    ${arm("M56 150 Q30 128 34 98")}
    ${hand(34, 92)}
    ${arm("M144 150 Q170 128 166 98")}
    ${hand(166, 92)}`,
  chin: `
    ${hand(52, 184)}
    ${arm("M144 156 Q150 136 124 130")}
    ${hand(118, 128)}`,
  phone: `
    ${hand(52, 184)}
    ${arm("M144 154 Q166 140 156 116")}
    <rect x="138" y="70" width="32" height="48" rx="6" fill="${C.phone}"/>
    <circle cx="154" cy="80" r="5" fill="${C.scarf}"/>
    <circle cx="154" cy="80" r="2" fill="${C.white}"/>
    ${hand(152, 114)}
    <path d="M178 62 L184 56 M180 70 L189 70 M176 54 L178 46" ${stroke(C.confetti[2], 3)}/>`,
  wheel: `${hand(52, 184)}`,
};

const props = {
  none: "",
  confetti: `
    <g>
      <rect x="22" y="40" width="8" height="5" rx="1.5" fill="${C.confetti[0]}" transform="rotate(-20 26 42)"/>
      <rect x="168" y="34" width="8" height="5" rx="1.5" fill="${C.confetti[1]}" transform="rotate(25 172 36)"/>
      <rect x="40" y="16" width="7" height="5" rx="1.5" fill="${C.confetti[2]}" transform="rotate(40 43 18)"/>
      <rect x="150" y="14" width="7" height="5" rx="1.5" fill="${C.confetti[3]}" transform="rotate(-35 153 16)"/>
      <rect x="12" y="74" width="7" height="5" rx="1.5" fill="${C.confetti[4]}" transform="rotate(15 15 76)"/>
      <rect x="182" y="70" width="7" height="5" rx="1.5" fill="${C.confetti[0]}" transform="rotate(-15 185 72)"/>
      <circle cx="96" cy="10" r="3" fill="${C.confetti[1]}"/>
      <circle cx="60" cy="24" r="2.5" fill="${C.confetti[3]}"/>
      <circle cx="136" cy="22" r="2.5" fill="${C.confetti[4]}"/>
      <circle cx="186" cy="110" r="2.5" fill="${C.confetti[2]}"/>
      <circle cx="14" cy="112" r="2.5" fill="${C.confetti[1]}"/>
    </g>`,
  thought: `
    <circle cx="150" cy="40" r="4" fill="${C.white}" stroke="${C.hair}" stroke-width="2"/>
    <circle cx="160" cy="28" r="6" fill="${C.white}" stroke="${C.hair}" stroke-width="2"/>
    <ellipse cx="174" cy="18" rx="16" ry="12" fill="${C.white}" stroke="${C.hair}" stroke-width="2"/>
    <text x="174" y="24" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="700" fill="${C.scarf}">?</text>`,
  tear: `<path d="M78 96 Q74 104 78 108 Q83 110 84 104 Q83 100 78 96 Z" fill="${C.tear}"/>`,
  zzz: `
    <g font-family="Inter, system-ui, sans-serif" font-weight="800" fill="${C.scarf}">
      <text x="148" y="52" font-size="16">z</text>
      <text x="160" y="40" font-size="20">z</text>
      <text x="173" y="28" font-size="24">Z</text>
    </g>`,
  wheel: (() => {
    const cx = 150;
    const cy = 160;
    const r = 34;
    const colors = [C.shirt, C.white, C.scarf, C.confetti[2], C.confetti[3], C.white];
    const slices = colors
      .map((color, i) => {
        const a0 = (i * 60 * Math.PI) / 180;
        const a1 = ((i + 1) * 60 * Math.PI) / 180;
        const x0 = (cx + r * Math.cos(a0)).toFixed(2);
        const y0 = (cy + r * Math.sin(a0)).toFixed(2);
        const x1 = (cx + r * Math.cos(a1)).toFixed(2);
        const y1 = (cy + r * Math.sin(a1)).toFixed(2);
        return `<path d="M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z" fill="${color}"/>`;
      })
      .join("");
    return `
      <g>
        <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="${C.hair}"/>
        ${slices}
        <circle cx="${cx}" cy="${cy}" r="5" fill="${C.hair}"/>
        <path d="M${cx} ${cy - r - 10} L${cx - 6} ${cy - r - 1} L${cx + 6} ${cy - r - 1} Z" fill="${C.mouth}"/>
        ${arm("M144 152 Q128 150 126 140")}
        ${hand(124, 136)}
        <path d="M104 160 Q100 176 108 186 M188 140 Q194 156 188 170" ${stroke(C.shirtShade, 3)}/>
      </g>`;
  })(),
};

const POSES = {
  saluda: { eyes: "open", mouth: "bigSmile", arms: "wave", prop: "none", label: "Tacho saludando" },
  contento: {
    eyes: "happy",
    mouth: "bigSmile",
    arms: "down",
    prop: "none",
    label: "Tacho contento",
  },
  celebra: {
    eyes: "happy",
    mouth: "bigSmile",
    arms: "up",
    prop: "confetti",
    label: "Tacho celebrando con confeti",
  },
  piensa: {
    eyes: "thinking",
    mouth: "hmm",
    arms: "chin",
    prop: "thought",
    label: "Tacho pensando",
  },
  triste: { eyes: "sad", mouth: "frown", arms: "down", prop: "tear", label: "Tacho triste" },
  duerme: {
    eyes: "closed",
    mouth: "o",
    arms: "down",
    prop: "zzz",
    tilt: -8,
    label: "Tacho durmiendo",
  },
  foto: {
    eyes: "wink",
    mouth: "smile",
    arms: "phone",
    prop: "none",
    label: "Tacho haciendo una foto con el móvil",
  },
  ruleta: {
    eyes: "open",
    mouth: "bigSmile",
    arms: "wheel",
    prop: "wheel",
    label: "Tacho girando la ruleta",
  },
};

function character(pose) {
  const p = POSES[pose];
  const face = `${head}${hair}${cheeks}${eyes[p.eyes]}${mouths[p.mouth]}`;
  const tilted = p.tilt ? `<g transform="rotate(${p.tilt} 100 100)">${face}</g>` : face;
  return `${body}${scarf}${tilted}${arms[p.arms]}${props[p.prop]}`;
}

function svgDoc(inner, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label}">
  <title>${label}</title>${inner}
</svg>
`;
}

/** Cara de Tacho sobre fondo de marca, para iconos. `padding` en unidades del viewBox. */
function iconSvg({ padding = 0, rounded = true } = {}) {
  const face = `${head}${hair}${cheeks}${eyes.happy}${mouths.bigSmile}`;
  const scale = (200 - padding * 2) / 120;
  // La cara ocupa aprox. x 40..160, y 22..132 → la centramos.
  const tx = padding - 40 * scale;
  const ty = padding - 24 * scale + 4;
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

  const anyIcon = iconSvg({ padding: 18 });
  const maskable = iconSvg({ padding: 42, rounded: false });
  await writeFile(path.join(root, "src", "app", "icon.svg"), anyIcon);
  await writeFile(path.join(iconsDir, "icon.svg"), anyIcon);

  const png = (svg, size, file) =>
    sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toFile(file);

  await png(anyIcon, 192, path.join(iconsDir, "icon-192.png"));
  await png(anyIcon, 512, path.join(iconsDir, "icon-512.png"));
  await png(maskable, 512, path.join(iconsDir, "maskable-512.png"));
  await png(maskable, 192, path.join(iconsDir, "maskable-192.png"));
  await png(
    iconSvg({ padding: 22, rounded: false }),
    180,
    path.join(root, "src", "app", "apple-icon.png"),
  );

  console.log(`Generadas ${Object.keys(POSES).length} poses y los iconos de la PWA.`);
}

await main();
