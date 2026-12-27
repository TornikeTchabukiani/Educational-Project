import { useState } from 'react';
import { chapters } from '../content/chapters';
import { titles } from '../content/titles';
import { usePhone } from './device';

type Place = 'gate' | 'book' | 'maths' | 'shop' | 'lab';
const spots: Record<Place, { x: number; y: number; name: string; href: string }> = { gate: { x: 430, y: 560, name: 'შესასვლელი', href: '#home' }, book: { x: 170, y: 330, name: 'ცნობარი', href: '#reference' }, maths: { x: 120, y: 540, name: 'მათემატიკა', href: '#reference/maths' }, shop: { x: 420, y: 130, name: 'სახელოსნო', href: '#workshop' }, lab: { x: 680, y: 330, name: 'ლაბორატორია', href: '#lab' } };
const roads = { gateBook: 'M430 545C400 440 300 470 190 350', gateShop: 'M430 545C500 440 350 330 420 165', gateLab: 'M430 545C480 450 580 480 670 370', bookShop: 'M190 300C210 210 300 210 395 150', bookLab: 'M205 330C340 270 520 380 645 330', bookMaths: 'M165 360C110 420 170 470 125 515' };
type Road = keyof typeof roads;
interface Step { at: Place; text: string; link?: [href: string, text: string] }
const start = chapters[0].pages[0], first: [string, string] = [`#reference/${start.id}`, titles[start.id] ?? start.title];
const routes: { name: string; roads: Road[]; steps: Step[] }[] = [
  { name: 'პირველად ვარ აქ', roads: ['gateBook', 'bookLab'], steps: [
    { at: 'book', text: 'ცნობარის პირველი სტატიიდან დაიწყეთ, რადგან სტატიები ისეა დალაგებული, რომ ყოველი შემდეგი წინა სტატიებში ახსნილ მასალას ეყრდნობა.', link: first },
    { at: 'book', text: 'კითხვისას სტატიაში ჩასმული ცდა ან წრედი იქვე გამოსცადეთ: მისი პარამეტრი შეცვალეთ და დააკვირდით, შედეგი როგორ იცვლება.' },
    { at: 'lab', text: 'თუ ცდა მოგეწონათ, მის ქვემოთ ღილაკს „ლაბორატორიაში გახსნა“ დააჭირეთ და იგივე ცდა იქ სრულად ჩაატარეთ.' },
    { at: 'book', text: 'ბოლოს სტატიას დაუბრუნდით და კითხვებს უპასუხეთ, რომლებიც გიჩვენებთ, მასალა რამდენად კარგად გაიგეთ.' }] },
  { name: 'ცდის ჩატარება მინდა', roads: ['gateLab', 'bookLab'], steps: [
    { at: 'lab', text: 'ლაბორატორიაში შედით, ღილაკს „მზა ცდები“ დააჭირეთ და სიიდან ის ცდა აირჩიეთ, რომელიც გაინტერესებთ.', link: ['#lab', 'ლაბორატორია'] },
    { at: 'lab', text: 'ცდის ყოველ ნაბიჯს რობოტი ხუთკუნჭულა აგიხსნით. თუ რამე გაუგებარი დარჩა, მას დააჭირეთ და კითხვა დაუსვით.' },
    { at: 'lab', text: 'ყოველი გაზომვის შედეგი რვეულში ჩაწერეთ. მონაცემებით გრაფიკი თავისით აიგება, რომლის მიხედვითაც ფიზიკის კანონს თავად აღმოაჩენთ.' },
    { at: 'book', text: 'როდესაც ცდას დაასრულებთ, შესაბამისი სტატია გახსენით, რომელიც მიღებული შედეგის მიზეზს დაწვრილებით განმარტავს.' }] },
  { name: 'წრედის აწყობა მინდა', roads: ['gateShop', 'bookShop'], steps: [
    { at: 'shop', text: 'სახელოსნოში შედით, სადაც სამაკეტო დაფა, ელექტრონული კომპონენტები და საზომი ხელსაწყოები დაგხვდებათ.', link: ['#workshop', 'სახელოსნო'] },
    { at: 'shop', text: 'კვების წყარო და კომპონენტები დაფაზე მოათავსეთ, სადენებით შეაერთეთ და წრედი ჩართეთ.' },
    { at: 'shop', text: 'ძაბვა და დენი მულტიმეტრით გაზომეთ. შეცდომის ნუ შეგეშინდებათ, რადგან დამწვარ შუქდიოდს აქ ერთი დაჭერით შეცვლით.' },
    { at: 'book', text: 'თუ კომპონენტის აგებულება დაგაინტერესებთ, ის მონიშნეთ და ღილაკს „მუშაობის პრინციპი“ დააჭირეთ, რის შემდეგაც შესაბამისი სტატია გაიხსნება.', link: ['#reference/workshop', 'სახელოსნოს სახელმძღვანელო'] }] },
  { name: 'ფორმულები მიჭირს', roads: ['gateBook', 'bookMaths'], steps: [
    { at: 'maths', text: 'მათემატიკის განყოფილება გახსენით, სადაც სკოლის ის თემებია თავმოყრილი, რომლებიც ფიზიკის შესასწავლად გჭირდებათ.', link: ['#reference/maths', 'მათემატიკა'] },
    { at: 'maths', text: 'ყოველ სტატიაში სავარჯიშო თამაშია, რომელიც ახალ ამოცანებს იმდენჯერ მოგცემთ, რამდენჯერაც მოისურვებთ.' },
    { at: 'book', text: 'შემდეგ ფიზიკის იმ სტატიას დაუბრუნდით, რომლის ფორმულაც გაგიჭირდათ. ახლა მას გაცილებით იოლად გაიგებთ.', link: ['#reference', 'ფიზიკა და ელექტრონიკა'] }] },
];
const art: Record<Place, React.ReactNode> = {
  gate: <><path d="M-34 34V-10a34 34 0 0 1 68 0v44z" fill="#d8c08a" stroke="#6b5226" strokeWidth="4" /><path d="M-19 34V-6a19 19 0 0 1 38 0v40z" fill="#6b5226" /></>,
  book: <><path d="M0-22C-18-36-44-34-58-28v58c14-6 40-8 58 6 18-14 44-12 58-6v-58c-14-6-40-8-58 6z" fill="#fff" stroke="#0b6b4f" strokeWidth="5" strokeLinejoin="round" /><path d="M0-22v58M-46-12q18-4 34 4M-46 4q18-4 34 4M46-12q-18-4-34 4M46 4q-18-4-34 4" fill="none" stroke="#0b6b4f" strokeWidth="3" /></>,
  maths: <><rect x="-34" y="-28" width="68" height="56" rx="8" fill="#fff" stroke="#6a4a8c" strokeWidth="5" /><path d="M-22 14L-6-14L12 14zM18-12v14M11-5h14" fill="none" stroke="#6a4a8c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>,
  shop: <><path d="M-60 34V-12L0-44l60 32v46z" fill="#fff" stroke="#c2571a" strokeWidth="5" strokeLinejoin="round" /><path d="M-40 12h22l5-10 9 20 9-20 9 20 5-10h21" fill="none" stroke="#c2571a" strokeWidth="4" strokeLinejoin="round" /></>,
  lab: <><path d="M-60 34V-12L0-44l60 32v46z" fill="#fff" stroke="#2463b5" strokeWidth="5" strokeLinejoin="round" /><path d="M-9-14v14l-18 24h54L9 0v-14M-13-14h26" fill="#cfe0ef" stroke="#2463b5" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>,
};
const near = { gate: [0, 58], book: [0, 66], maths: [0, 58], shop: [0, 62], lab: [0, 62] } as const;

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
          <g fill="#a9c4a2">{[[70, 120], [104, 150], [250, 90], [600, 110], [740, 150], [300, 600], [560, 590], [720, 560], [560, 250], [330, 400]].map(([x, y]) => <path key={x} d={`M${x} ${y}l16-30 16 30z`} />)}</g>
          <g transform="translate(738 548)" stroke="#8a6d3b" fill="none" strokeWidth="3"><circle r="34" fill="#fbf5e3" /><path d="M0-26l8 26-8 26-8-26z" fill="#8a6d3b" /><path d="M0-26l8 26h-16z" fill="#b3231f" stroke="none" /></g>
          {(Object.keys(roads) as Road[]).map((k) => <path key={k} d={roads[k]} fill="none" stroke="#d3bd86" strokeWidth="9" strokeLinecap="round" />)}
          {r.roads.map((k) => <path key={`${n}${k}`} className="go" d={roads[k]} />)}
          {(Object.keys(spots) as Place[]).map((k) => { const s = spots[k], list = stops(k); return <a key={k} href={s.href} data-on={list.length > 0 || k === 'gate' || undefined}><g transform={`translate(${s.x} ${s.y})`}>{art[k]}<text x={near[k][0]} y={near[k][1]}>{s.name}</text>{list.map((v, i) => <g key={v} className="stop" transform={`translate(${(i - (list.length - 1) / 2) * 36} -60)`}><circle r="16" /><text y="6.5">{v}</text></g>)}</g></a>; })}
        </svg>
        <ol className="route">{r.steps.map((s, i) => <li key={`${n}${i}`}><p>{s.text}</p>{s.link && !(phone && ['#lab', '#workshop'].includes(s.link[0])) && <a className="button" href={s.link[0]}>{s.link[1]}</a>}</li>)}{phone && r.steps.some((s) => s.at === 'lab' || s.at === 'shop') && <li className="big"><p>სახელოსნო და ლაბორატორია ლეპტოპზე ან ტაბლეტზე იხსნება.</p></li>}</ol>
      </div>
    </div>
  );
}
