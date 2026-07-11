'use client';

type Point = { date: string; planejado: number; realizado: number };

export function ProgressChart({ data }: { data: Point[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Sem pontos para desenhar ainda.</p>;
  }

  const width = 640;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxY = Math.max(...data.flatMap((d) => [d.planejado, d.realizado]), 1);

  const x = (index: number) => pad.left + (index / Math.max(data.length - 1, 1)) * innerW;
  const y = (value: number) => pad.top + innerH - (value / maxY) * innerH;

  const toPath = (key: 'planejado' | 'realizado') =>
    data
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point[key]).toFixed(1)}`)
      .join(' ');

  const area = (key: 'planejado' | 'realizado') => {
    const line = toPath(key);
    const lastX = x(data.length - 1);
    const firstX = x(0);
    const base = pad.top + innerH;
    return `${line} L ${lastX.toFixed(1)} ${base} L ${firstX.toFixed(1)} ${base} Z`;
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-64 w-full"
      role="img"
      aria-label="Progresso acumulado planejado versus realizado"
    >
      {[0.25, 0.5, 0.75, 1].map((tick) => {
        const yy = y(maxY * tick);
        return (
          <line
            key={tick}
            x1={pad.left}
            x2={width - pad.right}
            y1={yy}
            y2={yy}
            stroke="rgba(242,237,230,0.06)"
          />
        );
      })}
      <path d={area('planejado')} fill="rgba(111,106,98,0.15)" />
      <path d={toPath('planejado')} fill="none" stroke="#6f6a62" strokeWidth="2" />
      <path d={area('realizado')} fill="rgba(196,132,58,0.18)" />
      <path d={toPath('realizado')} fill="none" stroke="#C4843A" strokeWidth="2.5" />
      <text x={pad.left} y={height - 8} fill="#9A948A" fontSize="11">
        {data[0]?.date}
      </text>
      <text x={width - pad.right} y={height - 8} fill="#9A948A" fontSize="11" textAnchor="end">
        {data[data.length - 1]?.date}
      </text>
      <text x={pad.left - 8} y={pad.top + 4} fill="#9A948A" fontSize="11" textAnchor="end">
        {Math.round(maxY)}
      </text>
      <g transform={`translate(${pad.left}, ${pad.top})`}>
        <rect width="10" height="10" fill="#6f6a62" rx="2" />
        <text x="16" y="9" fill="#9A948A" fontSize="11">
          Planejado
        </text>
        <rect x="90" width="10" height="10" fill="#C4843A" rx="2" />
        <text x="106" y="9" fill="#9A948A" fontSize="11">
          Realizado
        </text>
      </g>
    </svg>
  );
}
