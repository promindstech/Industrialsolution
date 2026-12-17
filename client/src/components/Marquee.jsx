const ITEMS = ['ITI Trade Equipment', 'Electrician Tools', 'Solar Technician Tools', 'Diesel Mechanic Equipment', 'Welding Tools', 'Fitter Workshop Machines', 'Surveying Instruments', 'Refrigeration Training', 'Lab Setup & Support'];

export default function Marquee() {
  const row = (hidden) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined}>
      {ITEMS.map((t) => <li key={t}>{t}</li>)}
    </ul>
  );
  return (
    <div className="marquee" role="presentation">
      <div className="marquee__track">{row(false)}{row(true)}</div>
    </div>
  );
}
