const BLOCK_COLS: [number, number][] = [
  [-180, 232], [80, 148], [256, 148], [432, 148], [608, 148], [784, 148], [960, 160],
]
const BLOCK_ROWS: [number, number][] = [
  [-220, 260], [72, 256], [424, 150], [606, 200],
]

/** Mapa ilustrativo y referencial de la sede (sin servicios externos). */
export function CaneteMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 760"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label="Mapa referencial: la clínica está sobre la Av. Mariscal Benavides N.º 565, en San Vicente de Cañete."
    >
      <defs>
        <pattern id="landing-map-dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="#0a3a66" opacity="0.08" />
        </pattern>
        <linearGradient id="landing-map-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6eef7" />
          <stop offset="100%" stopColor="#dfe9f4" />
        </linearGradient>
      </defs>

      <rect width="800" height="760" fill="url(#landing-map-paper)" />
      <rect width="800" height="760" fill="url(#landing-map-dots)" />

      {/* Retícula urbana rotada para dar profundidad */}
      <g transform="rotate(-10 400 380)">
        <rect x="-280" y="-280" width="1600" height="1400" fill="#f2f7fc" />

        {BLOCK_ROWS.map(([y, height], rowIndex) =>
          BLOCK_COLS.map(([x, width], colIndex) => {
            const isPark = colIndex === 2 && rowIndex === 3
            const isCourtyard = colIndex === 4 && rowIndex === 1
            const base = (rowIndex + colIndex) % 2 === 0 ? '#ffffff' : '#f7fafe'
            return (
              <rect
                key={`block-${rowIndex}-${colIndex}`}
                x={x}
                y={y}
                width={width}
                height={height}
                rx="9"
                fill={isPark || isCourtyard ? '#d3e7f8' : base}
                stroke={isPark || isCourtyard ? '#a9cdea' : '#d8e4f0'}
                strokeWidth="1.3"
              />
            )
          }),
        )}

        {/* Volúmenes suaves dentro de algunas manzanas */}
        <g fill="#e8f0f8">
          <rect x="98" y="94" width="52" height="42" rx="5" />
          <rect x="162" y="132" width="46" height="62" rx="5" />
          <rect x="452" y="94" width="104" height="44" rx="5" />
          <rect x="472" y="152" width="62" height="34" rx="5" />
          <rect x="452" y="204" width="84" height="50" rx="5" />
          <rect x="100" y="450" width="50" height="44" rx="5" />
          <rect x="162" y="470" width="46" height="74" rx="5" />
          <rect x="456" y="446" width="84" height="44" rx="5" />
          <rect x="470" y="506" width="60" height="38" rx="5" />
          <rect x="802" y="96" width="54" height="44" rx="5" />
          <rect x="868" y="122" width="46" height="68" rx="5" />
          <rect x="804" y="450" width="52" height="42" rx="5" />
          <rect x="868" y="468" width="46" height="70" rx="5" />
          <rect x="628" y="448" width="44" height="38" rx="5" />
          <rect x="690" y="462" width="48" height="72" rx="5" />
          <rect x="100" y="636" width="50" height="40" rx="5" />
          <rect x="164" y="656" width="46" height="58" rx="5" />
          <rect x="628" y="636" width="46" height="44" rx="5" />
          <rect x="982" y="100" width="58" height="42" rx="5" />
          <rect x="982" y="462" width="56" height="44" rx="5" />
        </g>

        {/* Parque */}
        <path d="M262 716 C 306 694, 330 726, 400 686" fill="none" stroke="#f8fbfe" strokeWidth="11" strokeLinecap="round" />
        <g fill="#8dc0e8">
          <circle cx="288" cy="642" r="11" />
          <circle cx="320" cy="678" r="8" />
          <circle cx="366" cy="646" r="10" />
          <circle cx="380" cy="748" r="9" />
          <circle cx="302" cy="772" r="8" />
        </g>
        <g fill="#6fb0de">
          <circle cx="288" cy="642" r="5" />
          <circle cx="366" cy="646" r="4.5" />
          <circle cx="380" cy="748" r="4" />
        </g>

        {/* Patio interior */}
        <rect x="632" y="112" width="100" height="128" rx="12" fill="#cfe6f8" opacity="0.78" />
        <circle cx="662" cy="148" r="8" fill="#8ec4ea" />
        <circle cx="702" cy="190" r="6" fill="#8ec4ea" />
        <circle cx="668" cy="212" r="5" fill="#8ec4ea" />

        {/* Avenida principal */}
        <line x1="-280" y1="376" x2="1320" y2="376" stroke="#b7cde2" strokeWidth="2" strokeDasharray="16 14" />
        <text x="104" y="369" fill="#5f7d99" fontSize="11.5" fontWeight="700" letterSpacing="2.6">
          AV. MARISCAL BENAVIDES
        </text>
        <text x="806" y="369" fill="#5f7d99" fontSize="11.5" fontWeight="700" letterSpacing="2.6">
          AV. MARISCAL BENAVIDES
        </text>
      </g>

      {/* Chip de distrito */}
      <g className="landing-map-notes">
        <rect x="44" y="44" width="232" height="54" rx="14" fill="#ffffff" stroke="#d8e4f0" />
        <text x="60" y="67" fill="#0a2540" fontSize="12.5" fontWeight="700">
          San Vicente de Cañete
        </text>
        <text x="60" y="83" fill="#5d7189" fontSize="10" fontWeight="500">
          Provincia de Cañete · Lima, Perú
        </text>
      </g>

      {/* Nota de mapa referencial */}
      <g className="landing-map-notes">
        <text x="296" y="62" fill="#5f7d99" fontSize="9.5" fontWeight="700" letterSpacing="1.9">
          MAPA REFERENCIAL
        </text>
        <line x1="296" y1="73" x2="352" y2="73" stroke="#b8cbdd" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Brújula */}
      <g>
        <circle cx="712" cy="70" r="25" fill="#ffffff" fillOpacity="0.92" stroke="#d8e4f0" />
        <path d="M712 55 L719 73 L712 69 L705 73 Z" fill="#c00000" />
        <path d="M712 85 L705 67 L712 71 L719 67 Z" fill="#9cb2c7" />
        <text x="745" y="74" fill="#5f7d99" fontSize="9.5" fontWeight="700" letterSpacing="1.6">N</text>
      </g>

      {/* Etiqueta de la sede */}
      <g className="landing-map-notes">
        <rect x="324" y="274" width="238" height="52" rx="13" fill="#082a4d" opacity="0.13" />
        <rect x="322" y="270" width="238" height="52" rx="13" fill="#ffffff" stroke="#d8e4ef" />
        <text x="339" y="292" fill="#0a2540" fontSize="12.5" fontWeight="700">
          Clínica Corazón de Jesús
        </text>
        <text x="339" y="309" fill="#5d7189" fontSize="10.2" fontWeight="500">
          Av. Mariscal Benavides N.º 565
        </text>
        <path d="M433 321 H451 L442 342 Z" fill="#ffffff" />
        <path d="M433 322 L442 341 L451 322" fill="none" stroke="#d8e4ef" strokeWidth="1.2" strokeLinejoin="round" />
      </g>

      {/* Pin y ondas de pulso */}
      <g>
        <circle className="landing-pin-ring" cx="441" cy="369" r="25" fill="none" stroke="#c00000" strokeWidth="2" />
        <circle className="landing-pin-ring landing-pin-ring-delay" cx="441" cy="369" r="25" fill="none" stroke="#c00000" strokeWidth="2" />
        <circle cx="441" cy="371" r="26" fill="#082a4d" opacity="0.16" />
        <circle cx="441" cy="369" r="25" fill="#c00000" stroke="#ffffff" strokeWidth="4" />
        <path d="M441 357 V381 M429 369 H453" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" />
      </g>

      {/* Marcas de registro */}
      <g stroke="#b8cbdd" strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
        <path d="M742 560 H758 M750 552 V568" />
        <path d="M56 540 H72 M64 532 V548" />
      </g>
    </svg>
  )
}
