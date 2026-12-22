export function OrderCard({ label }: { label: string }) {
  return (
    <div className="order">
      <svg viewBox="0 0 64 64" aria-hidden="true" width="56" height="56">
        <rect width="64" height="64" rx="9" fill="#fafafa" />
        <g transform="rotate(18 32 32)">
          <path
            d="M12 37v-6a20 20 0 0 1 40 0v6"
            stroke="#181819"
            strokeWidth="5"
            fill="none"
          />
          <path
            d="M15 25c5-18 29-19 34 0"
            stroke="#565657"
            strokeWidth="3"
            fill="none"
          />
          <rect x="8" y="33" width="12" height="16" rx="6" fill="#57575b" />
          <rect x="15" y="29" width="10" height="24" rx="5" fill="#202023" />
          <rect x="44" y="33" width="12" height="16" rx="6" fill="#57575b" />
          <rect x="39" y="29" width="10" height="24" rx="5" fill="#202023" />
          <path
            d="M12 38v6m40-6v6"
            stroke="#bcbcc1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <div>
        <small>{label}</small>
        <strong>Wave headphones</strong>
        <span>Graphite · Qty 1</span>
      </div>
    </div>
  );
}
