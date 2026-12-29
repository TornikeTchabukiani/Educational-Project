import type { Flag } from '../ui/labParts';
import type { LabItem, Layers } from '../lab/types';

/** მართვის ელემენტი სტატიაში ჩასმული ცდისთვის. i: საგნის ნომერი სიაში. */
export type LabControl =
  | { k: 'param'; i: number; key: string }
  | { k: 'charge'; i: number; name: string; max: number }
  | { /** ორი ფირფიტის დაშორება; j: მეორე ფირფიტა. */ k: 'gap'; i: number; j: number; min: number; max: number }
  | { /** ორი ფირფიტის ტოლი და საპირისპირო მუხტი. */ k: 'pair'; i: number; j: number; max: number }
  | { /** ხელსაწყოს ყველა პარამეტრი და ჩვენება. */ k: 'rig'; i: number; hide?: string[] }
  | { k: 'charge0'; i: number; name: string; to: number }
  | { k: 'gun' | 'clear' | 'head' | 'ground' | 'lift' | 'flip' | 'pass' | 'drop' | 'scope' | 'beam'; i: number };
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
  oersted: { experiment: 'oersted', article: 'fieldcurrent', text: 'ერსტედის ცდა გავიმეოროთ. დენი თანდათან გაზარდე და კომპასის ისარს დააკვირდი, შემდეგ დენის მიმართულება შეცვალე. ინდუქცია სადენთან ახლოს და ორჯერ უფრო შორს სენსორით გაზომე.',
    items: [{ def: 'wire', x: 0, z: 0, p: { current: 0 } }, { def: 'compass', x: 0, z: 9 }, { def: 'hall', x: 18, z: 4 }], flags: ['blines'], controls: [{ k: 'param', i: 0, key: 'current' }] },
  faraday: { experiment: 'faraday', article: 'induction', text: 'ფარადეის კანონი ცდით შევამოწმოთ. მაგნიტი კოჭაში ჯერ ხელით შეიტანე და გააჩერე, შემდეგ კი ღილაკით სხვადასხვა სიჩქარით გაატარე. შეადარე, როგორ არის დამოკიდებული უდიდესი ძაბვა სიჩქარესა და ხვიების რაოდენობაზე.',
    items: [{ def: 'coil', x: 8, z: 4 }, { def: 'magnet', x: -16, z: 4 }], controls: [{ k: 'pass', i: 0 }, { k: 'param', i: 0, key: 'turns' }] },
  pipe: { experiment: 'pipe', article: 'induction', text: 'ლენცის წესი მაგნიტის ვარდნაშიც ჩანს. მაგნიტი ჯერ პლასტმასის მილში ჩააგდე, შემდეგ კი სპილენძის მილში. სპილენძს მაგნიტი არ იზიდავს, თუმცა ვარდნისას მილის კედელში დენი აღიძვრება, რომლის ველი მაგნიტს ამუხრუჭებს.',
    items: [{ def: 'pipe', x: 0, z: 0, p: { stuff: 3 } }], controls: [{ k: 'drop', i: 0 }, { k: 'param', i: 0, key: 'stuff' }, { k: 'param', i: 0, key: 'wall' }] },
  uniform: { experiment: 'uniform', article: 'field', text: 'ველი თვალით არ ჩანს, ნაწილაკის გზა კი გვიჩვენებს, ის საით და რამდენად ძლიერად მოქმედებს. ფირფიტებს შორის ჯერ ელექტრონი გაუშვი, შემდეგ კი პროტონი და მათი გზები შეადარე. სცადე, ნაწილაკი ფირფიტას არ შეეჯახოს.',
    items: [{ def: 'plate', x: 0, z: -5, q: 6 }, { def: 'plate', x: 0, z: 5, q: -6 }, { def: 'particle', x: -18, z: 0, q: -1, speed: 20 }], flags: ['lines', 'signs'], controls: [{ k: 'gun', i: 2 }, { k: 'pair', i: 0, j: 1, max: 20 }] },
  barrier: { experiment: 'barrier', article: 'work', text: 'პროტონი დადებითი ბურთულისკენ გაუშვი. ის გზაში ნელდება, რადგან მისი კინეტიკური ენერგია პოტენციურად გარდაიქმნება. დააკვირდი, სად ჩერდება პროტონი და როგორ იცვლება ეს ადგილი, თუ სიჩქარეს გაზრდი.',
    items: [{ def: 'particle', x: -22, z: 0, q: 1, speed: 0.3 }, { def: 'ball', x: 14, z: 0, q: 10 }], flags: ['levels'], controls: [{ k: 'gun', i: 0 }, { k: 'charge', i: 1, name: 'ბურთულის მუხტი', max: 40 }] },
  influence: { experiment: 'influence', article: 'materials', text: 'დამუხტული ბურთულა ჯერ ლითონის ფირფიტას მიუახლოვე, შემდეგ კი იზოლატორის ფირფიტას. ლითონში მუხტი გადანაწილდება, იზოლატორში კი ადგილზე რჩება. ლითონთან მიტანილი ბურთულა არ დაძრა და ფირფიტას თითი შეახე.',
    items: [{ def: 'ball', x: 0, z: 14, q: 70 }, { def: 'metal', x: -15, z: -6, q: 0 }, { def: 'plate', x: 15, z: -6, q: 0 }], controls: [{ k: 'ground', i: 1 }, { k: 'charge', i: 0, name: 'ბურთულის მუხტი', max: 90 }] },
  paper: { experiment: 'paper', article: 'dielectric', text: 'ჯოხი უკვე დამუხტულია, ქაღალდი კი ნეიტრალურია. ჯოხის ბოლო ნაგლეჯების თავზე მიიტანე და ნახე, რა მოხდება. შემდეგ ჯოხი განმუხტე.',
    items: [{ def: 'ebonite', x: 28, z: -8, q: -45 }, { def: 'bits', x: -10, z: 6 }], controls: [{ k: 'clear', i: 0 }] },
  shuttle: { experiment: 'shuttle', article: 'capacitor', text: 'დამუხტული ფირფიტები წყაროსთან აღარ არის მიერთებული, ამიტომ მუხტი მათზე რჩება. ბურთულას მცირე მუხტი მიანიჭე: ის ფირფიტებს შორის აქანავდება და ყოველ შეხებაზე მუხტის ნაწილს გადაიტანს. დააკვირდი, როგორ მცირდება ფირფიტების მუხტი.',
    items: [{ def: 'metal', x: -5, z: 0, rot: 90, q: 60 }, { def: 'metal', x: 5, z: 0, rot: 90, q: -60 }, { def: 'pendulum', x: 0, z: 0, q: 0 }], controls: [{ k: 'charge0', i: 2, name: 'ბურთულის დამუხტვა', to: 10 }, { k: 'pair', i: 0, j: 1, max: 80 }] },
  gap: { experiment: 'gap', article: 'capenergy', text: 'დამუხტული ფირფიტები წყაროსგან გათიშულია, ამიტომ მათი მუხტი უცვლელია. ფირფიტები ერთმანეთს დააშორე და დააკვირდი, როგორ იზრდება ძაბვა და ენერგია. ეს ენერგია იმ მუშაობიდან მოდის, რომელსაც მიზიდულობის დასაძლევად ასრულებ.',
    items: [{ def: 'metal', x: 0, z: -2, q: 20 }, { def: 'metal', x: 0, z: 2, q: -20 }], layers: { forces: true }, flags: ['lines', 'forces'], controls: [{ k: 'gap', i: 0, j: 1, min: 2, max: 14 }, { k: 'pair', i: 0, j: 1, max: 60 }] },
  motor: { experiment: 'motor', article: 'force', text: 'მაგნიტებს შორის დენიანი ჩარჩო დგას. კოლექტორის გარეშე ის მხოლოდ მობრუნდება და ჩერდება. კოლექტორი დაუყენე და ნახე, რა შეიცვლება, შემდეგ კი დენის მიმართულებაც შეცვალე.',
    items: [{ def: 'frame', x: 0, z: 0, p: { mode: 0, ring: 2, current: 1 } }], controls: [{ k: 'rig', i: 0, hide: ['mode'] }] },
  dynamo: { experiment: 'dynamo', article: 'ac', text: 'ცვლად ძაბვას სწორედ ასეთი ჩარჩო ქმნის, როცა მას მაგნიტებს შორის ვაბრუნებთ. ბრუნვის სიხშირე შეცვალე და დააკვირდი, როგორ იცვლება ეკრანზე რხევის სიხშირეცა და სიმაღლეც.',
    items: [{ def: 'frame', x: 0, z: 0, p: { mode: 1, ring: 2, speed: 1 } }], controls: [{ k: 'rig', i: 0, hide: ['mode'] }] },
  trafo: { experiment: 'trafo', article: 'transformer', text: 'მეორეული კოჭის ხვიების რაოდენობა შეცვალე და ძაბვას დააკვირდი. შემდეგ ცვლადი ძაბვის ნაცვლად მუდმივი ჩართე: მოკლე ბიძგის შემდეგ მეორეულ კოჭაში ძაბვა გაქრება.',
    items: [{ def: 'trafo', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  emagnet: { experiment: 'emagnet', article: 'relay', text: 'კოჭის დენი გაზარდე და დაითვალე, რამდენ სამაგრს აწევს ელექტრომაგნიტი. შემდეგ დენი გამორთე. იგივე ფოლადის გულარით გაიმეორე და შეადარე, რომელი გულარი გამოდგება რელესთვის.',
    items: [{ def: 'emagnet', x: 0, z: 0, p: { core: 1, current: 0 } }], controls: [{ k: 'rig', i: 0 }] },
  supercon: { experiment: 'supercon', article: 'ferro', text: 'ფირფიტა თხევადი აზოტით გააცივე და შემდეგ დადე მაგნიტი: ის ჰაერში გაჩერდება. მეორედ მაგნიტი სადებზე გაცივებამდე დადე. ამ შემთხვევაში ფირფიტის გადმობრუნებასაც შეძლებ.',
    items: [{ def: 'supercon', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  loop: { experiment: 'loop', article: 'ampere', text: 'სენსორს სადენის გარშემო წრე შემოავლე: ხელსაწყო B⃗·Δl⃗-ს მთელ გზაზე აჯამებს. სხვა რადიუსი სცადე, შემდეგ კი დენი გვერდით სადენშიც ჩართე. როდის იცვლება ჯამი?',
    items: [{ def: 'loop', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  hallplate: { experiment: 'hallplate', article: 'hall', text: 'ველი და დენი შეცვალე და ჰოლის ძაბვას დააკვირდი. შემდეგ n ტიპის გერმანიუმი p ტიპისით შეცვალე: მუხტები იმავე კიდისკენ იხრება, ძაბვის ნიშანი კი იცვლება.',
    items: [{ def: 'hallplate', x: 0, z: 0, p: { b: 200 } }], controls: [{ k: 'rig', i: 0 }] },
  gas: { experiment: 'gas', article: 'levels', text: 'მილში აირი ანათებს, სპექტროსკოპი კი მის სინათლეს ცალკეულ ხაზებად შლის. სხვადასხვა აირი აირჩიე და შეადარე. ბოლოს უცნობი აირი ამოიცანი.',
    items: [{ def: 'gas', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  hertz: { experiment: 'hertz', article: 'emwave', text: 'გადამცემი ჩართე: მიმღებ რგოლში ნაპერწკალი გაჩნდება, თუმცა სადენი მათ არ აკავშირებს. შემდეგ მიმღები მოაბრუნე და შუაში ლითონის ფურცელი დადგი.',
    items: [{ def: 'hertz', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  reel: { experiment: 'reel', article: 'resistance', text: 'აქ ნამდვილი სადენის წინაღობას ომმეტრი ზომავს. ერთდროულად მხოლოდ ერთი რამ შეცვალე: ჯერ სიგრძე, შემდეგ დიამეტრი, მასალა და ტემპერატურა.',
    items: [{ def: 'reel', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  lemon: { experiment: 'lemon', article: 'sources', text: 'ლიმონი ელექტროლიტია, ორი განსხვავებული ლითონი კი ელექტროდებია. ლითონების წყვილი შეცვალე და ძაბვა შეადარე. შემდეგ შუქდიოდი მიუერთე და გაარკვიე, მის ანთებას რამდენი ლიმონი სჭირდება.',
    items: [{ def: 'lemon', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  vdg: { experiment: 'vdg', article: 'machines', text: 'ღვედის სიჩქარე გაზარდე და გუმბათის ძაბვას დააკვირდი. ღრეჩო შეცვალე და შეადარე, რა ძაბვაზე ჩნდება ნაპერწკალი. ბოლოს ჰაერის ტენიანობაც გაზარდე.',
    items: [{ def: 'vdg', x: 0, z: 0, p: { hair: 1 } }], controls: [{ k: 'rig', i: 0 }] },
  wims: { experiment: 'wims', article: 'machines', text: 'სახელური აბრუნე და დააკვირდი, როგორ იზრდება დისკოების მუხტი თითქმის ნულიდან. შემდეგ ლეიდენის ქილები ჩართე და ნაპერწკლის ენერგია შეადარე.',
    items: [{ def: 'wims', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  carpet: { experiment: 'carpet', article: 'safety', text: 'ხუთკუნჭულა ხალიჩაზე გაატარე და სახელურზე შეახებინე. შემდეგ დამამიწებელი სამაჯური გაუკეთე და იგივე გაიმეორე.',
    items: [{ def: 'carpet', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  domains: { experiment: 'domains', article: 'ferro', text: 'კოჭის დენი ნელა გაზარდე და დააკვირდი, როგორ იძვრის დომენების საზღვრები. შემდეგ დენი გამორთე და რბილი რკინა ფოლადს შეადარე.',
    items: [{ def: 'domains', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  lenz: { experiment: 'lenz', article: 'induction', text: 'მაგნიტი ჯერ შეკრულ რგოლს მიუახლოვე და დააშორე, შემდეგ კი გაჭრილს. დააკვირდი, როდის ჩნდება დენი და საით მოძრაობს რგოლი.',
    items: [{ def: 'lenz', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  rails: { experiment: 'rails', article: 'motional', text: 'ღერო სხვადასხვა სიჩქარით გასწიე და ძაბვა შეადარე. შემდეგ წრედი შეკარი, ღეროს უბიძგე და ნახე, რა მანძილს გაივლის.',
    items: [{ def: 'rails', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  brake: { experiment: 'brake', article: 'eddy', text: 'დისკო დაატრიალე და ელექტრომაგნიტის დენი გაზარდე. შემდეგ დისკო დაჭრილით შეცვალე და იგივე გაიმეორე.',
    items: [{ def: 'brake', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  stator: { experiment: 'stator', article: 'threephase', text: 'დენი ჩართე და მწვანე ისარს დააკვირდი: ეს სამი კოჭის საერთო ველია. ფაზების რიგი შეცვალე, შემდეგ კი მხოლოდ ერთი ფაზა დატოვე.',
    items: [{ def: 'stator', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
  earth: { experiment: 'earth', article: 'earthfield', text: 'კოჭა ისრის პარალელურად მოაბრუნე, დენი თანდათან გაზარდე და გადახრის კუთხე გაზომე. შემდეგ ადგილი შეცვალე.',
    items: [{ def: 'earth', x: 0, z: 0 }], controls: [{ k: 'rig', i: 0 }] },
} satisfies Record<string, LiveLabSpec>;
export type LiveLabId = keyof typeof labs;
