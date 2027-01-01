import { useEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { usePhone } from './device';
import { LabDoor, ProjectsDoor, WorkshopDoor } from './Doors';

/** სახელოსნოს ოთახი, რომელიც კარს მიღმა ჩანს: მაგიდა სამაკეტო დაფით, ოსცილოსკოპი და ნათურა. */
const WorkshopRoom = () => (
  <svg viewBox="0 0 250 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="250" height="400" fill="#f6dfb4" /><path d="M125 0L20 190H230z" fill="#fff6dc" opacity=".8" /><rect y="318" width="250" height="82" fill="#a87a52" />
    <path d="M125 0v44" stroke="#3a4146" strokeWidth="3" /><path d="M96 74q29-52 58 0z" fill="#0b6b4f" /><circle cx="125" cy="76" r="11" fill="#fff3b8" />
    <rect x="22" y="128" width="206" height="7" fill="#8a5f3c" />{[['#c62f2f', 34], ['#2b5c9e', 62], ['#d9822b', 90], ['#0b6b4f', 118], ['#6a4a8c', 146]].map(([c, x]) => <g key={x}><rect x={x} y="104" width="22" height="24" rx="3" fill={c as string} /><rect x={+x + 5} y="112" width="12" height="7" fill="#fff" opacity=".85" /></g>)}<circle cx="198" cy="115" r="13" fill="none" stroke="#22262b" strokeWidth="6" />
    <rect x="28" y="184" width="88" height="66" rx="6" fill="#3d4a52" /><rect x="35" y="191" width="56" height="44" rx="3" fill="#0f1d18" /><path d="M38 213q6-26 12.5 0t12.5 0 12.5 0 12.5 0" fill="none" stroke="#5ff0a8" strokeWidth="2.5" /><circle cx="103" cy="200" r="5" fill="#cdd6d2" /><circle cx="103" cy="217" r="5" fill="#cdd6d2" />
    <rect x="8" y="250" width="234" height="13" fill="#c48f5e" /><path d="M24 263v112M226 263v112" stroke="#8a5f3c" strokeWidth="11" />
    <path d="M128 250l12-30h84l-8 30z" fill="#fbf8ef" stroke="#c9c2ae" strokeWidth="1.5" /><path d="M136 236h82" stroke="#d5ccb4" strokeWidth="4" />
    <path d="M150 228c0-30 26-30 26 8" fill="none" stroke="#c62f2f" strokeWidth="3.5" /><circle cx="198" cy="196" r="25" fill="#ff5a3c" opacity=".25" className="blink" /><path d="M194 208v24M202 208v24" stroke="#8d969b" strokeWidth="2.5" /><path d="M188 210v-13a10 10 0 0 1 20 0v13z" fill="#e2332a" />
  </svg>
);
/** ლაბორატორიის ოთახი: დამუხტული ბურთულები ძალწირებით და ხუთკუნჭულა, რომელიც სტუმარს ელოდება. */
const LabRoom = () => (
  <svg viewBox="0 0 250 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="250" height="400" fill="#cfe0ef" /><path d="M125 0L10 200H240z" fill="#f3f9ff" opacity=".85" /><rect y="318" width="250" height="82" fill="#8c98a8" />
    <rect x="30" y="26" width="190" height="84" rx="4" fill="#1f5a49" stroke="#a87a52" strokeWidth="6" /><g fill="none" stroke="#e9f3ee" strokeWidth="2.5" strokeLinecap="round"><path d="M48 88V44M48 88h62M50 84q30-6 54-38" /><circle cx="170" cy="68" r="8" /><ellipse cx="170" cy="68" rx="32" ry="12" /><ellipse cx="170" cy="68" rx="32" ry="12" transform="rotate(60 170 68)" /><ellipse cx="170" cy="68" rx="32" ry="12" transform="rotate(-60 170 68)" /></g>
    <g transform="translate(46 0)"><g fill="none" stroke="#5a6b86" strokeWidth="1.6">{[0, 24, 52].flatMap((h) => [-1, 1].map((s) => <path key={h * s + s} d={`M62 180C82 ${180 + s * h * 1.2} 128 ${180 + s * h * 1.2} 148 180`} />))}</g>
    <path d="M62 180v70M148 180v70" stroke="#f3f6f7" strokeWidth="5" /><circle cx="62" cy="180" r="15" fill="#d8261c" /><circle cx="148" cy="180" r="15" fill="#2463b5" /><path d="M55 180h14M62 173v14M141 180h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <rect x="8" y="250" width="190" height="13" fill="#e8ecee" /><path d="M24 263v112M182 263v112" stroke="#9aa6b1" strokeWidth="10" /></g>
    <g transform="translate(-166 0)"><g className="hello"><path d="M206 252v-13" stroke="#8b979c" strokeWidth="3" /><circle cx="206" cy="236" r="4" fill="#d9a53a" /><rect x="180" y="252" width="52" height="42" rx="20" fill="#f7faf9" stroke="#b9c6c1" strokeWidth="2" /><rect x="187" y="261" width="38" height="24" rx="12" fill="#12303a" /><path d="M196 274q3-5 6 0M210 274q3-5 6 0" fill="none" stroke="#7ff0de" strokeWidth="2.5" strokeLinecap="round" /><circle cx="206" cy="314" r="18" fill="#0f8a63" /><circle cx="206" cy="312" r="5" fill="#ffd76a" /><path className="wave" d="M224 306q16-6 14-26" fill="none" stroke="#f7faf9" strokeWidth="7" strokeLinecap="round" /></g></g>
  </svg>
);

/** სათაურის ქვეშ მდგომი წინადადება იმ ნივთს აღწერს, რომელსაც კურსორით ან კლავიატურით ვუახლოვდებით. */
const welcome = 'აქ წრედს თავად ააწყობთ, ცდას ჩაატარებთ და გაიგებთ, სამყარო როგორ მუშაობს.';
const hints = {
  workshop: 'წრედი სამაკეტო დაფაზე ააწყვეთ, ჩართეთ და ხელსაწყოებით გაზომეთ.',
  lab: 'ვირტუალურ მაგიდაზე ის ცდები ჩაატარეთ, რომლებიც ფიზიკის კანონებს გვიჩვენებს.',
  projects: 'სარწყავი სისტემა და სხვა სრული მოწყობილობები ნაბიჯ-ნაბიჯ ააწყვეთ.',
  reference: 'ფიზიკის, ელექტრონიკისა და მათემატიკის სტატიები მარტივიდან რთულისკენ წაიკითხეთ.',
  map: 'აირჩიეთ, რისი გაკეთება გინდათ, და რუკა შესაბამის გზას გაჩვენებთ.',
};
type Tell = (to: keyof typeof hints) => { onPointerEnter: (e: PointerEvent) => void; onPointerLeave: () => void; onFocus: (e: FocusEvent) => void; onBlur: () => void };

/** კარი: შეხებისას შეიღება, დაჭერისას ბოლომდე იხსნება და შესაბამის განყოფილებაში შევდივართ. */
function Door({ to, side, badge, tell, room, leaf, enter, open }: { to: keyof typeof hints; side: 'left' | 'right'; badge?: ReactNode; tell: Tell; room: ReactNode; leaf: ReactNode; enter: (e: MouseEvent<HTMLAnchorElement>, to: string) => void; open: boolean }) {
  return (
    <a className="door" data-side={side} data-open={open || undefined} href={`#${to}`} onClick={(e) => enter(e, to)} {...tell(to)}>
      <span className="portal">
        <span className="room">{room}</span>
        <span className="leaf">{leaf}<i /><i /><i /></span>
      </span>
      <span className="spill" aria-hidden="true" />
      {badge && <span className="doortext">{badge}</span>}
    </a>
  );
}
/** კარს მიღმა სათბურია. */
const GardenRoom = () => (<svg viewBox="0 0 250 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="250" height="400" fill="#dcefe0" /><path d="M125 0L10 210H240z" fill="#fbfff2" opacity=".85" /><rect y="318" width="250" height="82" fill="#a88256" /><path d="M0 120H250M125 0V318M60 0V120M190 0V120" stroke="#fff" strokeWidth="5" opacity=".8" /><rect x="8" y="250" width="234" height="13" fill="#c48f5e" /><path d="M24 263v112M226 263v112" stroke="#8a5f3c" strokeWidth="11" /><path d="M30 210h120l-8 40H38z" fill="#b5653a" />{[58, 92, 124].map((x) => <g key={x} stroke="#2f7a3c" strokeWidth="4" strokeLinecap="round"><path d={`M${x} 210v-44`} /><path d={`M${x} 186q-18-2-20-18q18 0 20 18zM${x} 176q4-18 20-18q0 18-20 18z`} fill="#6db85a" strokeWidth="2" /></g>)}<rect x="168" y="196" width="60" height="54" rx="4" fill="#bfe3f5" stroke="#6aa5c4" strokeWidth="3" /><rect x="171" y="214" width="54" height="33" fill="#5aa7dc" /></svg>);
const lines = [86, 94, 70, 90, 78, 94, 60];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** საწყისი გვერდი დერეფანია: სამი კარი, მაგიდაზე დადებული წიგნი და კედელზე ჩამოკიდებული რუკა. */
export function Home() {
  const phone = usePhone(), hall = useRef<HTMLDivElement>(null), [going, setGoing] = useState(''), [hint, setHint] = useState<keyof typeof hints>(), timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const enter = (e: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (going) { e.preventDefault(); return; } if (e.metaKey || e.ctrlKey || e.shiftKey || reduced() || (phone && to !== 'reference' && to !== 'projects')) return; e.preventDefault();
    const h = hall.current!, a = h.getBoundingClientRect(), b = (e.currentTarget.querySelector('.portal,.book') ?? e.currentTarget).getBoundingClientRect(); h.style.transformOrigin = `${b.left + b.width / 2 - a.left}px ${b.top + b.height * 0.55 - a.top}px`;
    setGoing(to); timer.current = window.setTimeout(() => { location.hash = to; }, 1050);
  };
  // თითით შეხებისას გვერდი მაშინვე იცვლება, ამიტომ წინადადებას მხოლოდ მაუსი და კლავიატურა ცვლის
  const tell: Tell = (to) => ({ onPointerEnter: (e) => { if (e.pointerType === 'mouse') setHint(to); }, onPointerLeave: () => setHint(undefined), onFocus: (e) => { if (e.currentTarget.matches(':focus-visible')) setHint(to); }, onBlur: () => setHint(undefined) });
  const big = <em>ლეპტოპზე ან ტაბლეტზე</em>;
  return (
    <div className="hallbox">
      <div className="hall three" ref={hall} data-going={going || undefined}>
        <div className="halltop"><h1>გონიერი</h1><p key={hint} data-hint={hint}>{hint ? hints[hint] : welcome}</p></div>
        <Door to="workshop" side="left"  badge={phone && big} tell={tell} room={<WorkshopRoom />} leaf={<WorkshopDoor />} enter={enter} open={going === 'workshop'} />
        <div className="middle">
          <a className="wallmap" href="#map" {...tell('map')}><svg viewBox="0 0 220 140" aria-hidden="true"><path d="M4 10l53-6 53 8 53-8 53 6v122l-53-6-53 8-53-8-53 6z" fill="#f6ebcf" stroke="#c9b27c" strokeWidth="2" /><path d="M57 4v122M110 12v122M163 4v122" stroke="#dcc894" strokeWidth="2" /><path d="M30 112C40 70 66 96 82 66S130 40 142 74s34 22 46-32" fill="none" stroke="#b3231f" strokeWidth="4" strokeDasharray="9 8" strokeLinecap="round" /><circle cx="30" cy="113" r="7" fill="#0b6b4f" /><path d="M181 32l14 14M195 32l-14 14" stroke="#b3231f" strokeWidth="5" strokeLinecap="round" /><path d="M66 38l10-16 10 16z" fill="#7fa58f" /><circle cx="132" cy="106" r="11" fill="none" stroke="#8a6d3b" strokeWidth="2.5" /><path d="M132 97l4 9-4 9-4-9z" fill="#8a6d3b" /></svg><b>საიტის რუკა</b><span>საიდან დავიწყოთ?</span></a>
        </div>
        <Door to="projects" side="left" tell={tell} room={<GardenRoom />} leaf={<ProjectsDoor />} enter={enter} open={going === 'projects'} />
        <div className="middle">
          <a className="lectern" href="#reference" data-open={going === 'reference' || undefined} onClick={(e) => enter(e, 'reference')} {...tell('reference')}>
            <span className="book" aria-hidden="true"><i className="back" /><i className="sheets"><span className="page">{lines.map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}<svg viewBox="0 0 100 44"><path d="M4 22h20l4-9 7 18 7-18 7 18 7-18 4 9h36" fill="none" stroke="#17231f" strokeWidth="2.5" strokeLinejoin="round" /></svg></span></i><i className="cover"><span>ცნობარი</span><svg viewBox="0 0 100 100"><g fill="none" stroke="#f1d58a" strokeWidth="3.5"><circle cx="50" cy="50" r="7" fill="#f1d58a" /><ellipse cx="50" cy="50" rx="42" ry="16" /><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(60 50 50)" /><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(-60 50 50)" /></g></svg><small>გონიერი</small></i></span>
            <span className="desk" aria-hidden="true" />
          </a>
        </div>
        <Door to="lab" side="right"  badge={phone && big} tell={tell} room={<LabRoom />} leaf={<LabDoor />} enter={enter} open={going === 'lab'} />
      </div>
    </div>
  );
}
