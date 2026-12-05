export function OrderCard() {
  return (
    <div className="order">
      <svg viewBox="0 0 64 64" aria-hidden="true" width="56" height="56">
        <rect width="64" height="64" rx="9" fill="#f3efff" />
        <g transform="rotate(18 32 32)">
          <path
            d="M12 37v-6a20 20 0 0 1 40 0v6"
            stroke="#352e51"
            strokeWidth="5"
            fill="none"
          />
          <path
            d="M15 25c5-18 29-19 34 0"
            stroke="#6b628c"
            strokeWidth="3"
            fill="none"
          />
          <rect x="8" y="33" width="12" height="16" rx="6" fill="#665b85" />
          <rect x="15" y="29" width="10" height="24" rx="5" fill="#2f2b48" />
          <rect x="44" y="33" width="12" height="16" rx="6" fill="#665b85" />
          <rect x="39" y="29" width="10" height="24" rx="5" fill="#2f2b48" />
          <path
            d="M12 38v6m40-6v6"
            stroke="#a594cd"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <div>
        <small>Заказ № 2481</small>
        <strong>Наушники Wave</strong>
        <span>Графит · 1 шт.</span>
      </div>
    </div>
  );
}
