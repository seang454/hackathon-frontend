import { memo, useId } from 'react';
import s from './Landscape.module.css';

// Sugar palms, a stilt house and flooded rice fields, drawn on a 1600 x 300 strip. The horizon is at y = 190.
const HORIZON = 190;

/** Crown of a sugar palm: stiff fan leaves around a dense centre, with a few older ones hanging below. */
function crown(cx: number, cy: number, r: number, seed: number): string {
  const core = r * 0.5;
  let d = `M${(cx - core).toFixed(1)} ${cy.toFixed(1)}a${core.toFixed(1)} ${(core * 0.9).toFixed(1)} 0 1 1 ${(core * 2).toFixed(1)} 0a${core.toFixed(1)} ${(core * 0.9).toFixed(1)} 0 1 1 ${(-core * 2).toFixed(1)} 0Z`;
  const fans = 11;
  for (let i = 0; i < fans; i++) {
    const a = (i / fans) * Math.PI * 2 + seed;
    const len = r * (0.9 + 0.18 * Math.sin(i * 2.7 + seed * 5)) * (Math.sin(a) > 0.35 ? 0.84 : 1);
    // Each leaf is a small fan with five blunt fingers.
    d += `M${(cx + Math.cos(a) * r * 0.3).toFixed(1)} ${(cy + Math.sin(a) * r * 0.28).toFixed(1)}`;
    for (let k = -2; k <= 2; k++) {
      const b = a + k * 0.155;
      const reach = len * (1 - Math.abs(k) * 0.07);
      d += `L${(cx + Math.cos(b - 0.05) * reach).toFixed(1)} ${(cy + Math.sin(b - 0.05) * reach * 0.92).toFixed(1)}`;
      d += `L${(cx + Math.cos(b + 0.05) * reach).toFixed(1)} ${(cy + Math.sin(b + 0.05) * reach * 0.92).toFixed(1)}`;
      if (k < 2) d += `L${(cx + Math.cos(b + 0.0775) * reach * 0.74).toFixed(1)} ${(cy + Math.sin(b + 0.0775) * reach * 0.68).toFixed(1)}`;
    }
    d += 'Z';
  }
  return d;
}

function palm(x: number, h: number, lean = 0, seed = 1): string {
  const top = HORIZON - h;
  const w = Math.max(1.6, h * 0.035);
  const tx = x + lean;
  const trunk = `M${x - w} ${HORIZON + 4}Q${x - w * 0.6 + lean * 0.2} ${HORIZON - h * 0.5} ${tx - w * 0.6} ${top}L${tx + w * 0.6} ${top}Q${x + w * 0.9 + lean * 0.2} ${HORIZON - h * 0.5} ${x + w * 1.2} ${HORIZON + 4}Z`;
  return trunk + crown(tx, top - h * 0.05, h * 0.21 + 5, seed);
}

const NEAR = [
  palm(1508, 138, 6, 0.3), palm(1566, 98, -4, 1.1), palm(1452, 84, -3, 2.2),
  palm(1120, 104, 5, 0.8), palm(1076, 72, -4, 1.9), palm(842, 62, 3, 2.7), palm(330, 40, 2, 0.5), palm(296, 30, -2, 1.5),
].join('');
const FAR = [
  palm(1262, 36, 1, 0.4), palm(1284, 28, 0, 1.4), palm(1392, 34, -1, 2.4), palm(960, 30, 1, 1.2), palm(700, 32, 0, 0.9),
  palm(676, 24, 0, 2.1), palm(520, 28, 1, 0.2), palm(190, 26, 0, 1.7), palm(70, 34, 1, 0.6),
].join('');
const HOUSE = 'M1318 166L1341 150 1364 166V168H1360V180H1358V192H1355V180H1343V192H1340V180H1327V192H1324V180H1322V168H1318Z';

export const Landscape = memo(function Landscape({ rainy }: { rainy: boolean }) {
  const id = useId();
  return (
    <svg className={s.land} viewBox="0 0 1600 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--w1)" />
          <stop offset="1" stopColor="var(--w2)" />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".62" />
          <stop offset=".85" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y={HORIZON} width="1600" height="110">
          <rect x="0" y={HORIZON} width="1600" height="110" fill={`url(#${id}f)`} />
        </mask>
        <g id={`${id}near`}>
          <path d={NEAR} />
          <path d={HOUSE} />
        </g>
        <g id={`${id}far`}>
          <path d="M0 184Q90 172 190 180T420 178 640 176 860 181 1080 176 1300 180 1480 175 1600 178V192H0Z" />
          <path d={FAR} />
        </g>
      </defs>

      <path d="M0 168Q170 130 350 160T720 150 1000 164 1290 142 1600 158V192H0Z" fill="var(--hill)" />
      <use href={`#${id}far`} fill="var(--far)" />
      <rect x="0" y={HORIZON} width="1600" height="110" fill={`url(#${id}w)`} />

      {/* Reflections: the same shapes, flipped at the horizon and fading with depth. */}
      <g mask={`url(#${id}m)`}>
        <g transform={`translate(0 ${HORIZON * 1.72}) scale(1 -.72)`}>
          <use href={`#${id}far`} fill="var(--far)" />
          <use href={`#${id}near`} fill="var(--near)" />
        </g>
      </g>

      <path d="M0 187Q230 184 470 188T960 186 1280 188 1600 185V194H0Z" fill="var(--near)" />
      <use href={`#${id}near`} fill="var(--near)" />
      <rect className={s.window} x="1336" y="169.500" width="5" height="6" rx=".8" />

      {/* Field edges between the paddies */}
      <g fill="none" stroke="var(--near)" strokeLinecap="round">
        <path d="M700 214Q1040 207 1600 212" strokeWidth="2" opacity=".38" />
        <path d="M0 222Q380 214 780 221" strokeWidth="2.2" opacity=".32" />
        <path d="M930 243Q1270 233 1600 240" strokeWidth="3" opacity=".26" />
      </g>

      <g className={s.shimmer} fill="none" stroke="var(--glint)" strokeWidth="1.500" strokeLinecap="round">
        <path d="M1362 201h46M1342 220h70M1370 232h34M1330 252h92M1362 268h54" opacity=".8" />
        <path d="M1500 226h44M1232 209h38M1260 254h52M1120 226h58M960 208h44M1010 258h66M820 234h48M610 212h52M560 250h70M380 232h56M210 210h40M150 254h64" opacity=".42" />
      </g>
      {rainy && (
        <g className={s.ripples} fill="none" stroke="var(--glint)" strokeWidth="1.200">
          {[[1290, 222], [1440, 248], [1545, 216], [1370, 272], [1130, 240], [900, 222], [620, 250], [330, 226]].map(([x, y], i) => (
            <ellipse key={x} cx={x} cy={y} rx="15" ry="3.600" style={{ animationDelay: `${(i * 0.53) % 2.4}s` }} />
          ))}
        </g>
      )}
    </svg>
  );
});
