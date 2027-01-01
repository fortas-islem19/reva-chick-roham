import { useId } from 'react'

const TONES = {
  gold: ['#7d5413', '#f7dc8c', '#c38d2b', '#fff3c4', '#8d611a'],
  silver: ['#6d6f7c', '#f4f5fa', '#a3a6b4', '#ffffff', '#757887'],
}

function Stone({ x, y, r }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 1.6} fill="var(--setting)" />
      <circle cx={x} cy={y} r={r} fill="#eef0fb" />
      <path d={`M${x - r * 0.7} ${y}L${x} ${y - r * 0.8}L${x + r * 0.6} ${y - r * 0.1}Z`} fill="#fff" />
      <path d={`M${x - r * 0.5} ${y + r * 0.3}L${x + r * 0.7} ${y + r * 0.1}L${x} ${y + r * 0.8}Z`} fill="#b9bdd8" />
    </g>
  )
}

const arc = (count, radius, cy, spread = 172) =>
  Array.from({ length: count }, (_, i) => {
    const t = ((-spread / 2 + (spread * i) / (count - 1)) * Math.PI) / 180
    return [100 + radius * Math.sin(t), cy - radius * Math.cos(t)]
  })

const Band = ({ paint, width = 11, d = 'M26 66Q100 50 174 66' }) => (
  <>
    <path d={d} fill="none" stroke={paint} strokeWidth={width} strokeLinecap="round" />
    <path d={d} fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth={width / 7} transform={`translate(0 ${-width / 4})`} />
  </>
)

const RINGS = {
  crown: (paint) => (
    <>
      <Band paint={paint} d="M26 68Q46 60 62 62" />
      <Band paint={paint} d="M138 62Q154 60 174 68" />
      <path d="M58 64A42 42 0 0 1 142 64" fill="none" stroke={paint} strokeWidth="6" />
      {arc(9, 45, 62).map(([x, y], i) => <Stone key={i} x={x} y={y} r={i % 2 ? 4 : 5.6} />)}
    </>
  ),
  oval: (paint) => (
    <>
      <Band paint={paint} />
      {[[78, 20], [122, 20], [78, 82], [122, 82]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill={paint} />
      ))}
      <ellipse cx="100" cy="51" rx="31" ry="42" fill={paint} />
      <ellipse cx="100" cy="51" rx="28" ry="39" fill="#dfe2f6" />
      <path d="M100 12L118 30L128 51L118 72L100 90L82 72L72 51L82 30Z" fill="#c3c8e6" />
      <path d="M100 12L118 30L100 34Z M128 51L114 56L118 72Z M82 72L88 66L100 90Z M72 51L86 44L82 30Z" fill="#fff" />
      <path d="M100 30L113 40L115 54L106 69L94 69L85 56L87 40Z" fill="#f5f6ff" />
      <path d="M100 30L113 40L96 50Z M94 69L106 69L103 56Z" fill="#a9b0d8" />
      <path d="M87 40L96 50L85 56Z" fill="#fff" />
    </>
  ),
  open: (paint) => (
    <>
      <Band paint={paint} d="M26 66Q50 58 80 56" />
      <Band paint={paint} d="M120 56Q150 58 174 66" />
      {[[46, 59], [60, 56], [75, 54], [125, 54], [140, 56], [154, 59]].map(([x, y]) => <Stone key={x} x={x} y={y} r={6} />)}
    </>
  ),
  plain: (paint) => <Band paint={paint} width={21} d="M30 62Q100 50 170 62" />,
}

export function Ring({ kind, metal }) {
  const id = useId()
  return (
    <svg viewBox="0 0 200 100" aria-hidden="true" style={{ '--setting': metal === 'gold' ? '#b98528' : '#8e91a0' }}>
      <linearGradient id={id} x1="20" x2="180" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        {TONES[metal].map((c, i) => <stop key={i} offset={i / 4} stopColor={c} />)}
      </linearGradient>
      {RINGS[kind](`url(#${id})`)}
    </svg>
  )
}

export function Clasp(props) {
  return (
    <svg viewBox="0 0 64 34" aria-hidden="true" {...props}>
      <path d="M8 10L18 17L24 6L32 15L40 6L46 17L56 10L51 30H13Z" fill="#d9a63d" />
      <path d="M8 10L18 17L24 6L32 15V30H13Z" fill="#f3d27b" />
      <path d="M13 26H51L50 32H14Z" fill="#a87620" />
      {[8, 24, 40, 56].map((x, i) => <circle key={x} cx={x} cy={i % 3 ? 5 : 9} r="3" fill="#fbe7a8" />)}
    </svg>
  )
}

const BOX_TONES = {
  standard: { shell: '#f39dba', dark: '#d9749a', light: '#fbc3d5', lining: '#fff8ef' },
  luxe: { shell: '#c31423', dark: '#870a17', light: '#ee4a55', lining: '#fbf9ff' },
}

export function GiftBox({ kind }) {
  const t = BOX_TONES[kind]
  return (
    <svg viewBox="0 0 200 168" aria-hidden="true">
      <ellipse cx="100" cy="158" rx="88" ry="8" fill="#2a0a12" opacity=".13" />
      <rect x="32" y="12" width="136" height="98" rx="18" fill={t.shell} />
      <path d="M34 26Q36 14 50 14H150Q164 14 166 26" fill="none" stroke={t.light} strokeWidth="3" />
      <rect x="41" y="27" width="118" height="80" rx="11" fill={t.lining} />
      <path d="M41 88H159V107H41Z" fill="#2a0a12" opacity=".07" />
      {kind === 'standard' &&
        Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M${24 + i * 15} 118V150`} stroke={t.dark} strokeOpacity=".35" strokeWidth="2" />
        ))}
      <path d="M34 92H166L180 116H20Z" fill={t.lining} />
      <path d="M34 92H166L169 97H31Z" fill="#2a0a12" opacity=".08" />
      {[72, 128].map((x) => (
        <path key={x} d={`M${x - 19} 103A19 21 0 0 1 ${x + 19} 103`} fill="none" stroke="#c99a3f" strokeWidth="4.5" />
      ))}
      <path d="M128 65L139 73L128 84L117 73Z" fill="#dfe2f6" stroke="#c99a3f" strokeWidth="2" />
      {[56, 64, 72, 80, 88].map((x, i) => <circle key={x} cx={x} cy={[90, 84, 82, 84, 90][i]} r="3.6" fill="#eef0fb" stroke="#c99a3f" />)}
      <path d="M16 112H184L188 142Q188 156 174 156H26Q12 156 12 142Z" fill={t.shell} fillOpacity={kind === 'standard' ? 0.82 : 1} />
      <path d="M13 138Q100 146 187 138L188 142Q188 156 174 156H26Q12 156 12 142Z" fill={t.dark} opacity=".55" />
      <path d="M17 114H183" stroke={t.light} strokeWidth="3" />
      {kind === 'luxe' ? <Clasp x="84" y="7" width="32" height="17" /> : <circle cx="100" cy="20" r="4" fill="#d9a63d" />}
    </svg>
  )
}
