/** დაფის ხატულა: სამაკეტო დაფა, რეზისტორი, სადენები და ანთებული შუქდიოდი. */
const BoardIcon = () => (
  <svg viewBox="0 0 320 200" aria-hidden="true">
    <rect width="320" height="200" fill="#dfeae5" />
    <rect x="34" y="66" width="252" height="112" rx="9" fill="#fbf8ef" stroke="#c9c2ae" strokeWidth="2" /><rect x="34" y="117" width="252" height="10" fill="#e6dfcd" />
    <path d="M46 78H274" stroke="#c62f2f" strokeWidth="2.5" /><path d="M46 166H274" stroke="#2b5c9e" strokeWidth="2.5" />
    {[92, 103, 138, 149].flatMap((y) => Array.from({ length: 20 }, (_, i) => <rect key={`${y}-${i}`} x={48 + i * 11.6} y={y - 2.5} width="5" height="5" rx="1" fill="#5d5a50" />))}
    <path d="M62 78C62 34 98 34 98 92" fill="none" stroke="#c62f2f" strokeWidth="5.5" strokeLinecap="round" /><path d="M224 149C224 192 254 192 254 166" fill="none" stroke="#22262b" strokeWidth="5.5" strokeLinecap="round" />
    <path d="M98 103H198" stroke="#a9afb3" strokeWidth="3.5" /><rect x="120" y="92" width="54" height="22" rx="10" fill="#dcb987" stroke="#b18d58" /><path d="M131 92v22" stroke="#c4281f" strokeWidth="5" /><path d="M143 92v22" stroke="#7a3f98" strokeWidth="5" /><path d="M155 92v22" stroke="#6b3a1c" strokeWidth="5" />
    <circle cx="211" cy="50" r="42" fill="#ff5a3c" opacity=".16" /><circle cx="211" cy="50" r="28" fill="#ff5a3c" opacity=".2" /><path d="M203 70V103M219 70V138" stroke="#a9afb3" strokeWidth="3.5" /><path d="M194 70V48a17 17 0 0 1 34 0v22z" fill="#e2332a" /><rect x="190" y="66" width="42" height="8" rx="3" fill="#b3231f" /><path d="M202 60V48a9 9 0 0 1 6-8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".7" />
  </svg>
);
/** ლაბორატორიის ხატულა: ორი დამუხტული ბურთულა სადგამზე და მათი ველის წირები. */
const LabIcon = () => {
  const y = 84, a = 98, b = 222;
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect width="320" height="200" fill="#e3e8f1" /><rect y="166" width="320" height="34" fill="#b98a5e" /><rect y="166" width="320" height="5" fill="#d3a779" />
      <g fill="none" stroke="#5a6b86" strokeWidth="2">
        <path d={`M${a} ${y}H${b}`} />{[26, 58].flatMap((h) => [-1, 1].map((s) => <path key={h * s} d={`M${a} ${y}C${a + 26} ${y + s * h * 1.25} ${b - 26} ${y + s * h * 1.25} ${b} ${y}`} />))}
        {[a, b].flatMap((x) => { const s = x === a ? -1 : 1; return [-46, 0, 46].map((h) => <path key={`${x}${h}`} d={`M${x} ${y}Q${x + s * 50} ${y + h * 0.55} ${x + s * 84} ${y + h * 1.25}`} />); })}
      </g>
      {[[160, y], [160, y - 24.4], [160, y + 24.4], [160, y - 54.4], [160, y + 54.4]].map(([x, h]) => <path key={h} d={`M${x + 6} ${h}l-11 -6v12z`} fill="#5a6b86" />)}
      {[a, b].map((x) => <g key={x}><rect x={x - 3} y={y} width="6" height="76" fill="#f3f6f7" stroke="#aeb9bd" /><path d={`M${x - 20} 168l4 -9h32l4 9z`} fill="#2b3236" /></g>)}
      <circle cx={a} cy={y} r="24" fill="#d8261c" /><circle cx={b} cy={y} r="24" fill="#2463b5" /><path d={`M${a - 11} ${y}h22M${a} ${y - 11}v22M${b - 11} ${y}h22`} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
};

export function Home() {
  return (
    <div className="home">
      <h1>გონიერი</h1>
      <p className="lead">ააწყვეთ, გაზომეთ და თავად აღმოაჩინეთ, როგორ მუშაობს სამყარო.</p>
      <div className="doors">
        <a href="#workshop"><BoardIcon /><b>ელექტრული წრედების სახელოსნო</b><span>წრედი სამაკეტო დაფაზე ააწყვეთ, ჩართეთ და გაზომეთ.</span></a>
        <a href="#lab"><LabIcon /><b>ფიზიკის ლაბორატორია</b><span>ვირტუალურ მაგიდაზე ფიზიკის ცდები ჩაატარეთ.</span></a>
      </div>
      <a className="door-small" href="#reference"><b>ცნობარი</b><span>ფიზიკის, ელექტრონიკისა და მათემატიკის სტატიები მარტივიდან რთულისკენ</span></a>
    </div>
  );
}
