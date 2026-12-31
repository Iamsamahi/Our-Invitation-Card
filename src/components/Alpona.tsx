interface AlponaProps {
  className?: string;
}

const PETAL_ANGLES = Array.from({length: 12}, (_, i) => i * 30);

export function Alpona({className = 'alpona'}: AlponaProps) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.7">
        {PETAL_ANGLES.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 100 100)`}>
            <path d="M100 8C112 24 112 38 100 48C88 38 88 24 100 8Z" />
            <path d="M100 57C114 68 119 81 100 91C81 81 86 68 100 57Z" />
            <circle cx="100" cy="56" r="3" />
            <path d="M76 20q10-4 12 8" />
          </g>
        ))}
        <circle cx="100" cy="100" r="38" />
        <circle cx="100" cy="100" r="32" strokeDasharray="2 5" />
        <circle cx="100" cy="100" r="82" strokeDasharray="1 7" />
      </g>
      <circle cx="100" cy="100" r="4" fill="currentColor" />
    </svg>
  );
}
