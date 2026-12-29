import { Article, type Entry } from './Article';
import { chapters, type Chapter, type Page } from './chapters';
import { DrillGame } from './drills';
import { algebra } from './MathAlgebra';
import { chance } from './MathChance';
import { functions } from './MathFunctions';
import { geometry } from './MathGeometry';
import { higher, products } from './MathHigher';
import { mathOf } from './maths';
import { titles } from './titles';

/** ფიზიკის რომელი სტატიები იყენებს ამ მათემატიკას. სია თავად დგება, ამიტომ ახალი სტატია მასში ავტომატურად ჩაიწერება. */
export const usedIn = (id: string) => chapters.map((c) => ({ title: c.title, pages: c.pages.filter((q) => mathOf(q as unknown as Entry).some((t) => t.home === id)) })).filter((c) => c.pages.length > 0);
function UsedIn({ id }: { id: string }) {
  const list = usedIn(id); if (!list.length) return null;
  return <div className="usedin"><h2>ფიზიკის რომელ სტატიებში დაგჭირდება ეს ცოდნა?</h2><dl className="parts">{list.map((c) => <div key={c.title}><dt>{c.title}</dt><dd>{c.pages.map((q) => <a key={q.id} href={`#reference/${q.id}`} title={titles[q.id]}>{q.title}</a>)}</dd></div>)}</dl></div>;
}
const page = (e: Entry): Page => ({ ...e, view: <Article key={e.id} entry={{ ...e, maths: true, after: <>{e.after}<h2>ივარჯიშე თამაშით</h2><DrillGame id={e.id} /></>, more: <UsedIn id={e.id} /> }} /> });

/** სასკოლო მათემატიკა, რომელიც ფიზიკის სტატიებს სჭირდება. თანმიმდევრობის წესი იგივეა, რაც `chapters`-ში. */
export const mathChapters: Chapter[] = [
  { title: 'რიცხვები და განტოლებები', about: 'წილადი, პროპორცია, ხარისხი და ფესვი. შემდეგ განტოლებები, რომლებითაც ფორმულიდან ნებისმიერ სიდიდეს გამოვსახავთ.', pages: algebra.map(page) },
  { title: 'გეომეტრია და ტრიგონომეტრია', about: 'კუთხე, სამკუთხედი, ფართობი და მოცულობა. შემდეგ სინუსი, კოსინუსი, ვექტორი და ვექტორების ნამრავლი, რომლებიც ველების აღსაწერად გვჭირდება.', pages: [...geometry, ...products].map(page) },
  { title: 'ფუნქციები და გრაფიკები', about: 'წრფე, სინუსოიდა, ექსპონენტა და ლოგარითმი: ოთხი ფუნქცია, რომლებითაც თითქმის ყველა წრედის ქცევა აღიწერება.', pages: functions.map(page) },
  { title: 'ცვლილება და ბრუნვა', about: 'წარმოებული და კომპლექსური რიცხვი. ფიზიკის სტატიები მათ გარეშეც გასაგებია, თუმცა სიღრმისეულ განხილვებს სწორედ ისინი ამარტივებს.', pages: higher.map(page) },
  { title: 'კომბინატორიკა და ალბათობა', about: 'ვარიანტების დათვლა და შემთხვევითი მოვლენები, რომლებსაც ელექტრონების სამყაროშიც ვხვდებით.', pages: chance.map(page) },
];
