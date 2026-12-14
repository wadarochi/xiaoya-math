import type { OlympiadDiagramData } from '../types';

interface OlympiadDiagramProps {
  diagram: OlympiadDiagramData;
}

export function OlympiadDiagram({ diagram }: OlympiadDiagramProps) {
  if (diagram.type === 'segments') {
    const maxUnits = Math.max(...diagram.rows.map((r) => r.units), 1);
    return (
      <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/65 p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[var(--tw-text-muted)]">
          <span className="font-semibold text-[var(--tw-text-secondary)]">{diagram.title}</span>
          <span>{diagram.totalLabel || diagram.diffLabel || '数形结合线段图'}</span>
        </div>
        <svg viewBox="0 0 460 110" className="w-full h-24 overflow-visible" role="img" aria-label={diagram.title}>
          {diagram.rows.map((row, idx) => {
            const y = 26 + idx * 42;
            const barWidth = Math.max(48, (row.units / maxUnits) * 290);
            return (
              <g key={row.label}>
                <text x="4" y={y + 5} fill="var(--tw-text-secondary)" fontSize="13" fontWeight="600">
                  {row.label}
                </text>
                <line
                  x1="76"
                  y1={y}
                  x2={76 + barWidth}
                  y2={y}
                  stroke={idx === 0 ? 'var(--tw-accent)' : 'var(--tw-warm)'}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle cx="76" cy={y} r="4" fill={idx === 0 ? 'var(--tw-accent)' : 'var(--tw-warm)'} />
                <circle cx={76 + barWidth} cy={y} r="4" fill={idx === 0 ? 'var(--tw-accent)' : 'var(--tw-warm)'} />
                {row.highlightText && (
                  <text
                    x={86 + barWidth}
                    y={y + 4}
                    fill="var(--tw-text-muted)"
                    fontSize="12"
                    fontFamily="var(--font-mono)"
                  >
                    {row.highlightText}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (diagram.type === 'motion') {
    return (
      <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/65 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--tw-text-muted)]">
          <span className="font-semibold text-[var(--tw-text-secondary)]">行程路线示意图</span>
          <span className="font-mono">{diagram.distanceLabel}</span>
        </div>
        <svg viewBox="0 0 460 95" className="w-full h-22" role="img" aria-label="行程示意图">
          <line x1="36" y1="54" x2="424" y2="54" stroke="var(--tw-border)" strokeWidth="4" strokeLinecap="round" />
          {/* Left mover */}
          <circle cx="52" cy="54" r="8" fill="var(--tw-accent)" />
          <text x="52" y="34" textAnchor="middle" fill="var(--tw-text)" fontSize="12" fontWeight="600">
            {diagram.leftLabel}
          </text>
          <text x="52" y="78" textAnchor="middle" fill="var(--tw-accent-text)" fontSize="11" fontFamily="var(--font-mono)">
            {diagram.leftSpeed}
          </text>
          {/* Arrow right from left */}
          <line x1="68" y1="54" x2="148" y2="54" stroke="var(--tw-accent)" strokeWidth="3" />
          <polygon points="148,48 160,54 148,60" fill="var(--tw-accent)" />

          {/* Right mover or bridge */}
          {diagram.mode === 'bridge' ? (
            <>
              <rect x="195" y="42" width="195" height="24" rx="5" fill="var(--tw-warm-soft)" stroke="var(--tw-warm)" strokeWidth="2" />
              <text x="292" y="58" textAnchor="middle" fill="var(--tw-warm)" fontSize="12" fontWeight="600">
                {diagram.rightLabel}
              </text>
            </>
          ) : (
            <>
              <circle cx={diagram.mode === 'chase' ? 245 : 408} cy="54" r="8" fill="var(--tw-warm)" />
              <text
                x={diagram.mode === 'chase' ? 245 : 408}
                y="34"
                textAnchor="middle"
                fill="var(--tw-text)"
                fontSize="12"
                fontWeight="600"
              >
                {diagram.rightLabel}
              </text>
              {diagram.rightSpeed && (
                <text
                  x={diagram.mode === 'chase' ? 245 : 408}
                  y="78"
                  textAnchor="middle"
                  fill="var(--tw-warm)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {diagram.rightSpeed}
                </text>
              )}
              {diagram.mode === 'meet' ? (
                <>
                  <line x1="392" y1="54" x2="312" y2="54" stroke="var(--tw-warm)" strokeWidth="3" />
                  <polygon points="312,48 300,54 312,60" fill="var(--tw-warm)" />
                </>
              ) : (
                <>
                  <line x1="260" y1="54" x2="338" y2="54" stroke="var(--tw-warm)" strokeWidth="3" />
                  <polygon points="338,48 350,54 338,60" fill="var(--tw-warm)" />
                </>
              )}
            </>
          )}
        </svg>
      </div>
    );
  }

  if (diagram.type === 'venn') {
    return (
      <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/65 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--tw-text-muted)]">
          <span className="font-semibold text-[var(--tw-text-secondary)]">韦恩容斥示意图</span>
          <span>{diagram.totalLabel}</span>
        </div>
        <svg viewBox="0 0 420 120" className="w-full h-28" role="img" aria-label="韦恩图">
          <circle cx="165" cy="62" r="46" fill="var(--tw-accent-soft)" stroke="var(--tw-accent)" strokeWidth="2" />
          <circle cx="255" cy="62" r="46" fill="var(--tw-warm-soft)" stroke="var(--tw-warm)" strokeWidth="2" />
          <text x="135" y="56" textAnchor="middle" fill="var(--tw-text)" fontSize="12" fontWeight="600">
            {diagram.leftLabel}
          </text>
          <text x="135" y="75" textAnchor="middle" fill="var(--tw-accent-text)" fontSize="13" fontFamily="var(--font-mono)" fontWeight="700">
            {diagram.leftVal}
          </text>
          <text x="285" y="56" textAnchor="middle" fill="var(--tw-text)" fontSize="12" fontWeight="600">
            {diagram.rightLabel}
          </text>
          <text x="285" y="75" textAnchor="middle" fill="var(--tw-warm)" fontSize="13" fontFamily="var(--font-mono)" fontWeight="700">
            {diagram.rightVal}
          </text>
          <text x="210" y="66" textAnchor="middle" fill="var(--tw-text)" fontSize="14" fontFamily="var(--font-mono)" fontWeight="700">
            {diagram.overlapVal}
          </text>
        </svg>
      </div>
    );
  }

  if (diagram.type === 'sequence') {
    return (
      <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/65 p-4 space-y-2.5">
        <div className="text-xs font-medium text-[var(--tw-text-muted)]">{diagram.caption}</div>
        <div className="flex flex-wrap items-center gap-2">
          {diagram.items.map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex items-center gap-2">
              <div
                className={`min-w-10 h-10 px-2.5 rounded-lg border flex items-center justify-center font-mono text-sm font-semibold ${
                  item === '?'
                    ? 'border-[var(--tw-accent)] bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                    : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text)]'
                }`}
              >
                {item}
              </div>
              {idx < diagram.items.length - 1 && (
                <span className="text-xs text-[var(--tw-text-muted)]">→</span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Geometry diagram
  return (
    <div className="rounded-xl border border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/65 p-4 space-y-2">
      <div className="flex items-center justify-between text-xs text-[var(--tw-text-muted)]">
        <span className="font-semibold text-[var(--tw-text-secondary)]">几何模型示意图</span>
        <span>{diagram.caption}</span>
      </div>
      <svg viewBox="0 0 420 124" className="w-full h-28" role="img" aria-label={diagram.caption}>
        {diagram.shape === 'rect' && (
          <>
            <rect x="110" y="20" width="200" height="74" rx="4" fill="var(--tw-accent-soft)" stroke="var(--tw-accent)" strokeWidth="2.5" />
            <text x="210" y="112" textAnchor="middle" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
              {diagram.dimA}
            </text>
            {diagram.dimB && (
              <text x="322" y="61" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
                {diagram.dimB}
              </text>
            )}
          </>
        )}
        {diagram.shape === 'triangle' && (
          <>
            <rect x="105" y="18" width="210" height="80" fill="none" stroke="var(--tw-border)" strokeWidth="1.5" strokeDasharray="5 4" />
            <polygon points="105,98 315,98 235,18" fill="var(--tw-accent-soft)" stroke="var(--tw-accent)" strokeWidth="2.5" />
            <text x="210" y="114" textAnchor="middle" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
              {diagram.dimA}
            </text>
            {diagram.dimB && (
              <text x="326" y="62" fill="var(--tw-warm)" fontSize="12" fontFamily="var(--font-mono)">
                {diagram.dimB}
              </text>
            )}
          </>
        )}
        {diagram.shape === 'composite' && (
          <>
            <path
              d="M 110 96 L 310 96 L 310 68 L 250 68 L 250 44 L 180 44 L 180 20 L 110 20 Z"
              fill="var(--tw-accent-soft)"
              stroke="var(--tw-accent)"
              strokeWidth="2.5"
            />
            <path
              d="M 180 20 L 310 20 L 310 68"
              fill="none"
              stroke="var(--tw-warm)"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <text x="210" y="114" textAnchor="middle" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
              {diagram.dimA}
            </text>
            {diagram.dimB && (
              <text x="64" y="62" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
                {diagram.dimB}
              </text>
            )}
          </>
        )}
        {diagram.shape === 'circle' && (
          <>
            <circle cx="210" cy="60" r="46" fill="var(--tw-accent-soft)" stroke="var(--tw-accent)" strokeWidth="2.5" />
            <circle cx="210" cy="60" r="24" fill="var(--tw-surface)" stroke="var(--tw-warm)" strokeWidth="2" />
            <text x="268" y="48" fill="var(--tw-accent-text)" fontSize="12" fontFamily="var(--font-mono)">
              {diagram.dimA}
            </text>
            {diagram.dimB && (
              <text x="268" y="72" fill="var(--tw-warm)" fontSize="12" fontFamily="var(--font-mono)">
                {diagram.dimB}
              </text>
            )}
          </>
        )}
        {diagram.shape === 'cuboid' && (
          <>
            <polygon points="150,42 240,42 272,22 182,22" fill="var(--tw-accent-soft)" stroke="var(--tw-accent)" strokeWidth="2" />
            <rect x="150" y="42" width="90" height="54" fill="var(--tw-surface)" stroke="var(--tw-accent)" strokeWidth="2" />
            <polygon points="240,42 272,22 272,76 240,96" fill="var(--tw-warm-soft)" stroke="var(--tw-accent)" strokeWidth="2" />
            <text x="195" y="112" textAnchor="middle" fill="var(--tw-text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
              {diagram.dimA} × {diagram.dimB} × {diagram.dimC}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
