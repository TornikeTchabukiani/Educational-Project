import { chapters as school, type Chapter, type Page } from './chapters';
import { mathChapters } from './mathematics';

/** ქვემიმართულება: თავისი გვერდი, თავები და თანმიმდევრობა აქვს. */
export interface Track { id: string; name: string; /** რას ისწავლის მოსწავლე: განყოფილების ბარათზეც ჩანს. */ about: string; /** საძიებო ველის მაგალითი ამავე თემიდან. */ example: string; chapters: Chapter[] }
export interface Division { id: string; name: string; lead: string; /** სტატიები ცოტაა და ყველა ქვემიმართულება ერთ გვერდზე ეტევა. */ whole?: boolean; tracks: Track[] }

const pages = new Map<string, Page>([...school, ...mathChapters].flatMap((c) => c.pages).map((q) => [q.id, q]));
const pick = (ids: string) => ids.split(' ').map((id) => pages.get(id)!);
const ch = (title: string, about: string, ids: string): Chapter => ({ title, about, pages: pick(ids) });
/** ქვემიმართულება, რომელიც ერთი თავისგან შედგება. */
const one = (id: string, name: string, example: string, about: string, ids: string): Track => ({ id, name, about, example, chapters: [ch(name, about, ids)] });

const ORDER = 'სტატიები თანმიმდევრობით წაიკითხე, რადგან ყოველი მათგანი უკვე ახსნილ ცნებებს ეყრდნობა. სტატიაში მოცემული წრედი ერთი ღილაკით სახელოსნოში გადადის, სადაც მის შეცვლას შეძლებ.';

/**
 * ცნობარის დაყოფა. ახალი სტატია ჯერ `chapters`-ში ჯდება, სადაც სწავლის თანმიმდევრობა მოწმდება,
 * შემდეგ კი აქ, თავის თემაში. ტესტი ამოწმებს, რომ ყოველი სტატია ზუსტად ერთხელ გვხვდება (tests/divisions.test.ts).
 * ახალი დარგი (მექანიკა, Arduino, რობოტიკა) აქ მაშინ ემატება, როცა პირველი სტატიები აქვს: ცარიელ განყოფილებას არ ვაჩვენებთ.
 */
export const divisions: Division[] = [
  { id: 'physics', name: 'ფიზიკა', lead: ORDER, tracks: [
    { id: 'electromagnetism', name: 'ელექტრობა და მაგნეტიზმი', about: 'მუხტი, ველი, დენი, მაგნეტიზმი, ელექტრომაგნიტური ტალღა და ნახევარგამტარის ფიზიკა.', example: 'რეზონანსი', chapters: [
      ch('მუხტი, ველი და პოტენციალი', 'რა ძალით მოქმედებს მუხტები ერთმანეთზე, როგორ აღიწერება ეს ველითა და პოტენციალით და რატომ ატარებს დენს ერთი ნივთიერება, ხოლო მეორე არა.', 'charge coulomb field gauss work potential points levels materials'),
      ch('მუდმივი დენი', 'ძაბვა, დენი და წინაღობა, ომისა და კირხჰოფის კანონები, ენერგიის წყაროები და უსაფრთხოება.', 'voltage current resistance ohm power lamp rheostat series parallel divider sources kirchhoff idealsource safety'),
      ch('კონდენსატორი', 'მუხტისა და ენერგიის შენახვა ელექტრულ ველში, დიელექტრიკი და პირველი წრედი, სადაც დროს მნიშვნელობა აქვს.', 'capacitor dielectric rc capjoin capenergy machines'),
      ch('მაგნიტური ველი', 'მაგნიტი, დენის ველი და ძალა, რომლითაც ეს ველი დენსა და მოძრავ მუხტზე მოქმედებს.', 'magnet fieldcurrent biot earthfield ampere ferro force lorentz'),
      ch('ელექტრომაგნიტური ინდუქცია', 'როგორ აჩენს ცვალებადი მაგნიტური ნაკადი ძაბვას. ამავე თავში კოჭასა და რელეს გაეცნობი.', 'induction motional eddy coil relay'),
      ch('ცვლადი დენი', 'ცვლადი ძაბვა, ტრანსფორმატორი, სამფაზა დენი, ძრავა, რეზონანსი და სიმძლავრე. რეზონანსის სტატია ფილტრებს ეყრდნობა, რომლებსაც ელექტრონიკის განყოფილებაში იპოვი.', 'ac transformer threephase motors rlc acpower'),
      ch('მაქსველის განტოლებები და ტალღა', 'როგორ გააერთიანა მაქსველმა ელექტრობა და მაგნეტიზმი და როგორ ჩნდება ელექტრომაგნიტური ტალღა.', 'maxwell emwave'),
      ch('დენი სხვადასხვა გარემოში', 'რა ატარებს დენს სითხეში, აირსა და ვაკუუმში, როდის ქრება წინაღობა და როგორ იქცევა სითბო ან წნევა ძაბვად.', 'liquids plasma vacuum superconductor thermo piezo'),
      ch('ნახევარგამტარის ფიზიკა', 'კრისტალი, ენერგეტიკული ზონა, მინარევი და ჰოლის ეფექტი. ეს ცოდნა დიოდისა და ტრანზისტორის გასაგებად დაგჭირდება.', 'semi zones doping hall'),
    ] },
  ] },
  { id: 'electronics', name: 'ელექტრონიკა', lead: ORDER, tracks: [
    { id: 'analog', name: 'ანალოგური ელექტრონიკა', about: 'სენსორი, ფილტრი, დიოდი, ტრანზისტორი და გამაძლიერებელი.', example: 'ტრანზისტორი', chapters: [
      ch('კომპონენტები და სენსორები', 'რომელი კონდენსატორი შევარჩიოთ, რა ხდება ღილაკის შიგნით და როგორ იქცევა სინათლე, სითბო და ბგერა ელექტრულ სიგნალად.', 'captypes contacts photo thermistor speaker microphone'),
      ch('სიგნალი და ფილტრი', 'როგორ გამოვყოთ საჭირო სიხშირე და როგორ შევადაროთ ძალიან დიდი და ძალიან მცირე სიგნალები.', 'filter decibel rl lc'),
      ch('დიოდი', 'p-n გადასასვლელი და მისი გამოყენება: გამმართველი, სტაბილიტრონი, შუქდიოდი და ფოტოდიოდი.', 'diode junction rectifier zener led photodiode'),
      ch('ტრანზისტორი', 'როგორ მართავს მცირე დენი ან ძაბვა დიდ დენს. თავის ბოლოს სამ მოწყობილობას ავაწყობთ.', 'transistor mosfet jfet pwm darlington night delay blinker'),
      ch('კომპარატორი, გამაძლიერებელი და სტაბილიზატორი', 'სამი მიკროსქემა, რომლებიც ძაბვებს ადარებს, აძლიერებს და უცვლელად ინარჩუნებს.', 'comparator opamp regulator'),
    ] },
    { id: 'digital', name: 'ციფრული ელექტრონიკა', about: 'ლოგიკური ელემენტი, ტრიგერი, მთვლელი, ტაიმერი და პროცესორი.', example: 'ტრიგერი', chapters: [
      ch('ლოგიკა', 'რატომ ჰყოფნის წრედს ორი მნიშვნელობა, როგორ იწერება მათით რიცხვი და ასო, და როგორ მივიდეთ პირობიდან ჭეშმარიტების ცხრილამდე, ფორმულამდე და მოქმედ წრედამდე. თავის ბოლოს წრედი ციფრს დაწერს, სიგნალს აირჩევს და რიცხვებს შეკრებს.', 'microchip digsignal binary codes gates families boolean karnaugh buffers decoders multiplexer adders'),
      ch('მეხსიერება, თვლა და დრო', 'ლაჩი, ტრიგერი, რეგისტრი, მთვლელი და მდგომარეობების მანქანა. შემდეგ დროის გაზომვა, რიცხვის ძაბვად და ძაბვის რიცხვად გარდაქმნა, ხოლო თავის ბოლოს მეხსიერება და პროცესორი, რომელიც პროგრამას ასრულებს.', 'latch flipflop registers counters synccount fsm multivibrator timer555 dac adc processor'),
    ] },
    { id: 'microcontrollers', name: 'მიკროკონტროლერები', about: 'Arduino Nano და პროგრამირება: პირველი პროგრამიდან ფეხების მართვამდე.', example: 'ციკლი', chapters: [
      ch('პირველი ნაბიჯები', 'რა არის მიკროკონტროლერი, როგორ იწერება პროგრამა, სად ინახება რიცხვი, როგორ არჩევს პროგრამა შესასრულებელ ბრძანებას და როგორ იღებს დაფა მონაცემებს კომპიუტერიდან. ყოველ პროგრამას სტატიაშივე გაუშვებ და შეცვლი.', 'mcu sketch variables conditions loops commands'),
      ch('ფეხები და სიგნალი', 'როგორ მართავს დაფის ფეხი მასთან მიერთებულ კომპონენტს, რამდენი დენის გაცემა შეუძლია, როგორ ზომავს ძაბვას და როგორ ამჩნევს ღილაკის დაჭერას. აქვე ისწავლი, როგორ შეასრულოს პროგრამამ ორი საქმე ერთდროულად და როგორ შეცვალოს სიკაშკაშე.', 'digout analogin millis buttonin pwmout'),
      ch('კარგად დაწერილი პროგრამა', 'როგორ შევინახოთ ბევრი მნიშვნელობა ერთი სახელით, როგორ დავყოთ პროგრამა პატარა, გასაგებ ნაწილებად, როგორ დავწეროთ თამაში და ინტერაქტიული შუქნიშანი. თავის ბოლოს დაფა სიტყვიერ ბრძანებებს შეასრულებს, შენ კი საკუთარ ბიბლიოთეკას შექმნი და შეცდომის გეგმით ძებნას ისწავლი.', 'array func guess crosswalk textstr records classlib debugging'),
      ch('სენსორი და დატვირთვა', 'როგორ გავზომოთ განათება და ტემპერატურა, როგორ მოვაშოროთ გაზომვას ხმაური, როგორ დავუკრათ მელოდია და როგორ ვმართოთ ისეთი დატვირთვა, რომელსაც ფეხის დენი არ ჰყოფნის.', 'lightsense tempmeter adcnoise melody drive'),
      ch('უფრო ღრმად: ბიტები და რეგისტრები', 'როგორ შევცვალოთ ბაიტში ერთი ბიტი, როგორ არის მოწყობილი მიკროკონტროლერი შიგნიდან, როგორ იწერება პროგრამა სუფთა C ენაზე და რა ხდება, როცა მეხსიერება ივსება. სხვა სტატიების სიღრმისეული განხილვები ამ თავს ეყრდნობა.', 'bitops avr memory'),
      ch('მეტი ფეხი და ზუსტი დრო', 'როგორ ვმართოთ ბევრი შუქდიოდი და ოთხციფრიანი ინდიკატორი რამდენიმე ფეხით, როგორ შევამჩნიოთ მოვლენა მაშინვე ნებისმიერ ფეხზე და როგორ გავზომოთ დრო და იმპულსის ხანგრძლივობა ზუსტად.', 'shiftout multiplex interrupt pcint timerint pulsein'),
      ch('დაფების კავშირი და მუდმივი მეხსიერება', 'როგორ უგზავნის ერთი დაფა მონაცემს მეორეს, როგორ უკავშირდება ბევრი მოწყობილობა ორ სადენს და როგორ შევინახოთ რიცხვი კვების გარეშე.', 'uart i2c spi eeprom'),
      ch('დამოუკიდებელი მოწყობილობა', 'როგორ იკვებება დაფა ბატარეით, როგორ დავზოგოთ ენერგია, როგორ აღვადგინოთ გაჭედილი პროგრამა და როგორ შევინარჩუნოთ სასურველი ტემპერატურა ან სიჩქარე თვითონ მოწყობილობის დახმარებით.', 'selfpower sleep control'),
      ch('მოდულები', 'მზა სენსორები, ტუმბო, სერვოძრავა და ეკრანი, რომლებითაც ნამდვილ პროექტს ავაწყობთ: როგორ მუშაობს თითოეული, როგორ უერთდება დაფას და როგორ იმართება პროგრამით.', 'soilsense floatswitch sonar pumpdrive servo oled'),
    ] },
    { id: 'instruments', name: 'ხელსაწყოები და სიმულაცია', about: 'სამაკეტო დაფა, წყაროები, მულტიმეტრი, ოსცილოსკოპი და SPICE.', example: 'ოსცილოსკოპი', chapters: [
      ch('სახელოსნო და წყაროები', 'სახელოსნოს სახელმძღვანელო, სამაკეტო დაფა, ელემენტები, აკუმულატორი, კვების ბლოკი და სიგნალის გენერატორი.', 'workshop breadboard battery liion psu siggen'),
      ch('გამზომი ხელსაწყოები', 'როგორ მუშაობს მულტიმეტრი, ოსცილოსკოპი, ლოგიკური ანალიზატორი, LC მეტრი და სპექტრის ანალიზატორი და როგორ გამოვიყენოთ ისინი.', 'multimeter oscilloscope logicanalyzer lcmeter spectrum'),
      ch('ნამდვილი წრედი და სიმულაცია', 'რით განსხვავდება ნამდვილი წრედი იდეალურისგან, როგორ ითვლის მას კომპიუტერი და როგორ გამოვიყენოთ SPICE.', 'reality simulator spice montecarlo'),
    ] },
  ] },
  { id: 'maths', name: 'მათემატიკა', whole: true, lead: 'აქ სკოლის ის მათემატიკაა აღწერილი, რომელიც ფიზიკისა და ელექტრონიკის სტატიებში გვხვდება. შეგიძლია თავიდან წაიკითხო, ან მხოლოდ ის სტატია გახსნა, რომელიც ახლა გჭირდება. ყოველ სტატიაში თამაშია, რომელიც ახალ ამოცანებს უსასრულოდ გთავაზობს.', tracks: [
    one('algebra', 'ალგებრა', 'განტოლება', 'წილადი, პროპორცია, ხარისხი და ფესვი. შემდეგ განტოლებები, რომლებითაც ფორმულიდან ნებისმიერ სიდიდეს გამოვსახავთ.', 'fraction proportion powers roots equation system quadratic'),
    one('functions', 'ფუნქციები და გრაფიკები', 'ლოგარითმი', 'წრფე, ექსპონენტა და ლოგარითმი. მათი საშუალებით თითქმის ყველა წრედის ქცევა აღიწერება.', 'linear exponent logarithm'),
    one('geometry', 'გეომეტრია', 'პითაგორა', 'კუთხე, მსგავსი სამკუთხედები, პითაგორას თეორემა, ფართობი და მოცულობა.', 'angle triangle pythagoras area'),
    one('trigonometry', 'ტრიგონომეტრია', 'სინუსი', 'სინუსი, კოსინუსი და ტანგენსი. შემდეგ სინუსოიდა, რომლითაც ცვლად დენს აღვწერთ.', 'trig sinwave'),
    one('vectoralgebra', 'ვექტორები და კომპლექსური რიცხვები', 'ვექტორი', 'მიმართული სიდიდეების შეკრება და გამრავლება, რომელიც ველების აღსაწერად გვჭირდება, და კომპლექსური რიცხვი, რომელიც ცვლადი დენის გამოთვლას ამარტივებს.', 'vectors product complex'),
    one('calculus', 'ანალიზის საწყისები', 'წარმოებული', 'ცვლილების დაჯამება და წარმოებული. ძირითადი ტექსტი მათ გარეშეც გასაგებია, თუმცა სიღრმისეულ განხილვებს სწორედ ისინი ამარტივებს.', 'sum derivative'),
    one('combinatorics', 'კომბინატორიკა და ალბათობა', 'ალბათობა', 'ვარიანტების დათვლა და შემთხვევითი მოვლენები, რომლებსაც ელექტრონების სამყაროშიც ვხვდებით.', 'counting chance'),
  ] },
];

export const every: Page[] = [...pages.values()];
export const pageOf = (id: string) => pages.get(id);
export const inTrack = (t: Track) => t.chapters.flatMap((c) => c.pages);
export const inDivision = (d: Division) => d.tracks.flatMap(inTrack);
/** სტატიის ადგილი დაყოფაში. */
export interface Place { division: Division; track: Track; chapter: Chapter }
const places = new Map<string, Place>(divisions.flatMap((division) => division.tracks.flatMap((track) => track.chapters.flatMap((chapter) => chapter.pages.map((q): [string, Place] => [q.id, { division, track, chapter }])))));
export const placeOf = (id: string) => places.get(id);
/** ქვემიმართულების გვერდის მისამართი. */
export const trackHref = (d: Division, t: Track) => `#reference/${d.whole ? d.id : t.id}`;

/**
 * სასწავლო გზა: მოკლე მარშრუტი განყოფილებებს შორის, რომელსაც დამწყები თავიდან ბოლომდე გაივლის.
 * თანმიმდევრობა `needs`-ს არ უნდა ეწინააღმდეგებოდეს; ესეც მოწმდება.
 */
export interface Route { id: string; name: string; about: string; pages: Page[] }
const route = (id: string, name: string, about: string, ids: string): Route => ({ id, name, about, pages: pick(ids) });
export const routes: Route[] = [
  route('to-transistor', 'მუხტიდან პირველ ტრანზისტორამდე', 'თუ ელექტრობის შესწავლას ახლა იწყებ, ამ გზას გაჰყევი, რომელიც ტრანზისტორამდე მოკლედ მიგიყვანს. თუ რომელიმე ცნება უცნობი აღმოჩნდა, სტატიაში მის ბმულს დააჭირე.', 'charge field potential materials voltage current resistance ohm power semi doping diode led transistor'),
  route('to-circuit', 'პირველი წრედი სახელოსნოში', 'ამ გზის ბოლოს შუქდიოდს თავად აანთებ, რეზისტორს სწორად შეარჩევ და ძაბვასა და დენს მულტიმეტრით გაზომავ.', 'voltage current resistance ohm workshop breadboard psu multimeter led'),
  route('to-transformer', 'მაგნიტიდან ტრანსფორმატორამდე', 'ეს გზა გიჩვენებს, როგორ ქმნის დენი მაგნიტურ ველს, ხოლო მაგნიტური ველი დენს.', 'magnet fieldcurrent force induction coil relay ac transformer'),
  route('to-resonance', 'ცვლადი დენიდან რეზონანსამდე', 'რეზონანსი ფიზიკაშია, ხოლო ფილტრები ელექტრონიკაში. ამ გზაზე სტატიები ისეა დალაგებული, რომ ყოველი შემდეგი წინას ეყრდნობა.', 'ac filter microphone decibel rl rlc acpower'),
  route('to-program', 'პირველი პროგრამა', 'თუ პროგრამა არასდროს დაგიწერია, აქედან დაიწყე. ამ გზის ბოლოს დაფა შენს ბრძანებებს შეასრულებს.', 'mcu sketch variables conditions loops commands'),
  route('to-counter', 'ბიტიდან მთვლელამდე', 'გზა, რომელზეც ორი მდგომარეობიდან ისეთ წრედამდე მიხვალ, რომელიც თვლის. დაწყებამდე ტრანზისტორის სტატია წაიკითხე.', 'microchip digsignal binary gates decoders latch flipflop counters'),
];
