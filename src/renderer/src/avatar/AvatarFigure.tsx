import { forwardRef } from 'react'
import type { EventKind } from './calendar'

/**
 * Layered SVG avatar (viewBox 240x330, drawn at a fixed AVATAR_FIGURE size under a band for speech bubbles). Animated parts are separate groups:
 *   .head       - illustrated head or the photo cut-out (face.png)
 *   .tea-arm    - right forearm + hand, rotates around the elbow
 *   .tea-pot    - the berrad (Moroccan teapot), rotates around the hand to pour
 *   .glass-arm  - left forearm holding the tea glass
 * The tea stream is drawn by AvatarApp between the .spout-tip and .glass-top markers.
 */

export const SKIN = '#e0ad93'
const SKIN_SHADE = '#c8937a'
const HAIR = '#1b1a1e'
const BEARD = '#3d302d'

type Expr = 'normal' | 'sleep' | 'happy' | 'dizzy' | 'sulk'

function IllustratedHead({ lookX, lookY, expr }: { lookX: number; lookY: number; expr: Expr }) {
  const sleeping = expr === 'sleep'
  const px = lookX * 2.2
  const py = lookY * 1.4
  return (
    <g>
      {/* ears */}
      <ellipse cx="83" cy="96" rx="7" ry="11" fill={SKIN_SHADE} />
      <ellipse cx="157" cy="96" rx="7" ry="11" fill={SKIN_SHADE} />
      {/* face */}
      <path d="M84,84 C84,50 156,50 156,84 L156,104 C156,128 139,143 120,143 C101,143 84,128 84,104 Z" fill={SKIN} />
      {/* faded sides */}
      <path d="M84,96 C83,80 85,70 90,64 L92,84 Z" fill={HAIR} opacity="0.35" />
      <path d="M156,96 C157,80 155,70 150,64 L148,84 Z" fill={HAIR} opacity="0.35" />
      {/* curly top */}
      <path
        d="M85,80 C82,58 96,40 120,39 C144,40 158,58 155,80 C150,70 144,66 134,65 C122,64 108,64 100,66 C92,68 88,72 85,80 Z"
        fill={HAIR}
      />
      <g fill={HAIR}>
        {[
          [92, 52], [100, 45], [110, 41], [121, 39], [132, 41], [142, 45], [149, 52], [88, 61], [153, 61]
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="6.5" />
        ))}
      </g>
      <g fill="#2b2a30">
        {[[98, 52], [114, 46], [128, 47], [142, 53], [106, 58], [134, 58]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.2" />
        ))}
      </g>
      {/* brows */}
      {expr === 'sulk' ? (
        <g stroke="#3a2c2a" strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M97,79 C103,80 110,82 115,85" />
          <path d="M125,85 C130,82 137,80 143,79" />
        </g>
      ) : (
        <g stroke="#3a2c2a" strokeWidth="3.4" strokeLinecap="round" fill="none" transform={expr === 'happy' ? 'translate(0 -2)' : undefined}>
          <path d="M97,82 C102,78 110,78 115,81" />
          <path d="M125,81 C130,78 138,78 143,82" />
        </g>
      )}
      {/* eyes */}
      {sleeping ? (
        <g stroke="#4a332b" strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M101,93 C104,95.5 108,95.5 111,93" />
          <path d="M129,93 C132,95.5 136,95.5 139,93" />
        </g>
      ) : expr === 'happy' ? (
        <g stroke="#4a332b" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M101,94 C104,89 108,89 111,94" />
          <path d="M129,94 C132,89 136,89 139,94" />
        </g>
      ) : expr === 'dizzy' ? (
        <g className="dizzy-eyes" stroke="#4a332b" strokeWidth="1.4" strokeLinecap="round" fill="none">
          <path className="spiral" d="M106,92 m0,0 a1,1 0 1,1 1.5,0.5 a2.4,2.4 0 1,1 -3.6,-1.6 a3.6,3.6 0 1,1 5.6,2.8" />
          <path className="spiral" d="M134,92 m0,0 a1,1 0 1,1 1.5,0.5 a2.4,2.4 0 1,1 -3.6,-1.6 a3.6,3.6 0 1,1 5.6,2.8" />
        </g>
      ) : (
        <g className="blink">
          <ellipse cx="106" cy="92" rx="5" ry="3.4" fill="#fff" />
          <ellipse cx="134" cy="92" rx="5" ry="3.4" fill="#fff" />
          <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)})`}>
            <circle cx="106.5" cy="92" r="2.7" fill="#4a332b" />
            <circle cx="134.5" cy="92" r="2.7" fill="#4a332b" />
            <circle cx="107.4" cy="91.1" r="0.9" fill="#fff" />
            <circle cx="135.4" cy="91.1" r="0.9" fill="#fff" />
          </g>
        </g>
      )}
      <path d="M100,96 C104,98 109,98 112,96" stroke={SKIN_SHADE} strokeWidth="1" fill="none" />
      <path d="M128,96 C131,98 136,98 140,96" stroke={SKIN_SHADE} strokeWidth="1" fill="none" />
      {/* nose */}
      <path d="M119,92 C118,100 116,104 114,107 C117,110 123,110 126,107" stroke={SKIN_SHADE} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* short beard + moustache */}
      <path
        d="M86,106 C88,126 102,142 120,143 C138,142 152,126 154,106 C150,118 144,126 138,128 C132,122 108,122 102,128 C96,126 90,118 86,106 Z"
        fill={BEARD}
        opacity="0.5"
      />
      <path d="M108,114 C113,111 127,111 132,114 C127,113 113,113 108,114 Z" fill={BEARD} stroke={BEARD} strokeWidth="2.4" strokeLinejoin="round" opacity="0.8" />
      {/* calm smile */}
      {sleeping ? <ellipse cx="120" cy="120" rx="3" ry="2.4" fill="#a5525e" /> : expr === 'happy' ? (
        <path d="M108,117 C112,128 128,128 132,117 Z" fill="#7d2f3b" stroke="#a5525e" strokeWidth="1.4" strokeLinejoin="round" />
      ) : expr === 'sulk' ? (
        <path d="M111,122 C115,118 125,118 129,122" stroke="#a5525e" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : expr === 'dizzy' ? (
        <path d="M110,120 q2.5,-3 5,0 t5,0 t5,0 t5,0" stroke="#a5525e" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      ) : <path d="M110,119 C115,123 125,123 130,119 C126,121 114,121 110,119 Z" fill="#b66873" stroke="#a5525e" strokeWidth="1.6" strokeLinejoin="round" />}
      <ellipse cx="96" cy="108" rx="6" ry="3.5" fill="#e48f86" opacity="0.18" />
      <ellipse cx="144" cy="108" rx="6" ry="3.5" fill="#e48f86" opacity="0.18" />
    </g>
  )
}

function PhotoHead() {
  // face.png is 360x530: a soft oval cut-out made by scripts/make_avatar_assets.py
  return <image href="avatar/face.png" x="75" y="33" width="90" height="132.5" preserveAspectRatio="xMidYMid meet" />
}

function Berrad({ gold, brewing }: { gold: boolean; brewing: boolean }) {
  // drawn with the handle at the hand (160,238), spout pointing left
  const body = gold ? 'url(#goldB)' : 'url(#silver)'
  const bodyV = gold ? 'url(#goldBV)' : 'url(#silverV)'
  const line = gold ? '#9a7420' : '#6f7a84'
  return (
    <g>
      <defs>
        <linearGradient id="goldB" x1="0" x2="1">
          <stop offset="0" stopColor="#a8801f" />
          <stop offset="0.35" stopColor="#fff1b8" />
          <stop offset="0.6" stopColor="#e2b93b" />
          <stop offset="1" stopColor="#9a7420" />
        </linearGradient>
        <linearGradient id="goldBV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#b48a25" />
        </linearGradient>
        <linearGradient id="silver" x1="0" x2="1">
          <stop offset="0" stopColor="#8c96a0" />
          <stop offset="0.35" stopColor="#f4f6f8" />
          <stop offset="0.6" stopColor="#c9d0d6" />
          <stop offset="1" stopColor="#7d8892" />
        </linearGradient>
        <linearGradient id="silverV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef1f4" />
          <stop offset="1" stopColor="#8f99a3" />
        </linearGradient>
      </defs>
      {/* handle */}
      <path d="M148,222 C166,220 168,248 150,248" stroke="#7f8a94" strokeWidth="3.6" fill="none" strokeLinecap="round" />
      {/* spout */}
      <path d="M125,240 C116,238 110,232 106,222 L102,216 L105,215 L110,221 C114,228 120,231 127,232 Z" fill={bodyV} stroke={line} strokeWidth="0.8" />
      {/* body */}
      <path d="M124,232 C120,246 126,252 136,252 C146,252 152,246 148,232 C146,224 126,224 124,232 Z" fill={body} stroke={line} strokeWidth="0.8" />
      <path d="M126,240 C132,243 140,243 146,240" stroke="#a8742f" strokeWidth="1" fill="none" opacity="0.7" />
      <path d="M131,234 l2,3 l2,-3 l2,3 l2,-3 l2,3 l2,-3" stroke="#8a95a0" strokeWidth="0.8" fill="none" />
      {/* foot */}
      <path d="M128,251 L144,251 L146,256 L126,256 Z" fill="#9aa4ad" />
      {/* neck + domed lid + finial */}
      <rect x="130" y="221" width="12" height="5" rx="1.5" fill="#b5bec6" />
      <path d="M128,222 C128,210 144,210 144,222 Z" fill={body} stroke={line} strokeWidth="0.6" />
      <path d="M133,213 C134,207 138,207 139,213 Z" fill="#c9d0d6" />
      <circle cx="136" cy="205" r="2.6" fill="#e9c46a" />
      <circle className="spout-tip" cx="103.5" cy="215.5" r="0.5" fill="none" />
      {brewing && (
        <g className="brew-steam" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M131,203 C127,196 135,192 131,184" />
          <path d="M137,201 C133,194 141,190 137,181" />
          <path d="M143,203 C139,196 147,192 143,185" />
        </g>
      )}
    </g>
  )
}

function TeaGlass({ filled, empty }: { filled: boolean; empty: boolean }) {
  return (
    <g>
      <defs>
        <clipPath id="glassClip">
          <path d="M84,221 L100,221 L98,241 L86,241 Z" />
        </clipPath>
      </defs>
      <path d="M84,221 L100,221 L98,241 L86,241 Z" fill="#ffffff" opacity="0.35" stroke="#9fb4c0" strokeWidth="0.8" />
      <g clipPath="url(#glassClip)">
        <rect
          x="80"
          y="221"
          width="24"
          height="20"
          fill="#c98a2e"
          opacity="0.85"
          style={{
            transformOrigin: '92px 241px',
            transformBox: 'view-box',
            transform: `scaleY(${filled ? 0.82 : empty ? 0.08 : 0.45})`,
            transition: 'transform 1.4s ease'
          }}
        />
        <path d="M87,232 C90,228 95,229 96,232 C93,233 90,233 87,232 Z" fill="#3e9b57" opacity="0.9" />
      </g>
      {/* gold rim pattern */}
      <path d="M84.5,224 L99.6,224" stroke="#e1b44c" strokeWidth="1.4" />
      <path d="M85,226 l2,1.5 l2,-1.5 l2,1.5 l2,-1.5 l2,1.5 l2,-1.5 l2,1.5" stroke="#e1b44c" strokeWidth="0.7" fill="none" />
      <g className="steam" style={empty ? { display: 'none' } : undefined} stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <path d="M89,217 C86,212 92,209 89,204" />
        <path d="M94,217 C91,212 97,209 94,204" />
        <path d="M99,217 C96,212 102,209 99,204" />
      </g>
      <circle className="glass-top" cx="92" cy="221" r="0.5" fill="none" />
    </g>
  )
}

/** Moroccan brass lantern (fanous); glows at night. */
function Lantern({ lit }: { lit: boolean }) {
  return (
    <g>
      <defs>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      {lit && <circle className="lantern-glow" cx="27" cy="288" r="34" fill="url(#glow)" />}
      <path d="M27,250 L27,258" stroke="#8a6a2e" strokeWidth="1.5" />
      <circle cx="27" cy="249" r="2.2" fill="none" stroke="#b8902f" strokeWidth="1.2" />
      <path d="M19,262 L35,262 L31,258 L23,258 Z" fill="#c9a03c" />
      <path d="M17,264 C17,262 37,262 37,264 L39,300 C39,304 15,304 15,300 Z" fill={lit ? '#ffcf6b' : '#5b4630'} opacity={lit ? 0.95 : 0.85} />
      <g stroke="#b8902f" strokeWidth="1.3" fill="none">
        <path d="M17,264 L15,300 M37,264 L39,300 M27,262 L27,303" />
        <path d="M16,276 L38,276 M15.5,289 L38.5,289" />
        <path d="M21,268 l3,4 l3,-4 l3,4 l3,-4" />
        <path d="M20,293 l3.5,-3 l3.5,3 l3.5,-3 l3.5,3" />
      </g>
      <path d="M13,301 L41,301 L38,308 L16,308 Z" fill="#c9a03c" />
      {lit && <ellipse className="flame" cx="27" cy="284" rx="2.6" ry="4.2" fill="#fff4d0" />}
    </g>
  )
}

/** Terracotta pot with fresh mint (n3na3). */
function MintPot() {
  const leaves = [
    [212, 276, -30], [222, 272, 25], [206, 266, -50], [228, 262, 40], [214, 258, -15], [222, 252, 10], [210, 248, -40], [226, 244, 30]
  ]
  return (
    <g className="mint" data-mint>
      <rect x="196" y="236" width="44" height="80" fill="transparent" />
      <path d="M216,290 C215,275 214,262 216,246 M218,290 C220,276 222,262 224,248" stroke="#3f7d3a" strokeWidth="1.4" fill="none" />
      {leaves.map(([x, y, a], i) => (
        <path key={i} d={`M${x},${y} c-5,-2 -6,-8 0,-10 c6,2 5,8 0,10 z`} fill={i % 2 ? '#3fae5b' : '#2f9149'} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <path d="M201,288 L235,288 L231,314 L205,314 Z" fill="#c0612b" />
      <rect x="199" y="285" width="38" height="6" rx="2" fill="#d4743a" />
      <path d="M206,300 l4,-4 l4,4 l4,-4 l4,4 l4,-4 l4,4" stroke="#f3d9a4" strokeWidth="1" fill="none" />
    </g>
  )
}

/** Red tarbouche (fez) with a black tassel. */
function Fez() {
  return (
    <g className="fez">
      <path d="M103,45 L107,22 C113,19 127,19 133,22 L137,45 C127,49 113,49 103,45 Z" fill="#b3202a" />
      <path d="M107,22 C113,19 127,19 133,22 L132.4,25.5 C126,23 114,23 107.6,25.5 Z" fill="#8f1720" />
      <ellipse cx="120" cy="21.5" rx="13" ry="2.8" fill="#9c1b24" />
      <path d="M103,45 C113,49 127,49 137,45" stroke="#7a121a" strokeWidth="2.2" fill="none" />
      <path className="tassel" d="M120,20 C127,21 133,25 135,34" stroke="#111" strokeWidth="1.3" fill="none" />
      <path className="tassel" d="M134,33 l-2.2,9 l4.6,0 z" fill="#111" />
    </g>
  )
}

/** Bunting across the top, in the colours of the day. */
function Garland({ colors }: { colors: string[] }) {
  const pts: string[] = []
  const flags = 13
  for (let i = 0; i < flags; i++) {
    const t = (i + 0.5) / flags
    const x = 240 * t
    const y = 3 + 4 * 15 * t * (1 - t) // sags to 18 in the middle
    pts.push(`M${(x - 7).toFixed(1)},${(y - 1).toFixed(1)} L${(x + 7).toFixed(1)},${(y + 1).toFixed(1)} L${x.toFixed(1)},${(y + 13).toFixed(1)} Z`)
  }
  return (
    <g className="garland">
      <path d="M0,3 Q120,33 240,3" stroke="#8a6a2e" strokeWidth="0.8" fill="none" />
      {pts.map((d, i) => (
        <path key={i} d={d} fill={colors[i % colors.length]} stroke="#00000022" strokeWidth="0.5" />
      ))}
    </g>
  )
}

/** Hanging crescent and star (Ramadan, Hijri new year). */
function Crescent() {
  return (
    <g className="crescent">
      <path d="M212,0 L212,26" stroke="#b8902f" strokeWidth="0.8" />
      <path d="M220,30 A12,12 0 1,1 208,42 A9,9 0 1,0 220,30 Z" fill="#f2c94c" />
      <path d="M221,44 l1.6,3.4 3.7,0.4 -2.8,2.5 0.8,3.6 -3.3,-1.9 -3.3,1.9 0.8,-3.6 -2.8,-2.5 3.7,-0.4 z" fill="#f2c94c" />
    </g>
  )
}

/** Dates and a bowl of harira in front of the pouf (Ramadan). */
function FtourPlate() {
  return (
    <g>
      <ellipse cx="54" cy="318" rx="17" ry="5" fill="#d9dee3" stroke="#aab4bd" strokeWidth="0.8" />
      {[[46, 314, -20], [53, 312, 10], [60, 314, 30], [50, 317, 0], [58, 317, -10]].map(([x, y, a], i) => (
        <ellipse key={i} cx={x} cy={y} rx="4" ry="2.4" fill={i % 2 ? '#6b2f1a' : '#7d3a1f'} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <path d="M176,312 C176,322 196,322 196,312 Z" fill="#e9c46a" stroke="#b8902f" strokeWidth="0.8" />
      <ellipse cx="186" cy="312" rx="10" ry="2.6" fill="#c2541d" />
      <g className="soup-steam" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round">
        <path d="M183,309 C181,305 185,303 183,299" />
        <path d="M189,309 C187,305 191,303 189,299" />
      </g>
    </g>
  )
}

/** Taarija, the little clay drum of Achoura. */
function Taarija() {
  return (
    <g>
      <path d="M44,296 L64,296 L58,306 L64,316 L44,316 L50,306 Z" fill="#c0612b" />
      <ellipse cx="54" cy="296" rx="10" ry="2.6" fill="#f3e3c4" stroke="#8e4a21" strokeWidth="0.8" />
      <path d="M47,301 l14,0 M47,311 l14,0" stroke="#f3d9a4" strokeWidth="1" />
    </g>
  )
}

/** A woolly sheep (Aïd al-Adha), in place of the lantern. */
function Sheep() {
  return (
    <g className="sheep" data-sheep>
      <rect x="0" y="262" width="52" height="54" fill="transparent" />
      <g fill="#f6f3ee" stroke="#d6d0c6" strokeWidth="0.8">
        {[[14, 290], [22, 284], [30, 286], [36, 292], [26, 296], [16, 297], [34, 298]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="8" />
        ))}
      </g>
      <rect x="15" y="300" width="3.5" height="12" rx="1.5" fill="#3b3333" />
      <rect x="31" y="300" width="3.5" height="12" rx="1.5" fill="#3b3333" />
      <ellipse cx="42" cy="283" rx="7" ry="8.5" fill="#3b3333" />
      <ellipse cx="36" cy="278" rx="4" ry="2" fill="#3b3333" transform="rotate(-25 36 278)" />
      <circle cx="44" cy="281" r="1.3" fill="#fff" />
      <path d="M37,276 C34,270 40,268 41,274" stroke="#c9b48a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Moroccan flag planted in the mint pot (national days). */
function Flag() {
  return (
    <g className="flag">
      <path d="M231,292 L231,224" stroke="#6b5a3e" strokeWidth="1.6" />
      <path className="flag-cloth" d="M231,225 L205,225 L205,243 L231,243 Z" fill="#c1272d" />
      <path d="M218,228.5 l3.2,9.6 -8.2,-5.9 h10 l-8.2,5.9 z" fill="none" stroke="#006233" strokeWidth="1.2" strokeLinejoin="round" />
    </g>
  )
}

/** The Amazigh symbol ⵣ (Yennayer). */
function Aza() {
  return (
    <text x="10" y="70" fontSize="26" fill="#c1272d" fontFamily="Ebrima, 'Segoe UI Historic', 'Segoe UI Symbol', sans-serif" fontWeight="700">
      ⵣ
    </text>
  )
}

function DizzyStars() {
  return (
    <g className="dizzy-stars">
      {[0, 120, 240].map((a) => (
        <text
          key={a}
          x={(120 + 24 * Math.cos((a * Math.PI) / 180)).toFixed(1)}
          y={(34 + 24 * Math.sin((a * Math.PI) / 180) + 4).toFixed(1)}
          fontSize="12"
          textAnchor="middle"
          fill="#f2b705"
        >
          ★
        </text>
      ))}
    </g>
  )
}

function MusicNotes() {
  return (
    <g className="notes" fill="#2f7d5b" fontFamily="Segoe UI Symbol, sans-serif">
      <text x="54" y="70" fontSize="16">♪</text>
      <text x="176" y="62" fontSize="18">♫</text>
      <text x="44" y="118" fontSize="13">♫</text>
      <text x="186" y="112" fontSize="14">♪</text>
    </g>
  )
}

/** Tea drops spilling from the spout (giggling). */
function Spill() {
  return (
    <g className="spill" fill="#c98a2e">
      <circle cx="104" cy="217" r="1.6" />
      <circle cx="104" cy="217" r="1.3" style={{ animationDelay: '0.18s' }} />
      <circle cx="104" cy="217" r="1.5" style={{ animationDelay: '0.36s' }} />
    </g>
  )
}

function Confetti() {
  const colors = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#c1272d', '#006233']
  return (
    <g className="confetti">
      {Array.from({ length: 18 }, (_, i) => {
        const x = 20 + ((i * 53) % 200)
        return (
          <rect
            key={i}
            x={x}
            y={20 + ((i * 37) % 60)}
            width="4"
            height="7"
            rx="1"
            fill={colors[i % colors.length]}
            style={{ animationDelay: `${(i % 6) * 90}ms`, ['--dx' as string]: `${((i * 29) % 40) - 20}px` }}
          />
        )
      })}
    </g>
  )
}

/** Mint leaves flying from the pot into the berrad (refill). */
function MintToPot() {
  return (
    <g className="mint-fly">
      {[[214, 252], [222, 260], [210, 266], [226, 248]].map(([x, y], i) => (
        <path key={i} d={`M${x},${y} c-4,-2 -5,-7 0,-8 c5,1 4,6 0,8 z`} fill="#3fae5b" style={{ animationDelay: `${i * 160}ms` }} />
      ))}
    </g>
  )
}

function Zzz() {
  return (
    <g className="zzz" fill="#64748b" fontFamily="Segoe UI, sans-serif" fontWeight="700">
      <text x="160" y="58" fontSize="10">z</text>
      <text x="168" y="46" fontSize="13">z</text>
      <text x="178" y="32" fontSize="16">Z</text>
    </g>
  )
}

function LeafBurst() {
  return (
    <g className="leaf-burst">
      {[[80, 205, -40], [96, 200, 10], [70, 212, -70], [104, 210, 40], [88, 196, -10]].map(([x, y, a], i) => (
        <path key={i} d={`M${x},${y} c-4,-2 -5,-7 0,-8 c5,1 4,6 0,8 z`} fill="#3fae5b" transform={`rotate(${a} ${x} ${y})`} style={{ animationDelay: `${i * 70}ms` }} />
      ))}
    </g>
  )
}

export type Mood = 'idle' | 'sip' | 'cheers' | 'oops' | 'sleep' | 'giggle' | 'dizzy' | 'dance' | 'sulk' | 'brew'

/** Moods that take over the pose even while hovered. */
export const ACTIVE_MOODS: Mood[] = ['giggle', 'dizzy', 'dance', 'brew']

interface Props {
  lookX: number
  lookY: number
  mood: Mood
  night: boolean
  photoHead: boolean
  lifted: boolean
  pouring: boolean
  busy: boolean
  animate: boolean
  stream: string | null
  fez: boolean
  gold: boolean
  empty: boolean
  event: EventKind | null
  garland: string[] | null
}

const AvatarFigure = forwardRef<SVGSVGElement, Props>(function AvatarFigure(
  { photoHead, lifted, pouring, busy, animate, stream, lookX, lookY, mood, night, fez, gold, empty, event, garland },
  ref
) {
  const sleeping = mood === 'sleep' && !lifted
  const expr: Expr = lifted
    ? 'normal'
    : sleeping
      ? 'sleep'
      : mood === 'giggle' || mood === 'dance' || mood === 'cheers'
        ? 'happy'
        : mood === 'dizzy'
          ? 'dizzy'
          : mood === 'sulk' || (empty && mood === 'idle')
            ? 'sulk'
            : 'normal'
  const lit = night || event === 'ramadan' || event === 'mawlid'
  const cls = ['avatar-svg', empty && 'empty', lifted && 'lifted', pouring && 'pouring', busy && 'busy', !animate && 'no-anim', !lifted && mood !== 'idle' && `mood-${mood}`]
    .filter(Boolean)
    .join(' ')
  return (
    <svg ref={ref} className={cls} viewBox="0 0 240 330" width="100%" height="100%">
      <defs>
        <pattern id="stripes" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#f4f8fc" />
          <rect width="2.6" height="6" fill="#8fb3d6" />
        </pattern>
        <linearGradient id="leather" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c7743a" />
          <stop offset="1" stopColor="#8e4a21" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>

      {garland && <Garland colors={garland} />}
      {(event === 'ramadan' || event === 'hijri-new-year') && <Crescent />}
      {event === 'yennayer' && <Aza />}

      <g data-hit filter="url(#soft)">
        {/* ground shadow */}
        <ellipse cx="120" cy="318" rx="84" ry="8" fill="#000" opacity="0.16" />

        {event === 'eid-adha' ? <Sheep /> : <Lantern lit={lit} />}
        <MintPot />
        {event === 'national' && <Flag />}

        {/* pouf (Moroccan leather ottoman) */}
        <path d="M48,270 C46,290 50,308 58,312 C90,322 150,322 182,312 C190,308 194,290 192,270 Z" fill="url(#leather)" />
        <ellipse cx="120" cy="270" rx="72" ry="13" fill="#d08447" />
        <path d="M54,292 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7 l8,-7 l8,7" stroke="#f0c25e" strokeWidth="1.6" fill="none" opacity="0.85" />
        <path d="M58,304 C90,312 150,312 182,304" stroke="#f0c25e" strokeWidth="1" fill="none" opacity="0.6" />
        {event === 'ramadan' && <FtourPlate />}
        {event === 'achoura' && <Taarija />}

        <g className="breathe">
          {/* legs */}
          <rect x="70" y="236" width="100" height="32" rx="14" fill="#2d3a55" />
          <rect x="80" y="258" width="24" height="48" rx="9" fill="#26324a" />
          <rect x="136" y="258" width="24" height="48" rx="9" fill="#26324a" />
          {/* babouche slippers */}
          <path d="M76,310 C76,302 88,300 104,304 C108,306 108,312 102,313 L80,313 C77,313 76,312 76,310 Z" fill="#e9c46a" />
          <path d="M164,310 C164,302 152,300 136,304 C132,306 132,312 138,313 L160,313 C163,313 164,312 164,310 Z" fill="#e9c46a" />

          {/* upper arms (behind torso edges) */}
          <path d="M70,166 C58,182 54,204 57,222" stroke="#7d9fc4" strokeWidth="23.5" strokeLinecap="round" fill="none" />
            <path d="M70,166 C58,182 54,204 57,222" stroke="url(#stripes)" strokeWidth="21" strokeLinecap="round" fill="none" />
          <path d="M170,166 C182,182 187,204 186,222" stroke="#7d9fc4" strokeWidth="23.5" strokeLinecap="round" fill="none" />
            <path d="M170,166 C182,182 187,204 186,222" stroke="url(#stripes)" strokeWidth="21" strokeLinecap="round" fill="none" />

          {/* torso */}
          <path d="M66,170 C66,152 90,146 120,146 C150,146 174,152 174,170 L169,248 L71,248 Z" fill="url(#stripes)" />
          <path d="M66,170 C66,152 90,146 120,146 C150,146 174,152 174,170 L169,248 L71,248 Z" fill="none" stroke="#7d9fc4" strokeWidth="1" opacity="0.6" />
          {/* neck + collar + placket */}
          <path d="M109,124 L131,124 L132,150 L108,150 Z" fill={SKIN_SHADE} />
          <path d="M106,145 L120,160 L109,167 L100,150 Z" fill="#fbfdff" stroke="#c6d6e6" strokeWidth="0.8" />
          <path d="M134,145 L120,160 L131,167 L140,150 Z" fill="#fbfdff" stroke="#c6d6e6" strokeWidth="0.8" />
          <path d="M120,160 L120,246" stroke="#e8eff6" strokeWidth="5" />
          {[176, 198, 220, 240].map((y) => (
            <circle key={y} cx="120" cy={y} r="1.6" fill="#ffffff" stroke="#b9c8d8" strokeWidth="0.6" />
          ))}
          <rect x="128" y="182" width="22" height="20" rx="2" fill="none" stroke="#7d9fc4" strokeWidth="0.8" opacity="0.7" />

          {/* left forearm + tea glass */}
          <g className="glass-arm">
            <path d="M58,222 C66,234 76,240 86,240" stroke="#7d9fc4" strokeWidth="20.5" strokeLinecap="round" fill="none" />
            <path d="M58,222 C66,234 76,240 86,240" stroke="url(#stripes)" strokeWidth="18" strokeLinecap="round" fill="none" />
            <g data-glass>
              <circle cx="92" cy="230" r="15" fill="transparent" />
              <TeaGlass filled={!empty && (pouring || mood === 'sip' || mood === 'cheers')} empty={empty} />
            </g>
            <ellipse cx="90" cy="239" rx="8" ry="6.5" fill={SKIN} />
          </g>

          {/* right forearm + berrad */}
          <g className="tea-arm">
            <path d="M186,222 C180,232 172,238 164,240" stroke="#7d9fc4" strokeWidth="20.5" strokeLinecap="round" fill="none" />
            <path d="M186,222 C180,232 172,238 164,240" stroke="url(#stripes)" strokeWidth="18" strokeLinecap="round" fill="none" />
            <g className="tea-pot">
              <Berrad gold={gold} brewing={mood === 'brew'} />
            </g>
            <ellipse cx="159" cy="238" rx="8" ry="7" fill={SKIN} />
          </g>

          {/* head */}
          <g className="head">
            <g transform={`rotate(${(lookX * 3.5).toFixed(2)} 120 140) translate(${(lookX * 1.2).toFixed(2)} ${(lookY * 0.8).toFixed(2)})`}>
              {photoHead ? <PhotoHead /> : <IllustratedHead lookX={lookX} lookY={lookY} expr={expr} />}
              {fez && <Fez />}
            </g>
          </g>
        </g>
      </g>

      {sleeping && <Zzz />}
      {mood === 'cheers' && !lifted && (event ? <Confetti /> : <LeafBurst />)}
      {mood === 'dizzy' && <DizzyStars />}
      {mood === 'dance' && <MusicNotes />}
      {mood === 'giggle' && !empty && <Spill />}
      {mood === 'brew' && <MintToPot />}

      {/* tea stream (drawn in view-box space from marker positions) */}
      <g className="stream">
        {stream && (
          <>
            <path d={stream} stroke="#c98a2e" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.55" style={{ strokeDasharray: 'none', animation: 'none' }} />
            <path d={stream} stroke="#e0a54a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
})

export default AvatarFigure
