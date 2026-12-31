import { Article, type Entry } from './Article';
import { type Page, type Stage } from './chapters';
import { DrillGame } from './drills';
import { algebra } from './MathAlgebra';
import { chance } from './MathChance';
import { functions } from './MathFunctions';
import { geometry } from './MathGeometry';
import { higher, products } from './MathHigher';

const page = (e: Entry): Page => ({ ...e, view: <Article key={e.id} entry={{ ...e, maths: true, after: <>{e.after}<h2>ივარჯიშე თამაშით</h2><DrillGame id={e.id} /></> }} /> });

/** სასკოლო მათემატიკა, რომელიც ფიზიკის სტატიებს სჭირდება. თანმიმდევრობის წესი იგივეა, რაც `chapters`-ში. */
export const mathChapters: Stage[] = [
  { title: 'რიცხვები და განტოლებები', pages: algebra.map(page) },
  { title: 'გეომეტრია და ტრიგონომეტრია', pages: [...geometry, ...products].map(page) },
  { title: 'ფუნქციები და გრაფიკები', pages: functions.map(page) },
  { title: 'ცვლილება და ბრუნვა', pages: higher.map(page) },
  { title: 'კომბინატორიკა და ალბათობა', pages: chance.map(page) },
];
