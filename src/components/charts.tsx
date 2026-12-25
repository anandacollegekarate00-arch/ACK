import { ROYAL, SUCCESS, DANGER, WARNING } from '../lib/theme';

// Stacked composition chart for the Dashboard trend card: present → late →
// absent stack up to 100% of the marks each period, with the headline
// weighted rate (late = half credit) overlaid as a white line with dots.
// Periods with no records collapse to the baseline and read as gaps.
// Pure SVG, no charting library.
export function TrendCompositionChart({ data, height = 185 }) {
  const withData = data.filter((p) => p.total > 0);
  if (withData.length === 0) {
    return (
      <p className="text-xs text-[var(--ack-muted)] text-center py-8">
        No attendance records in this range yet — marks appear here as you log them.
      </p>
    );
  }
  const w = Math.max(300, data.length * 64);
  const h = height;
  const padTop = 14,
    padBottom = 30,
    padX = 10;
  const gridVals = [0, 25, 50, 75, 100];
  const toY = (v) => {
    const num = Number.isFinite(v) ? v : 0;
    return h - padBottom - (Math.max(0, Math.min(100, num)) / 100) * (h - padTop - padBottom);
  };
  const bw = (w - padX * 2) / data.length;
  const xFor = (i) => padX + i * bw + bw / 2;
  const baseY = toY(0);

  function layerPath(lo, hi) {
    let d = '';
    data.forEach((p, i) => {
      const yLo = p.total > 0 ? toY(lo(p)) : baseY;
      d += `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yLo} `;
    });
    for (let i = data.length - 1; i >= 0; i--) {
      const p = data[i];
      d += `L ${xFor(i)} ${p.total > 0 ? toY(hi(p)) : baseY} `;
    }
    return d + 'Z';
  }

  // The rate line is drawn per contiguous run so gaps stay truly empty.
  const runs = [];
  let curRun = null;
  data.forEach((p, i) => {
    if (p.total > 0) {
      if (!curRun) {
        curRun = [];
        runs.push(curRun);
      }
      curRun.push({ x: xFor(i), y: toY(p.rate), label: p.rate });
    } else {
      curRun = null;
    }
  });

  return (
    <div className="overflow-x-auto">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {gridVals.map((v) => (
          <g key={v}>
            <line x1={padX} x2={w - padX} y1={toY(v)} y2={toY(v)} style={{ stroke: 'var(--ack-border)' }} strokeWidth="1" />
            <text x={padX - 3} y={toY(v) + 3} fontSize="8" fill="#9CA3AF" textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
        <path
          d={layerPath(
            (_p) => 0,
            (p) => p.present
          )}
          fill={SUCCESS}
          opacity="0.8"
        />
        <path
          d={layerPath(
            (p) => p.present,
            (p) => p.present + p.late
          )}
          fill={WARNING}
          opacity="0.88"
        />
        <path
          d={layerPath(
            (p) => p.present + p.late,
            (p) => p.present + p.late + p.absent
          )}
          fill={DANGER}
          opacity="0.8"
        />
        {runs.map((run, ri) => (
          <g key={ri}>
            <polyline
              points={run.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#fff"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
            <polyline
              points={run.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={ROYAL}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
        {runs
          .flatMap((run) => run)
          .map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="3" fill="#fff" stroke={ROYAL} strokeWidth="1.5" />
          ))}
        {data.map((p, i) => (
          <text key={i} x={xFor(i)} y={h - 10} fontSize="9" fill="#9CA3AF" textAnchor="middle">
            {p.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function MiniBarChart({ data, labelKey, valueKey, color }) {
  if (!data || data.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-xs text-[var(--ack-muted)]">No data yet</div>;
  }
  return (
    <div className="w-full h-full flex flex-col justify-end select-none">
      <div className="relative flex-1 flex items-end gap-2 sm:gap-3 pt-5 pb-1 px-1">
        {[0, 50, 100].map((v) => (
          <div
            key={v}
            className="absolute left-0 right-0 border-t border-dashed border-[var(--ack-border)] pointer-events-none"
            style={{ bottom: `${v}%` }}
          />
        ))}
        {data.map((d, i) => {
          const raw = Number(d[valueKey]);
          const val = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
          return (
            <div key={i} className="relative flex-1 h-full flex flex-col items-center justify-end min-w-0 z-10">
              <span className="text-[10px] font-bold tabular-nums text-[var(--ack-muted)] mb-1 leading-none">{Math.round(val)}%</span>
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  className="w-full rounded-t-md transition-all duration-300"
                  style={{ height: `${Math.max(val > 0 ? 4 : 0, val)}%`, background: color }}
                  title={`${d[labelKey]}: ${Math.round(val)}%`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 sm:gap-3 px-1 pt-1.5 border-t border-[var(--ack-border)]">
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-center text-[10px] font-semibold text-[var(--ack-muted)] truncate">
            {d[labelKey]}
          </span>
        ))}
      </div>
    </div>
  );
}

// Donut chart for the Analytics screen's present/late/absent breakdown.
// Self-contained SVG (no charting library) to match MiniAreaChart/MiniBarChart.
export function DonutChart({ segments, size = 168, thickness = 22, centerLabel, centerSub }) {
  const safeSegments = Array.isArray(segments)
    ? segments.map((s) => ({ ...s, value: Number.isFinite(s?.value) ? Math.max(0, s.value) : 0 }))
    : [];
  const total = safeSegments.reduce((s, x) => s + x.value, 0);
  const r = Math.max(1, (size - thickness) / 2);
  const cx = size / 2,
    cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 max-w-full h-auto">
      <circle cx={cx} cy={cy} r={r} fill="none" style={{ stroke: 'var(--ack-border)' }} strokeWidth={thickness} />
      {total > 0 &&
        safeSegments
          .filter((s) => s.value > 0)
          .map((s, i) => {
            const dash = (s.value / total) * circumference;
            const el = (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-acc}
                transform={`rotate(-90 ${cx} ${cy})`}
                strokeLinecap="butt"
              />
            );
            acc += dash;
            return el;
          })}
      <text
        x={cx}
        y={cy - 2}
        textAnchor="middle"
        fontSize="22"
        fontWeight="800"
        style={{ fill: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}
      >
        {centerLabel}
      </text>
      {centerSub && (
        <text x={cx} y={cy + 16} textAnchor="middle" fontSize="9" style={{ fill: '#9CA3AF' }}>
          {centerSub}
        </text>
      )}
    </svg>
  );
}

// Responsive trend bar chart shared by the daily / monthly / yearly attendance
// views on the Analytics screen. Uses fluid flex layout so it fills 100% of
// its card on desktop with crisp, non-distorted labels, and scrolls cleanly
// horizontally only on narrow viewports when many bars (e.g. 30D) are shown.
export function TrendBarChart({
  data,
  valueKey = 'rate',
  labelKey = 'label',
  color = ROYAL,
  height = 190,
  barMinWidth = 30,
  suffix = '%',
  maxValue = 100,
}) {
  if (!data || data.length === 0) return <p className="text-xs text-[var(--ack-muted)] text-center py-10">No data for this range yet.</p>;
  const max = Math.max(1, Number.isFinite(maxValue) ? maxValue : 100);
  const rotate = data.length > 10;
  const minTrackWidth = data.length * Math.max(24, barMinWidth);

  return (
    <div className="w-full min-w-0 overflow-x-auto pb-1 -mx-1 px-1">
      <div className="w-full flex flex-col select-none" style={{ minWidth: rotate ? `${minTrackWidth}px` : '100%' }}>
        <div className="relative flex items-end gap-1.5 sm:gap-2 pt-6 pb-0.5" style={{ height: `${height}px` }}>
          {[0, 25, 50, 75, 100].map((pct) => (
            <div
              key={pct}
              className="absolute left-0 right-0 border-t border-[var(--ack-border)] pointer-events-none"
              style={{ bottom: `${pct}%`, opacity: pct === 0 ? 1 : 0.6 }}
            />
          ))}
          {data.map((d, i) => {
            const noData = !d.total;
            const raw = Number(d[valueKey]);
            const val = Number.isFinite(raw) ? Math.max(0, Math.min(max, raw)) : 0;
            const pct = (val / max) * 100;
            return (
              <div key={i} className="relative flex-1 min-w-[20px] h-full flex flex-col items-center justify-end z-10">
                {!noData && (
                  <span className="text-[9px] sm:text-[10px] font-semibold tabular-nums text-[var(--ack-muted)] mb-1 leading-none whitespace-nowrap">
                    {d[valueKey]}
                    {suffix}
                  </span>
                )}
                <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                  <div
                    className="w-full rounded-t-md transition-all duration-300"
                    style={{
                      height: noData ? '2px' : `${Math.max(2, pct)}%`,
                      background: color,
                      opacity: noData ? 0.16 : 1,
                    }}
                    title={noData ? `${d[labelKey]}: No records` : `${d[labelKey]}: ${d[valueKey]}${suffix}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-start gap-1.5 sm:gap-2 pt-2">
          {data.map((d, i) => (
            <div key={i} className="flex-1 min-w-[20px] flex justify-center">
              <span
                className={`text-[9px] sm:text-[10px] font-medium text-[var(--ack-muted)] whitespace-nowrap ${
                  rotate ? 'origin-top -rotate-45 mt-1 inline-block' : 'truncate'
                }`}
              >
                {d[labelKey]}
              </span>
            </div>
          ))}
        </div>
        {rotate && <div className="h-5" />}
      </div>
    </div>
  );
}
