import type { Motif, Project } from '@/lib/projects';

const LABEL: Record<Motif, string> = {
  quant: 'a price chart with candlesticks and an AI answer bubble citing sources',
  agent: 'a chat box asking a promo question and returning a lift table',
  sql: 'a plain-English question turning into a SQL block with KPI tiles',
  pipeline: 'a four-phase stepper: staging, YAML config, review, monitor',
  forecast: 'a demand forecast line with a confidence band and store dots',
  ledger: 'a desktop, a phone and a web client appending rows to one shared ledger',
  rl: 'two chat bubbles negotiating, with reward bars below',
};

const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';

function Scene({ motif, c }: { motif: Motif; c: string }) {
  const dim = '#26262a';
  const txt = '#8d8d93';
  const paper = '#ecebe4';
  switch (motif) {
    case 'quant': {
      const candles = [
        [40, 150, 110, 140, 1], [62, 130, 100, 120, 1], [84, 140, 105, 125, 0], [106, 120, 85, 110, 1],
        [128, 115, 90, 95, 1], [150, 100, 75, 92, 1], [172, 108, 80, 88, 0], [194, 90, 62, 82, 1],
        [216, 84, 58, 66, 1], [238, 70, 50, 64, 1],
      ];
      return (
        <>
          <rect x="24" y="24" width="352" height="150" rx="8" fill="#131315" stroke={dim} />
          {[60, 95, 130].map((y) => <line key={y} x1="32" x2="368" y1={y} y2={y} stroke={dim} />)}
          {candles.map(([x, lo, hi, cl, up], i) => (
            <g key={i}>
              <line x1={x + 6} x2={x + 6} y1={hi - 6} y2={lo + 8} stroke={up ? c : txt} />
              <rect x={x} y={Math.min(cl, lo) - 2} width="12" height={Math.abs(lo - cl) + 10} rx="1.5" fill={up ? c : 'none'} stroke={up ? c : txt} />
            </g>
          ))}
          <polyline points="46,140 90,128 134,108 178,98 222,76 266,60 330,48" fill="none" stroke={paper} strokeWidth="1.5" strokeDasharray="4 3" />
          <rect x="24" y="190" width="260" height="70" rx="12" fill="#131315" stroke={c} />
          <rect x="38" y="204" width="120" height="7" rx="3.5" fill={c} />
          <rect x="38" y="220" width="220" height="6" rx="3" fill={dim} />
          <rect x="38" y="234" width="180" height="6" rx="3" fill={dim} />
          <g fontFamily={mono} fontSize="9" fill={txt}>
            <rect x="296" y="196" width="80" height="20" rx="10" fill="none" stroke={dim} /><text x="308" y="210">10-K</text>
            <rect x="296" y="224" width="80" height="20" rx="10" fill="none" stroke={dim} /><text x="308" y="238">SHAP</text>
          </g>
        </>
      );
    }
    case 'agent':
      return (
        <>
          <rect x="24" y="24" width="352" height="46" rx="23" fill="#131315" stroke={c} />
          <rect x="44" y="42" width="190" height="8" rx="4" fill={paper} opacity="0.75" />
          <circle cx="350" cy="47" r="12" fill={c} /><path d="M345 47h10m-4-4 4 4-4 4" stroke="#0b0b0c" strokeWidth="2" fill="none" />
          <rect x="24" y="88" width="352" height="172" rx="10" fill="#131315" stroke={dim} />
          <g fontFamily={mono} fontSize="9" fill={txt}>
            <text x="40" y="112">CHANNEL</text><text x="170" y="112">LIFT</text><text x="270" y="112">ADJUSTED</text>
          </g>
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <line x1="32" x2="368" y1={122 + r * 36} y2={122 + r * 36} stroke={dim} />
              <rect x="40" y={136 + r * 36} width="70" height="7" rx="3" fill={paper} opacity="0.6" />
              <rect x="170" y={136 + r * 36} width={[90, 60, 40][r]} height="9" rx="2" fill={c} opacity={1 - r * 0.2} />
              <rect x="270" y={136 + r * 36} width="48" height="7" rx="3" fill={dim} />
            </g>
          ))}
          <rect x="40" y="238" width="250" height="6" rx="3" fill={dim} />
        </>
      );
    case 'sql':
      return (
        <>
          <rect x="24" y="24" width="352" height="44" rx="8" fill="#131315" stroke={dim} />
          <rect x="40" y="42" width="170" height="8" rx="4" fill={paper} opacity="0.7" />
          <path d="M200 76v22m-6-6 6 6 6-6" stroke={c} strokeWidth="2" fill="none" />
          <rect x="24" y="104" width="352" height="82" rx="8" fill="#0f0f10" stroke={c} />
          <g fontFamily={mono} fontSize="11">
            <text x="40" y="128" fill={c}>SELECT</text><text x="92" y="128" fill={paper}>region, SUM(qty)</text>
            <text x="40" y="146" fill={c}>FROM</text><text x="78" y="146" fill={paper}>activations</text>
            <text x="40" y="164" fill={c}>GROUP BY</text><text x="106" y="164" fill={paper}>region;</text>
          </g>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={24 + i * 120} y="200" width="112" height="60" rx="8" fill="#131315" stroke={dim} />
              <rect x={36 + i * 120} y="214" width="50" height="6" rx="3" fill={txt} opacity="0.6" />
              <rect x={36 + i * 120} y="230" width={[70, 55, 80][i]} height="14" rx="3" fill={c} opacity={1 - i * 0.2} />
            </g>
          ))}
        </>
      );
    case 'pipeline': {
      const steps = ['STAGING', 'YAML', 'REVIEW', 'MONITOR'];
      return (
        <>
          <line x1="64" x2="336" y1="70" y2="70" stroke={dim} strokeWidth="2" />
          <line x1="64" x2="214" y1="70" y2="70" stroke={c} strokeWidth="2" />
          {steps.map((s, i) => (
            <g key={s}>
              <circle cx={64 + i * 90.67} cy="70" r="14" fill={i < 3 ? c : '#0b0b0c'} stroke={c} strokeWidth="2" />
              <text x={64 + i * 90.67} y="74" textAnchor="middle" fontFamily={mono} fontSize="11" fill={i < 3 ? '#0b0b0c' : c}>{i + 1}</text>
              <text x={64 + i * 90.67} y="104" textAnchor="middle" fontFamily={mono} fontSize="9" fill={txt}>{s}</text>
            </g>
          ))}
          <rect x="24" y="124" width="352" height="136" rx="10" fill="#131315" stroke={dim} />
          <g fontFamily={mono} fontSize="10">
            <text x="40" y="148" fill={c}>pipeline:</text>
            <text x="56" y="166" fill={paper}>source: stage.raw</text>
            <text x="56" y="184" fill={paper}>checks: [schema, nulls]</text>
            <text x="56" y="202" fill={paper}>review: required</text>
            <text x="56" y="220" fill={paper}>monitor: drift</text>
          </g>
          <rect x="296" y="140" width="64" height="20" rx="10" fill="none" stroke={c} /><circle cx="310" cy="150" r="3" fill={c} />
        </>
      );
    }
    case 'forecast': {
      return (
        <>
          <rect x="24" y="24" width="352" height="190" rx="8" fill="#131315" stroke={dim} />
          {[70, 110, 150].map((y) => <line key={y} x1="32" x2="368" y1={y} y2={y} stroke={dim} />)}
          <line x1="236" x2="236" y1="32" y2="206" stroke={txt} strokeDasharray="3 3" />
          <polyline points="40,150 70,130 100,142 130,110 160,122 190,92 236,98" fill="none" stroke={paper} strokeWidth="2" />
          <path d="M236 98 L270 80 L304 70 L350 54 L350 120 L304 112 L270 108 Z" fill={c} opacity="0.18" />
          <polyline points="236,98 270,94 304,91 350,87" fill="none" stroke={c} strokeWidth="2.5" />
          <g fontFamily={mono} fontSize="9" fill={txt}><text x="244" y="44">FORECAST</text><text x="40" y="44">ACTUAL</text></g>
          {Array.from({ length: 14 }).map((_, i) => (
            <circle key={i} cx={40 + (i % 7) * 50} cy={i < 7 ? 236 : 252} r="5" fill={c} opacity={0.35 + ((i * 37) % 10) / 16} />
          ))}
        </>
      );
    }
    case 'ledger':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={32 + i * 120} y="30" width="104" height="52" rx="8" fill="#131315" stroke={i === 1 ? c : dim} />
              <rect x={44 + i * 120} y="44" width="60" height="6" rx="3" fill={paper} opacity="0.6" />
              <rect x={44 + i * 120} y="58" width="40" height="6" rx="3" fill={dim} />
              <path d={`M${84 + i * 120} 82v26`} stroke={c} strokeDasharray="3 3" />
            </g>
          ))}
          <rect x="24" y="110" width="352" height="150" rx="10" fill="#131315" stroke={dim} />
          <g fontFamily={mono} fontSize="9" fill={txt}>
            <text x="40" y="132">TS</text><text x="100" y="132">DEVICE</text><text x="200" y="132">ITEM</text><text x="290" y="132">EVENT</text>
          </g>
          {[0, 1, 2, 3].map((r) => (
            <g key={r}>
              <line x1="32" x2="368" y1={140 + r * 28} y2={140 + r * 28} stroke={dim} />
              <rect x="40" y={152 + r * 28} width="36" height="6" rx="3" fill={txt} opacity="0.6" />
              <rect x="100" y={152 + r * 28} width={[50, 40, 56, 44][r]} height="6" rx="3" fill={paper} opacity="0.6" />
              <rect x="200" y={152 + r * 28} width="60" height="6" rx="3" fill={dim} />
              <rect x="290" y={150 + r * 28} width="44" height="10" rx="5" fill={c} opacity={1 - r * 0.18} />
            </g>
          ))}
        </>
      );
    case 'rl':
      return (
        <>
          <rect x="24" y="26" width="230" height="64" rx="16" fill="#131315" stroke={dim} />
          <rect x="40" y="44" width="150" height="7" rx="3.5" fill={paper} opacity="0.7" />
          <rect x="40" y="60" width="190" height="6" rx="3" fill={dim} />
          <rect x="146" y="104" width="230" height="64" rx="16" fill="#131315" stroke={c} />
          <rect x="162" y="122" width="150" height="7" rx="3.5" fill={c} />
          <rect x="162" y="138" width="190" height="6" rx="3" fill={dim} />
          <path d="M290 180l10 8 10-8" stroke={txt} fill="none" />
          <g fontFamily={mono} fontSize="9" fill={txt}>
            <text x="24" y="206">REWARD</text>
          </g>
          {[0.35, 0.55, 0.8, 0.95].map((v, i) => (
            <g key={i}>
              <rect x={24 + i * 90} y={216} width="78" height="10" rx="5" fill={dim} />
              <rect x={24 + i * 90} y={216} width={78 * v} height="10" rx="5" fill={c} opacity={0.5 + v * 0.5} />
              <rect x={24 + i * 90} y={238} width="50" height="5" rx="2.5" fill={dim} />
            </g>
          ))}
        </>
      );
  }
}

export default function Cover({ project, className = '' }: { project: Project; className?: string }) {
  return (
    <div className={`aspect-[4/3] w-full overflow-hidden rounded-lg border border-line bg-ink ${className}`}>
      <svg
        viewBox="0 0 400 300"
        className="block h-full w-full"
        role="img"
        aria-label={`${project.title} cover: illustration of ${LABEL[project.motif]}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`g-${project.slug}`} cx="85%" cy="0%" r="90%">
            <stop offset="0" stopColor={project.accent} stopOpacity="0.2" />
            <stop offset="1" stopColor={project.accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="#0b0b0c" />
        <rect width="400" height="300" fill={`url(#g-${project.slug})`} />
        <Scene motif={project.motif} c={project.accent} />
      </svg>
    </div>
  );
}
