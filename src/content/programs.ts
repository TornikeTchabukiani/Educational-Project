import { b, get, led, note, program, set, wait, type Blocks } from '../blocks/samples';
import type { Lang, PlotLabels } from '../model/types';

/** სტატიის პროგრამა, რომელსაც მოსწავლე იქვე ცვლის და უშვებს. */
export interface Lesson {
  title: string; code: string; lang?: Lang;
  /** იგივე პროგრამა ბლოკებით და რომელი ხედი იხსნება პირველად. */
  blocks?: Blocks; first?: 'blocks';
  /** რა ჩანს კოდის გვერდით: მონიტორი (თუ არ წერია), პლოტერი ან არაფერი. */
  view?: 'plot' | 'none'; labels?: PlotLabels;
  /** კოდში შეცდომა განზრახ არის დაშვებული. */
  broken?: boolean;
}

/**
 * სტატიების პროგრამები. საიტის აწყობისას ყველა ნამდვილი კომპილატორით ითარგმნება (vite.config.ts),
 * ტესტი კი თითოეულის შედეგს ამოწმებს (tests/lessons.test.ts).
 */
export const programs: Record<string, Lesson> = {
  blink: { title: 'L შუქდიოდის ციმციმი', view: 'none', first: 'blocks', blocks: program([], [led('HIGH'), wait(1), led('LOW'), wait(1)]), code: `void setup() {
  pinMode(13, OUTPUT);     // D13 გამოსავალია
}

void loop() {
  digitalWrite(13, HIGH);  // ჩართე
  delay(1000);             // 1000 ms დაელოდე
  digitalWrite(13, LOW);   // გამორთე
  delay(1000);
}
` },
  twice: { title: 'რა სრულდება ერთხელ და რა მუდმივად?', first: 'blocks', blocks: program([b('serial_text', { T: 'setup: მხოლოდ ერთხელ' })], [b('serial_text', { T: 'loop: ისევ და ისევ' }), wait(1)]), code: `void setup() {
  Serial.begin(9600);
  Serial.println("setup: მხოლოდ ერთხელ");
}

void loop() {
  Serial.println("loop: ისევ და ისევ");
  delay(1000);
}
` },
  print: { title: 'print და println', code: `void setup() {
  Serial.begin(9600);
  Serial.print("abc");
  Serial.print("def");
  Serial.println("ghi");
  Serial.println(2 + 2);
  Serial.println("2 + 2");
  Serial.print("ძაბვა\\tდენი\\n");
  Serial.print("5 V\\t20 mA\\n");
}

void loop() {
}
` },
  broken: { title: 'პროგრამა, რომელშიც ერთი ნიშანი აკლია', broken: true, code: `void setup() {
  Serial.begin(9600);
  Serial.println("გამარჯობა")
}

void loop() {
}
` },

  calc: { title: 'დაფა კალკულატორად', code: `void setup() {
  Serial.begin(9600);
  Serial.println(5 * 3 + 15 * 45 - 765 / 3 + (534 + 15));
}

void loop() {
}
` },
  divide: { title: 'ორი სახის გაყოფა', code: `void setup() {
  Serial.begin(9600);
  Serial.println(7 / 2);      // მთელი გაყოფა
  Serial.println(7 % 2);      // ნაშთი
  Serial.println(7.0 / 2);    // ათწილადი
  Serial.println(1 / 3 * 3);
  Serial.println(1.0 / 3, 5); // ხუთი ციფრი მძიმის შემდეგ
}

void loop() {
}
` },
  box: { title: 'სამი ცვლადი და მათი ჯამი', code: `void setup() {
  Serial.begin(9600);
  int box1 = 3;
  int box2 = 542;
  int box3 = 51;
  int jami = box1 + box2 + box3;
  Serial.print("ჯამი: ");
  Serial.println(jami);

  box1 = box1 + 100;   // ცვლადში ახალი რიცხვი იწერება
  Serial.print("box1: ");
  Serial.println(box1);
  Serial.print("ჯამი: ");
  Serial.println(jami);  // შეიცვალა თუ არა?
}

void loop() {
}
` },
  overflow: { title: 'როცა რიცხვი ცვლადში აღარ ეტევა', code: `void setup() {
  Serial.begin(9600);
  int x = 32767;        // int ტიპის უდიდესი რიცხვი
  x = x + 1;
  Serial.println(x);

  int tsutebi = 10;
  long cudi = tsutebi * 60 * 1000;    // int-ში ითვლება
  long kargi = tsutebi * 60L * 1000;  // long-ში ითვლება
  Serial.println(cudi);
  Serial.println(kargi);
}

void loop() {
}
` },
  letters: { title: 'ასო, რიცხვი და წინადადება', code: `void setup() {
  Serial.begin(9600);
  char aso = 'a';
  int kodi = aso;            // ასოს რიცხვითი კოდი
  String fraza = "Me var Arduino";
  Serial.println(aso);
  Serial.println(kodi);
  Serial.println((char)(aso + 1));
  Serial.println(fraza);
  Serial.println(fraza.length());
}

void loop() {
}
` },

  compare: { title: 'შედარების პასუხი: 1 ან 0', code: `void setup() {
  Serial.begin(9600);
  int box1 = 5;
  int box2 = 7;
  int box3 = 5;
  Serial.println(box1 == box2);
  Serial.println(box1 == box3);
  Serial.println(box1 != box2);
  Serial.println(box1 < box2);
}

void loop() {
}
` },
  greenhouse: { title: 'სათბური: გათბობა თუ გაგრილება?', first: 'blocks', blocks: program([], [set('ტემპერატურა', b('dice', {}, { A: 0, B: 40 })), b('serial_value', { T: 'ტემპერატურა' }, { V: get('ტემპერატურა') }), b('if_else', {}, { IF: b('compare', { OP: '>' }, { A: get('ტემპერატურა'), B: 30 }) }, { DO: [b('serial_text', { T: 'გაგრილება' })], ELSE: [b('if_else', {}, { IF: b('compare', { OP: '<' }, { A: get('ტემპერატურა'), B: 10 }) }, { DO: [b('serial_text', { T: 'გათბობა' })], ELSE: [b('serial_text', { T: 'ყველაფერი რიგზეა' })] })] }), wait(1)], ['ტემპერატურა']), code: `void setup() {
  Serial.begin(9600);
  randomSeed(analogRead(A7));
}

void loop() {
  int temperatura = random(0, 41);  // სენსორის ნაცვლად
  Serial.println(temperatura);

  if (temperatura > 30) {
    Serial.println("გაგრილება");
  } else if (temperatura < 10) {
    Serial.println("გათბობა");
  } else {
    Serial.println("ყველაფერი რიგზეა");
  }
  delay(1000);
}
` },
  traps: { title: 'სამი ხშირი შეცდომა', code: `void setup() {
  Serial.begin(9600);
  int t = 5;

  if (10 < t < 30) Serial.println("1: 5 არის 10-სა და 30-ს შორის?");
  if (10 < t && t < 30) Serial.println("ეს არ დაიბეჭდება");

  if (t = 30) Serial.println("2: 5 უდრის 30-ს?");
  Serial.println(t);

  if (t > 100);
  {
    Serial.println("3: 30 მეტია 100-ზე?");
  }
}

void loop() {
}
` },

  clock: { title: 'როდის დამთავრდება გაკვეთილები?', code: `void setup() {
  Serial.begin(9600);
  int saati = 3;
  int gasvlisDro = 7;

  while (saati != gasvlisDro) {
    Serial.print(saati);
    Serial.println(" საათია, ჯერ ადრეა");
    saati = saati + 1;
  }
  Serial.println("წასვლის დროა!");
}

void loop() {
}
` },
  forloop: { title: 'ათი რიცხვი ერთი ხაზით', first: 'blocks', blocks: program([b('count', { VAR: { id: 'i' } }, { A: 1, B: 10, S: 1 }, { DO: [b('serial_value', { T: 'i' }, { V: get('i') })] }), b('serial_text', { T: 'დასრულდა' })], [note('აქ ბრძანება არ არის')], ['i']), code: `void setup() {
  Serial.begin(9600);
  for (int i = 1; i <= 10; i++) {
    Serial.println(i);
  }
  Serial.println("დასრულდა");
}

void loop() {
}
` },
  scope: { title: 'ცვლადი, რომელიც მხოლოდ setup-ში არსებობს', broken: true, code: `void setup() {
  Serial.begin(9600);
  int count = 0;
}

void loop() {
  Serial.println(count);
  count++;
  delay(500);
}
` },
  shared: { title: 'გლობალური ცვლადი', code: `int count = 0;   // გლობალური ცვლადი

void setup() {
  Serial.begin(9600);
  Serial.print("setup, count = ");
  Serial.println(count);
  count++;
}

void loop() {
  Serial.print("loop, count = ");
  Serial.println(count);
  count++;
  delay(500);
}
` },
  sine: { title: 'სინუსოიდა პლოტერზე', view: 'plot', labels: { x: 'დრო, წმ', y: 'y' }, code: `float x = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.print("sin:");
  Serial.println(sin(x));
  x += 0.1;
  if (x > 2 * PI) x -= 2 * PI;
  delay(20);
}
` },
  stars: { title: 'ციკლი ციკლში', code: `void setup() {
  Serial.begin(9600);
  for (int xazi = 1; xazi <= 6; xazi++) {
    for (int i = 0; i < xazi; i++) {
      Serial.print("* ");
    }
    Serial.println();
  }
}

void loop() {
}
` },

  echo: { title: 'რას იღებს დაფა, როცა ტექსტს ვაგზავნით?', code: `void setup() {
  Serial.begin(9600);
  Serial.println("რამე დაწერე და გამოაგზავნე");
}

void loop() {
  if (Serial.available() > 0) {
    char c = Serial.read();
    Serial.print(c);
    Serial.print("\\tკოდი: ");
    Serial.println((byte)c);
  }
}
` },
  lampcmd: { title: 'შუქდიოდი ბრძანებით: 1 ან 0', first: 'blocks', blocks: program([b('serial_text', { T: 'დაწერე 1 ან 0' })], [b('if_do', {}, { IF: b('serial_has') }, { DO: [set('ბრძანება', b('serial_number')), b('if_else', {}, { IF: b('compare', { OP: '==' }, { A: get('ბრძანება'), B: 1 }) }, { DO: [led('HIGH'), b('serial_text', { T: 'ჩაირთო' })], ELSE: [led('LOW'), b('serial_text', { T: 'გამოირთო' })] })] })], ['ბრძანება']), code: `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println("დაწერე 1 ან 0");
}

void loop() {
  if (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '1') {
      digitalWrite(13, HIGH);
      Serial.println("ჩაირთო");
    }
    if (c == '0') {
      digitalWrite(13, LOW);
      Serial.println("გამოირთო");
    }
  }
}
` },
  tempo: { title: 'ციმციმის სიჩქარე მონიტორიდან', code: `unsigned long dro = 1000;   // დაყოვნება მილიწამებში

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println("დაწერე რიცხვი, მაგალითად 200");
}

void loop() {
  if (Serial.available() > 0) {
    long x = Serial.parseInt();
    while (Serial.available() > 0) Serial.read();  // ხაზის ბოლო
    if (x > 0) dro = x;
    Serial.print("დაყოვნება: ");
    Serial.println(dro);
  }
  digitalWrite(13, HIGH);
  delay(dro);
  digitalWrite(13, LOW);
  delay(dro);
}
` },
  bigger: { title: 'რომელი რიცხვია მეტი?', code: `const int LED1 = 3;
const int LED2 = 5;

// რიცხვის მიღებას ელოდება და შემდეგ კითხულობს
float ricxvi() {
  while (Serial.available() == 0) {
  }
  float x = Serial.parseFloat();
  delay(5);
  while (Serial.available() > 0) Serial.read();
  return x;
}

void setup() {
  Serial.begin(9600);
  pinMode(LED1, OUTPUT);
  pinMode(LED2, OUTPUT);
}

void loop() {
  Serial.println("პირველი რიცხვი?");
  float a = ricxvi();
  Serial.println("მეორე რიცხვი?");
  float b = ricxvi();

  digitalWrite(LED1, a >= b);  // პირველი მეტია ან ტოლია
  digitalWrite(LED2, b >= a);  // მეორე მეტია ან ტოლია
}
` },
};
