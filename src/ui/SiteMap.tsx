import { useState } from 'react';
import { routes as ways } from '../content/divisions';
import { usePhone } from './device';

type Place = 'gate' | 'book' | 'physics' | 'electronics' | 'maths' | 'shop' | 'lab' | 'projects';
const spots: Record<Place, { x: number; y: number; name: string; href: string }> = { gate: { x: 450, y: 560, name: 'შესასვლელი', href: '#home' }, book: { x: 285, y: 345, name: 'ცნობარი', href: '#reference' }, electronics: { x: 136, y: 150, name: 'ელექტრონიკა', href: '#reference/electronics' }, physics: { x: 95, y: 350, name: 'ფიზიკა', href: '#reference/physics' }, maths: { x: 130, y: 535, name: 'მათემატიკა', href: '#reference/maths' }, shop: { x: 470, y: 135, name: 'სახელოსნო', href: '#workshop' }, lab: { x: 690, y: 330, name: 'ლაბორატორია', href: '#lab' }, projects: { x: 690, y: 130, name: 'პროექტები', href: '#projects' } };
const roads = { gateBook: 'M450 545C430 470 350 480 300 375', gateShop: 'M450 545C520 440 390 330 468 170', gateLab: 'M450 545C500 450 590 480 680 370', gateProjects: 'M450 545C560 470 520 260 660 165', shopProjects: 'M515 130C560 100 600 150 645 130', bookShop: 'M300 315C320 220 370 220 445 155', bookLab: 'M320 340C430 280 550 380 655 330', bookElectronics: 'M270 315C250 240 190 250 142 180', bookPhysics: 'M250 345C205 330 175 370 128 350', bookMaths: 'M270 370C255 450 190 440 148 510', electronicsShop: 'M165 135C250 80 350 170 430 128' };
type Road = keyof typeof roads;
interface Step { at: Place; text: string; /** ტელეფონზე ძებნა მხოლოდ სტატიებს აჩვენებს. */ small?: string; link?: [href: string, text: string] }
const way = ways[0], first: [string, string] = [`#reference/${way.id}`, way.name];
const routes: { name: string; roads: Road[]; steps: Step[] }[] = [
  { name: 'პირველად ვარ აქ', roads: ['gateBook', 'bookPhysics', 'bookLab'], steps: [
    { at: 'book', text: 'ცნობარში სასწავლო გზა აირჩიეთ. მასზე სტატიები ისეა დალაგებული, რომ ყოველი შემდეგი წინა სტატიებში ახსნილ მასალას ეყრდნობა.', link: first },
    { at: 'physics', text: 'კითხვისას სტატიაში ჩასმული ცდა ან წრედი იქვე გამოსცადეთ: მისი პარამეტრი შეცვალეთ და დააკვირდით, შედეგი როგორ იცვლება.' },
    { at: 'lab', text: 'თუ ცდა მოგეწონათ, მის ქვემოთ ღილაკს „ლაბორატორიაში გახსნა“ დააჭირეთ და იგივე ცდა იქ სრულად ჩაატარეთ.' },
    { at: 'book', text: 'ბოლოს სტატიას დაუბრუნდით და კითხვებს უპასუხეთ, რომლებიც გიჩვენებთ, მასალა რამდენად კარგად გაიგეთ. წაკითხული სტატია სიაში მოინიშნება.' }] },
  { name: 'კონკრეტულ თემას ვეძებ', roads: ['gateBook', 'bookPhysics', 'bookElectronics', 'bookMaths'], steps: [
    { at: 'book', text: 'ცნობარის საძიებო ველში სიტყვა აკრიფეთ, მაგალითად „კონდენსატორი“. შედეგებში სტატიას, მზა წრედს, კომპონენტსა და ცდას ერთად ნახავთ.', small: 'ცნობარის საძიებო ველში სიტყვა აკრიფეთ, მაგალითად „კონდენსატორი“, და სიიდან სტატია აირჩიეთ.', link: ['#reference', 'ცნობარი'] },
    { at: 'physics', text: 'თუ ბუნების მოვლენა გაინტერესებთ, ფიზიკის განყოფილება გახსენით, რომელშიც ელექტრობასა და მაგნეტიზმს გაეცნობით.', link: ['#reference/physics', 'ფიზიკა'] },
    { at: 'electronics', text: 'თუ კომპონენტი, წრედი ან ხელსაწყო გაინტერესებთ, ელექტრონიკის განყოფილება გახსენით, რომელიც ანალოგურ და ციფრულ ელექტრონიკას მოიცავს.', link: ['#reference/electronics', 'ელექტრონიკა'] },
    { at: 'maths', text: 'თუ ფორმულის გაგება გჭირდებათ, მათემატიკის განყოფილება გახსენით, რომელიც ალგებრით იწყება და ალბათობით მთავრდება.', link: ['#reference/maths', 'მათემატიკა'] }] },
  { name: 'ცდის ჩატარება მინდა', roads: ['gateLab', 'bookLab', 'bookPhysics'], steps: [
    { at: 'lab', text: 'ლაბორატორიაში შედით, ღილაკს „მზა ცდები“ დააჭირეთ და სიიდან ის ცდა აირჩიეთ, რომელიც გაინტერესებთ. ცდა საძიებო ველითაც შეგიძლიათ მოძებნოთ.', link: ['#lab', 'ლაბორატორია'] },
    { at: 'lab', text: 'ცდის ყოველ ნაბიჯს რობოტი ხუთკუნჭულა აგიხსნით. თუ რამე გაუგებარი დარჩა, მას დააჭირეთ და კითხვა დაუსვით.' },
    { at: 'lab', text: 'ყოველი გაზომვის შედეგი რვეულში ჩაწერეთ. მონაცემებით გრაფიკი თავისით აიგება, რომლის მიხედვითაც ფიზიკის კანონს თავად აღმოაჩენთ.' },
    { at: 'physics', text: 'როდესაც ცდას დაასრულებთ, შესაბამისი სტატია გახსენით, რომელიც მიღებული შედეგის მიზეზს დაწვრილებით განმარტავს.' }] },
  { name: 'წრედის აწყობა მინდა', roads: ['gateShop', 'electronicsShop'], steps: [
    { at: 'shop', text: 'სახელოსნოში შედით, სადაც სამაკეტო დაფა, ელექტრონული კომპონენტები და საზომი ხელსაწყოები დაგხვდებათ. მზა წრედი საძიებო ველით მოძებნეთ.', link: ['#workshop', 'სახელოსნო'] },
    { at: 'shop', text: 'საკუთარი წრედისთვის კვების წყარო და კომპონენტები დაფაზე მოათავსეთ, სადენებით შეაერთეთ და წრედი ჩართეთ.' },
    { at: 'shop', text: 'ძაბვა და დენი მულტიმეტრით გაზომეთ. შეცდომის ნუ შეგეშინდებათ, რადგან დამწვარ შუქდიოდს აქ ერთი დაჭერით შეცვლით.' },
    { at: 'electronics', text: 'თუ კომპონენტის აგებულება დაგაინტერესებთ, ის მონიშნეთ და ღილაკს „მუშაობის პრინციპი“ დააჭირეთ, რის შემდეგაც შესაბამისი სტატია გაიხსნება.', link: ['#reference/workshop', 'სახელოსნოს სახელმძღვანელო'] }] },
  { name: 'მოწყობილობის შექმნა მინდა', roads: ['gateBook', 'bookElectronics', 'gateProjects', 'shopProjects'], steps: [
    { at: 'electronics', text: 'თუ არდუინოს ჯერ არ იცნობთ, მიკროკონტროლერების სტატიებით დაიწყეთ, რომლებიც პირველი შუქდიოდიდან სენსორებამდე მიგიყვანთ.', link: ['#reference/microcontrollers', 'მიკროკონტროლერები'] },
    { at: 'projects', text: 'პროექტების ოთახი გახსენით. მოქმედი მოწყობილობა მაგიდაზე დგას, მის ყოველ ნაწილსა და სადენს კი ხელით გადაადგილებთ.', link: ['#projects', 'პროექტები'] },
    { at: 'projects', text: 'ღილაკით „თავიდან აწყობა“ მოწყობილობა დაშალეთ და ხუთკუნჭულასთან ერთად ნაბიჯ-ნაბიჯ ააწყვეთ. გამოთვლასა და პროგრამას ღილაკი „როგორ მუშაობს?“ ხსნის. თუ მოძრავი მექანიზმები გაინტერესებთ, რობოტიკის ოთახში მექანიკური მკლავი გელოდებათ.', link: ['#robotics', 'რობოტიკა'] },
    { at: 'shop', text: 'ბოლოს მთელი წრედი სახელოსნოში გახსენით და საკუთარი სურვილისამებრ გააუმჯობესეთ.' }] },
  { name: 'ელექტრონიკის სწავლა მინდა', roads: ['gateBook', 'bookElectronics', 'electronicsShop'], steps: [
    { at: 'book', text: 'თუ ელექტრობის საფუძვლებს ჯერ არ იცნობთ, ამ სასწავლო გზით დაიწყეთ, რომელიც ტრანზისტორამდე მიგიყვანთ.', link: first },
    { at: 'electronics', text: 'ანალოგური ელექტრონიკიდან დიოდს, ტრანზისტორსა და გამაძლიერებელს გაიცნობთ.', link: ['#reference/analog', 'ანალოგური ელექტრონიკა'] },
    { at: 'electronics', text: 'შემდეგ ციფრულ ელექტრონიკაზე გადადით, სადაც ლოგიკური ელემენტიდან პროცესორამდე მიხვალთ.', link: ['#reference/digital', 'ციფრული ელექტრონიკა'] },
    { at: 'shop', text: 'სტატიის წრედი ღილაკით „სახელოსნოში გახსნა“ დაფაზე გადაიტანეთ და თქვენი სურვილისამებრ შეცვალეთ.' }] },
  { name: 'ფორმულები მიჭირს', roads: ['gateBook', 'bookMaths'], steps: [
    { at: 'maths', text: 'მათემატიკის განყოფილება გახსენით, სადაც სკოლის ის თემებია თავმოყრილი, რომლებიც ფიზიკისა და ელექტრონიკის შესასწავლად გჭირდებათ.', link: ['#reference/maths', 'მათემატიკა'] },
    { at: 'maths', text: 'ყოველ სტატიაში სავარჯიშო თამაშია, რომელიც ახალ ამოცანებს იმდენჯერ მოგცემთ, რამდენჯერაც მოისურვებთ.' },
    { at: 'book', text: 'შემდეგ იმ სტატიას დაუბრუნდით, რომლის ფორმულაც გაგიჭირდათ. ახლა მას გაცილებით იოლად გაიგებთ.', link: ['#reference', 'ცნობარი'] }] },
];
const art: Record<Place, React.ReactNode> = {
  gate: <><path d="M-34 34V-10a34 34 0 0 1 68 0v44z" fill="#d8c08a" stroke="#6b5226" strokeWidth="4" /><path d="M-19 34V-6a19 19 0 0 1 38 0v40z" fill="#6b5226" /></>,
  book: <><path d="M0-22C-18-36-44-34-58-28v58c14-6 40-8 58 6 18-14 44-12 58-6v-58c-14-6-40-8-58 6z" fill="#fff" stroke="#0b6b4f" strokeWidth="5" strokeLinejoin="round" /><path d="M0-22v58M-46-12q18-4 34 4M-46 4q18-4 34 4M46-12q-18-4-34 4M46 4q-18-4-34 4" fill="none" stroke="#0b6b4f" strokeWidth="3" /></>,
  physics: <><circle r="7" fill="#1d7f8c" /><g fill="none" stroke="#1d7f8c" strokeWidth="4"><ellipse rx="36" ry="14" /><ellipse rx="36" ry="14" transform="rotate(60)" /><ellipse rx="36" ry="14" transform="rotate(-60)" /></g></>,
  electronics: <><path d="M-20-22v-12M0-22v-12M20-22v-12M-20 22v12M0 22v12M20 22v12" stroke="#8a6200" strokeWidth="5" strokeLinecap="round" /><rect x="-36" y="-22" width="72" height="44" rx="6" fill="#fff" stroke="#8a6200" strokeWidth="5" /><path d="M-36-7a7 7 0 0 1 0 14" fill="none" stroke="#8a6200" strokeWidth="4" /><path d="M-10 0h8l4-8 6 16 5-8h9" fill="none" stroke="#8a6200" strokeWidth="3.5" strokeLinejoin="round" /></>,
  maths: <><rect x="-34" y="-28" width="68" height="56" rx="8" fill="#fff" stroke="#6a4a8c" strokeWidth="5" /><path d="M-22 14L-6-14L12 14zM18-12v14M11-5h14" fill="none" stroke="#6a4a8c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>,
  shop: <><path d="M-60 34V-12L0-44l60 32v46z" fill="#fff" stroke="#c2571a" strokeWidth="5" strokeLinejoin="round" /><path d="M-40 12h22l5-10 9 20 9-20 9 20 5-10h21" fill="none" stroke="#c2571a" strokeWidth="4" strokeLinejoin="round" /></>,
  projects: <><rect x="-34" y="2" width="68" height="32" rx="5" fill="#fff" stroke="#8c3f1f" strokeWidth="5" /><path d="M-18 2v-9M18 2v-9M-34 18h-9M34 18h9" stroke="#8c3f1f" strokeWidth="5" strokeLinecap="round" /><path d="M0 2V-26" stroke="#2f7a3c" strokeWidth="5" strokeLinecap="round" /><path d="M0-10C-16-10-28-18-30-34-12-34-2-26 0-10zM0-20C2-36 14-46 32-46 32-30 20-20 0-20z" fill="#8fce78" stroke="#2f7a3c" strokeWidth="3.5" strokeLinejoin="round" /></>,
  lab: <><path d="M-60 34V-12L0-44l60 32v46z" fill="#fff" stroke="#2463b5" strokeWidth="5" strokeLinejoin="round" /><path d="M-9-14v14l-18 24h54L9 0v-14M-13-14h26" fill="#cfe0ef" stroke="#2463b5" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>,
};
const near = { gate: [0, 58], book: [0, 66], physics: [0, 60], electronics: [0, 62], maths: [0, 58], shop: [0, 62], lab: [0, 62], projects: [0, 58] } as const;

/** საიტის რუკა: აირჩევ, რა გინდა, და რუკაზე შესაბამისი გზა ინთება. */
export function SiteMap() {
  const phone = usePhone(), [n, setN] = useState(0), r = routes[n], stops = (p: Place) => r.steps.flatMap((s, i) => (s.at === p ? [i + 1] : []));
  return (
    <div className="sitemap">
      <h1>საიტის რუკა</h1><p className="lead">ქვემოთ აირჩიეთ, რისი გაკეთება გინდათ, და რუკა შესაბამის გზას გაჩვენებთ.</p>
      <div className="routes" role="group" aria-label="გზა">{routes.map((x, i) => <button key={x.name} aria-pressed={i === n} onClick={() => setN(i)}>{x.name}</button>)}</div>
      <div className="mapbox">
        <svg viewBox="0 0 820 640" role="img" aria-label={`რუკა: ${r.name}`}>
          <path d="M14 26L212 12 410 28 608 12 806 26V618L608 628 410 614 212 628 14 618z" fill="#f8efd6" stroke="#c9b27c" strokeWidth="4" strokeLinejoin="round" /><path d="M212 12v616M410 28v586M608 12v616" stroke="#e6d6a8" strokeWidth="3" />
          <g fill="#a9c4a2">{[[300, 82], [334, 104], [290, 600], [570, 590], [560, 240], [600, 215], [380, 440], [46, 470]].map(([x, y]) => <path key={x} d={`M${x} ${y}l16-30 16 30z`} />)}</g>
          <g transform="translate(738 548)" stroke="#8a6d3b" fill="none" strokeWidth="3"><circle r="34" fill="#fbf5e3" /><path d="M0-26l8 26-8 26-8-26z" fill="#8a6d3b" /><path d="M0-26l8 26h-16z" fill="#b3231f" stroke="none" /></g>
          {(Object.keys(roads) as Road[]).map((k) => <path key={k} d={roads[k]} fill="none" stroke="#d3bd86" strokeWidth="9" strokeLinecap="round" />)}
          {r.roads.map((k) => <path key={`${n}${k}`} className="go" d={roads[k]} />)}
          {(Object.keys(spots) as Place[]).map((k) => { const s = spots[k], list = stops(k); return <a key={k} href={s.href} data-on={r.roads.some((x) => x.toLowerCase().includes(k)) || k === 'gate' || undefined}><g transform={`translate(${s.x} ${s.y})`}>{art[k]}<text x={near[k][0]} y={near[k][1]}>{s.name}</text>{list.map((v, i) => <g key={v} className="stop" transform={`translate(${(i - (list.length - 1) / 2) * 36} -60)`}><circle r="16" /><text y="6.5">{v}</text></g>)}</g></a>; })}
        </svg>
        <ol className="route">{r.steps.map((s, i) => <li key={`${n}${i}`}><p>{(phone && s.small) || s.text}</p>{s.link && !(phone && ['#lab', '#workshop'].includes(s.link[0])) && <a className="button" href={s.link[0]}>{s.link[1]}</a>}</li>)}{phone && r.steps.some((s) => s.at === 'lab' || s.at === 'shop') && <li className="big"><p>სახელოსნო და ლაბორატორია ლეპტოპზე ან ტაბლეტზე იხსნება.</p></li>}</ol>
      </div>
    </div>
  );
}
