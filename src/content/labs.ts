import type { Flag } from '../ui/labParts';
import type { LabItem, Layers } from '../lab/types';

/** მართვის ელემენტი სტატიაში ჩასმული ცდისთვის. i: საგნის ნომერი სიაში. */
export type LabControl =
  | { k: 'param'; i: number; key: string }
  | { k: 'charge'; i: number; name: string; max: number }
  | { k: 'head' | 'ground' | 'lift' | 'flip' | 'pass' | 'drop' | 'scope' | 'beam'; i: number };
export interface LiveLabSpec { /** ლაბორატორიის მზა ცდა, რომელიც ღილაკით იხსნება. */ experiment: string; article: string; text: string; items: Partial<LabItem>[]; layers?: Partial<Layers>; flags?: Flag[]; controls: LabControl[] }

/** სტატიებში ჩასმული ცდები. ერთ ცდას ერთი სტატია შეესაბამება, ერთ სტატიაში კი რამდენიმე ცდა შეიძლება იყოს. */
export const labs = {
  electroscope: { experiment: 'electroscope', article: 'charge', text: 'ელექტროსკოპი მუხტს აღმოაჩენს: დამუხტვისას მისი ორი ფურცელი ერთმანეთს განიზიდავს და იშლება. ებონიტის ჯოხი შალს რამდენჯერმე გაუსვი და ელექტროსკოპის ბურთულას ჯერ მხოლოდ მიუახლოვე, შემდეგ კი შეახე. ორივე შემთხვევაში ჯოხი შორს წაიღე და შეადარე, რა დაემართა ფურცლებს.',
    items: [{ def: 'electroscope', x: -14, z: 6 }, { def: 'ebonite', x: 34, z: 8 }, { def: 'wool', x: 14, z: -14 }], controls: [{ k: 'ground', i: 0 }] },
  millikan: { experiment: 'millikan', article: 'charge', text: 'მუხტის ულუფა პირველად რობერტ მილიკენმა გაზომა. მიკროსკოპის ხედში ზეთის წვეთი აირჩიე და ძაბვა შეცვალე, სანამ წვეთი გაჩერდება. ამ დროს ელექტრული ძალა წვეთის წონას აწონასწორებს და მუხტი გამოითვლება. რამდენიმე წვეთი სცადე და შეამოწმე, არის თუ არა ყოველი მათგანის მუხტი ელექტრონის მუხტის ჯერადი.',
    items: [{ def: 'millikan', x: 0, z: 0 }], controls: [{ k: 'scope', i: 0 }] },
  coulomb: { experiment: 'coulomb', article: 'coulomb', text: 'კულონის სასწორი თავად მართე. თავის შემობრუნება ბურთულებს ერთმანეთთან აახლოებს. დააკვირდი, როგორ იზრდება ძალა, როცა მანძილი მცირდება, შემდეგ კი უძრავი ბურთულის მუხტი შეცვალე.',
    items: [{ def: 'balance', x: 0, z: 0, q: 20, q2: 20, head: 0 }], controls: [{ k: 'head', i: 0 }, { k: 'charge', i: 0, name: 'უძრავი ბურთულის მუხტი', max: 20 }] },
  field: { experiment: 'field', article: 'potential', text: 'იგივე რუკა ახლა ლაბორატორიის მაგიდაზე ავაგოთ. სენსორი ბურთულებს შორის გადაადგილე: ის ველის დაძაბულობასა და პოტენციალს ზომავს. სცადე, სენსორი ერთ ეკვიპოტენციურ წირზე ატარო და ნახე, იცვლება თუ არა პოტენციალი.',
    items: [{ def: 'ball', x: -16, z: 0, q: 40 }, { def: 'ball', x: 16, z: 0, q: -40 }, { def: 'sensor', x: 0, z: 16 }], layers: { levels: true, density: 12 }, flags: ['levels', 'lines', 'map'], controls: [{ k: 'charge', i: 0, name: 'მარცხენა ბურთულის მუხტი', max: 80 }, { k: 'charge', i: 1, name: 'მარჯვენა ბურთულის მუხტი', max: 80 }] },
  cage: { experiment: 'cage', article: 'gauss', text: 'ველის სენსორი დამუხტული ბურთულის გვერდით დგას, მის თავზე კი ლითონის გალია ჰკიდია. გალია დაუშვი და სენსორის ჩვენებას დააკვირდი. შემდეგ ბურთულის მუხტი გაზარდე. აღწევს თუ არა ველი გალიაში?',
    items: [{ def: 'ball', x: -20, z: 2, q: 60 }, { def: 'sensor', x: 12, z: 0 }, { def: 'cage', x: 12, z: 0, lift: true }], flags: ['signs', 'lines'], controls: [{ k: 'lift', i: 2 }, { k: 'charge', i: 0, name: 'ბურთულის მუხტი', max: 100 }] },
  beam: { experiment: 'beam', article: 'lorentz', text: 'მინის მილში ელექტრონების კონა ანათებს. კოჭების დენი მაგნიტურ ველს ქმნის, რომელიც კონას წრედ ხრის. ჯერ დენი გაზარდე, შემდეგ კი ძაბვა და დააკვირდი, რომელი მათგანი ზრდის წრის რადიუსს და რომელი ამცირებს.',
    items: [{ def: 'beam', x: 0, z: 0, p: { volt: 250, current: 1.2 } }], controls: [{ k: 'beam', i: 0 }, { k: 'param', i: 0, key: 'current' }, { k: 'param', i: 0, key: 'volt' }] },
  magnets: { experiment: 'magnets', article: 'magnet', text: 'კომპასი მაგნიტის გარშემო შემოატარე: მისი ისარი ყოველ წერტილში ველის მიმართულებას გვიჩვენებს. შემდეგ მეორე მაგნიტი პირველს ნელა მიუახლოვე, მერე კი პოლუსები გაუცვალე და იგივე გაიმეორე.',
    items: [{ def: 'magnet', x: -14, z: 0 }, { def: 'compass', x: -14, z: 15 }, { def: 'magnet', x: 22, z: 0 }], layers: { forces: true, filings: true }, flags: ['filings', 'blines', 'forces'], controls: [{ k: 'flip', i: 2 }] },
  oersted: { experiment: 'oersted', article: 'fieldcurrent', text: 'ერსტედის ცდა გავიმეოროთ. დენი თანდათან გაზარდე და კომპასის ისარს დააკვირდი, შემდეგ დენის მიმართულება შეცვალე. სენსორით გაზომე ინდუქცია სადენთან ახლოს და ორჯერ უფრო შორს.',
    items: [{ def: 'wire', x: 0, z: 0, p: { current: 0 } }, { def: 'compass', x: 0, z: 9 }, { def: 'hall', x: 18, z: 4 }], flags: ['blines'], controls: [{ k: 'param', i: 0, key: 'current' }] },
  faraday: { experiment: 'faraday', article: 'induction', text: 'ფარადეის კანონი ცდით შევამოწმოთ. მაგნიტი კოჭაში ჯერ ხელით შეიტანე და გააჩერე, შემდეგ კი ღილაკით სხვადასხვა სიჩქარით გაატარე. შეადარე, როგორ არის დამოკიდებული უდიდესი ძაბვა სიჩქარესა და ხვიების რაოდენობაზე.',
    items: [{ def: 'coil', x: 8, z: 4 }, { def: 'magnet', x: -16, z: 4 }], controls: [{ k: 'pass', i: 0 }, { k: 'param', i: 0, key: 'turns' }] },
  pipe: { experiment: 'pipe', article: 'induction', text: 'ლენცის წესი მაგნიტის ვარდნაშიც ჩანს. მაგნიტი ჯერ პლასტმასის მილში ჩააგდე, შემდეგ კი სპილენძის მილში. სპილენძს მაგნიტი არ იზიდავს, თუმცა ვარდნისას მილის კედელში დენი აღიძვრება, რომლის ველი მაგნიტს ამუხრუჭებს.',
    items: [{ def: 'pipe', x: 0, z: 0, p: { stuff: 3 } }], controls: [{ k: 'drop', i: 0 }, { k: 'param', i: 0, key: 'stuff' }, { k: 'param', i: 0, key: 'wall' }] },
} satisfies Record<string, LiveLabSpec>;
export type LiveLabId = keyof typeof labs;
