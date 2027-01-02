import { b, get, led, note, pin, program, set, wait, type Blocks } from '../blocks/samples';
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
  ledpin: { title: 'შუქდიოდი D3 ფეხზე', view: 'none', first: 'blocks', blocks: program([], [pin('3', 'HIGH'), wait(1), pin('3', 'LOW'), wait(1)]), code: `const int LED = 3;   // შუქდიოდის ფეხი

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(1000);
  digitalWrite(LED, LOW);
  delay(1000);
}
` },
  crossing: { title: 'გადასასვლელის შუქნიშანი', view: 'none', code: `const int LED = 3;   // ორივე შუქდიოდი ამ ფეხზეა

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);  // პირველი ანათებს
  delay(500);
  digitalWrite(LED, LOW);   // მეორე ანათებს
  delay(500);
}
` },
  blinkc: { title: 'ციმციმი სუფთა C ენაზე', view: 'none', lang: 'c', code: `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  DDRB |= (1 << PB5);     // D13 გამოსავალია
  while (1) {
    PORTB ^= (1 << PB5);  // დონე იცვლება
    _delay_ms(500);
  }
}
` },
  potread: { title: 'A0 ფეხზე არსებული ძაბვა', first: 'blocks', blocks: program([], [b('serial_value', { T: 'n' }, { V: b('analog_raw', { PIN: 'A0' }) }), b('serial_value', { T: 'U' }, { V: b('analog_volts', { PIN: 'A0' }) }), wait(300, 'ms')]), code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(A0);      // 0-დან 1023-მდე
  float u = n * 5.0 / 1024;    // ვოლტებში
  Serial.print("n = ");
  Serial.print(n);
  Serial.print("\\tU = ");
  Serial.println(u);
  delay(300);
}
` },
  average: { title: 'ერთი გაზომვა და 32 გაზომვის საშუალო', view: 'plot', labels: { x: 'დრო, წმ', y: 'n' }, code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  int erti = analogRead(A0);

  long jami = 0;
  for (int i = 0; i < 32; i++) {
    jami += analogRead(A0);
  }
  float sashualo = jami / 32.0;

  Serial.print("ერთი:");
  Serial.print(erti);
  Serial.print(",საშუალო:");
  Serial.println(sashualo);
  delay(50);
}
` },
  air: { title: 'ფეხი, რომელსაც არაფერი უერთდება', view: 'plot', labels: { x: 'დრო, წმ', y: 'n' }, code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.print("A7:");
  Serial.println(analogRead(A7));
  delay(10);
}
` },
  adcreg: { title: 'გაზომვა რეგისტრებით', code: `// ერთი გაზომვა analogRead ბრძანების გარეშე
int gazomva(byte arxi) {
  ADMUX = (1 << REFS0) | arxi;       // 5 V და არხის ნომერი
  ADCSRA |= (1 << ADSC);             // გაზომვა დაიწყოს
  while (ADCSRA & (1 << ADSC)) {     // სანამ არ დასრულდება
  }
  return ADC;                        // ათბიტიანი შედეგი
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  unsigned long t = micros();
  int n = gazomva(0);
  t = micros() - t;
  Serial.print(n);
  Serial.print("\\tდრო, მიკროწამი: ");
  Serial.println(t);
  delay(500);
}
` },
  potblink: { title: 'ციმციმის სიჩქარე სახელურით', view: 'none', first: 'blocks', blocks: program([], [set('დაყოვნება', b('rescale', {}, { X: b('analog_raw', { PIN: 'A0' }), A: 0, B: 1023, C: 50, D: 1000 })), pin('3', 'HIGH'), b('wait', { U: 'ms' }, { T: get('დაყოვნება') }), pin('3', 'LOW'), b('wait', { U: 'ms' }, { T: get('დაყოვნება') })], ['დაყოვნება']), code: `const int LED = 3;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = analogRead(A0);
  int dro = map(n, 0, 1023, 50, 1000);  // მილიწამები

  digitalWrite(LED, HIGH);
  delay(dro);
  digitalWrite(LED, LOW);
  delay(dro);
}
` },
  uptime: { title: 'რამდენი ხანია, რაც დაფა ჩართულია?', code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println(millis());
  delay(1000);
}
` },
  potmillis: { title: 'ციმციმი delay ბრძანების გარეშე', view: 'none', first: 'blocks', blocks: program([], [set('დაყოვნება', b('rescale', {}, { X: b('analog_raw', { PIN: 'A0' }), A: 0, B: 1023, C: 50, D: 1000 })), b('if_do', {}, { IF: b('compare', { OP: '>=' }, { A: b('arith', { OP: '-' }, { A: b('clock_ms', { U: 'ms' }), B: get('ბოლო') }), B: get('დაყოვნება') }) }, { DO: [set('ბოლო', b('clock_ms', { U: 'ms' })), pin('3', 'FLIP')] })], ['დაყოვნება', 'ბოლო']), code: `const int LED = 3;
unsigned long bolo = 0;   // როდის შეიცვალა შუქდიოდი ბოლოს

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = analogRead(A0);
  unsigned int dro = map(n, 0, 1023, 50, 1000);

  if (millis() - bolo >= dro) {
    bolo = millis();
    digitalWrite(LED, !digitalRead(LED));
  }
}
` },
  tworhythms: { title: 'ორი შუქდიოდი ორი რიტმით', view: 'none', code: `const int LED1 = 3;
const int LED2 = 5;
unsigned long bolo1 = 0;
unsigned long bolo2 = 0;

void setup() {
  pinMode(LED1, OUTPUT);
  pinMode(LED2, OUTPUT);
}

void loop() {
  unsigned long axla = millis();

  if (axla - bolo1 >= 300) {   // პირველი რიტმი
    bolo1 = axla;
    digitalWrite(LED1, !digitalRead(LED1));
  }
  if (axla - bolo2 >= 700) {   // მეორე რიტმი
    bolo2 = axla;
    digitalWrite(LED2, !digitalRead(LED2));
  }
}
` },
  rollover: { title: 'რა ხდება მთვლელის გადავსებისას?', code: `void setup() {
  Serial.begin(9600);
  unsigned long bolo = 4294967000UL;  // გადავსებამდე 296 ms რჩება
  unsigned long axla = 704;           // გავიდა 1000 ms
  Serial.println(axla - bolo);

  axla = 4294967100UL;                // გავიდა მხოლოდ 100 ms
  Serial.println(axla - bolo >= 1000);   // სწორი ჩანაწერი
  Serial.println(axla >= bolo + 1000);   // მცდარი ჩანაწერი
}

void loop() {
}
` },
  btnled: { title: 'შუქდიოდი ანთია, სანამ ღილაკს აჭერ', view: 'none', first: 'blocks', blocks: program([], [b('if_else', {}, { IF: b('button_down', { PIN: '2' }) }, { DO: [pin('3', 'HIGH')], ELSE: [pin('3', 'LOW')] })]), code: `const int GILAKI = 2;
const int LED = 3;

void setup() {
  pinMode(GILAKI, INPUT_PULLUP);  // შიდა ამწევი რეზისტორი
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(GILAKI) == LOW) {   // დაჭერილია
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
` },
  btncount: { title: 'დაჭერების დათვლა რხევამაქრის გარეშე', code: `const int GILAKI = 2;
int wina = HIGH;   // წინა წაკითხული დონე
int n = 0;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
}

void loop() {
  int axla = digitalRead(GILAKI);

  if (axla == LOW && wina == HIGH) {  // დაჭერის მომენტი
    n++;
    Serial.println(n);
  }
  wina = axla;
}
` },
  debounce: { title: 'დაჭერების დათვლა რხევამაქრით', code: `const int GILAKI = 2;
const int LED = 3;
const int PAUZA = 20;        // რამდენი ms უნდა იყოს დონე უცვლელი

int wina = HIGH;             // წინა წაკითხული დონე
int mdgomareoba = HIGH;      // დადასტურებული დონე
unsigned long bolo = 0;      // როდის შეიცვალა დონე ბოლოს
int n = 0;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  int axla = digitalRead(GILAKI);

  if (axla != wina) {        // დონე შეიცვალა, თვლა თავიდან იწყება
    wina = axla;
    bolo = millis();
  }
  if (millis() - bolo >= PAUZA && axla != mdgomareoba) {
    mdgomareoba = axla;
    if (mdgomareoba == LOW) {
      n++;
      Serial.println(n);
      digitalWrite(LED, !digitalRead(LED));
    }
  }
}
` },
  fade: { title: 'სიკაშკაშის თანდათანობითი შეცვლა', view: 'none', first: 'blocks', blocks: program([], [b('count', { VAR: { id: 'სიკაშკაშე' } }, { A: 0, B: 255, S: 1 }, { DO: [b('pin_pwm', { PIN: '3' }, { V: get('სიკაშკაშე') }), wait(6, 'ms')] }), b('count', { VAR: { id: 'სიკაშკაშე' } }, { A: 255, B: 0, S: -1 }, { DO: [b('pin_pwm', { PIN: '3' }, { V: get('სიკაშკაშე') }), wait(6, 'ms')] })], ['სიკაშკაშე']), code: `const int LED = 3;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int x = 0; x <= 255; x++) {   // ინთება
    analogWrite(LED, x);
    delay(6);
  }
  for (int x = 255; x >= 0; x--) {   // ქრება
    analogWrite(LED, x);
    delay(6);
  }
}
` },
  dimmer: { title: 'სიკაშკაშის მართვა სახელურით', view: 'none', first: 'blocks', blocks: program([], [set('სიკაშკაშე', b('rescale', {}, { X: b('analog_raw', { PIN: 'A0' }), A: 0, B: 1023, C: 0, D: 255 })), b('pin_pwm', { PIN: '3' }, { V: get('სიკაშკაშე') })], ['სიკაშკაშე']), code: `const int LED = 3;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = analogRead(A0);                 // 0-დან 1023-მდე
  int x = map(n, 0, 1023, 0, 255);
  analogWrite(LED, x);
}
` },
  pwmvolt: { title: 'დაფა საკუთარ ძაბვას ზომავს', code: `const int PWM_FEXI = 3;

void setup() {
  Serial.begin(9600);
  pinMode(PWM_FEXI, OUTPUT);
}

void loop() {
  for (int x = 0; x <= 255; x += 51) {   // 0, 1, 2, 3, 4 და 5 ვოლტი
    analogWrite(PWM_FEXI, x);
    delay(300);                          // კონდენსატორი იმუხტება
    Serial.print(x * 5.0 / 255);
    Serial.print(" V, გაზომილია ");
    Serial.println(analogRead(A0) * 5.0 / 1024);
    delay(1700);
  }
}
` },
  btnc: { title: 'ღილაკის წაკითხვა სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>

int main(void) {
  DDRD |= (1 << PD3);               // D3 ფეხი გამოსავალია
  PORTD |= (1 << PD2);              // D2 ფეხის ამწევი რეზისტორი ჩაირთო

  while (1) {
    if (!(PIND & (1 << PD2))) {     // D2 ფეხზე 0 V-ია, ღილაკი დაჭერილია
      PORTD |= (1 << PD3);
    } else {
      PORTD &= ~(1 << PD3);
    }
  }
}
` },
  pwmc: { title: 'სიკაშკაშის შეცვლა სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  DDRD |= (1 << PD3);                      // D3 ფეხი გამოსავალია
  TCCR2A = (1 << COM2B1) | (1 << WGM20);   // D3 ფეხს მე-2 ტაიმერი მართავს
  TCCR2B = (1 << CS22);                    // ტაიმერის სიხშირე: 16 MHz / 64

  while (1) {
    for (uint8_t x = 0; x < 255; x++) {
      OCR2B = x;
      _delay_ms(6);
    }
    for (uint8_t x = 255; x > 0; x--) {
      OCR2B = x;
      _delay_ms(6);
    }
  }
}
` },
  week: { title: 'ერთი კვირის ტემპერატურა', code: `int t[7] = {12, 15, 11, 9, 14, 18, 19};   // ორშაბათიდან კვირამდე

void setup() {
  Serial.begin(9600);

  int jami = 0;
  int maqs = 0;                    // უდიდესი ელემენტის ინდექსი
  for (int i = 0; i < 7; i++) {
    jami += t[i];
    if (t[i] > t[maqs]) maqs = i;
  }
  Serial.print("საშუალო: ");
  Serial.println(jami / 7.0);
  Serial.print("ყველაზე თბილი დღე: ");
  Serial.println(maqs + 1);
}

void loop() {}
` },
  running: { title: 'მორბენალი შუქდიოდები', view: 'none', code: `const int N = 4;
const int LEDS[N] = {7, 6, 5, 4};   // მარცხნიდან მარჯვნივ

void setup() {
  for (int i = 0; i < N; i++) {
    pinMode(LEDS[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < N; i++) {
    digitalWrite(LEDS[i], HIGH);
    delay(150);
    digitalWrite(LEDS[i], LOW);
  }
}
` },
  runpot: { title: 'წინ და უკან, სიჩქარე სახელურით', view: 'none', code: `const int N = 4;
const int LEDS[N] = {7, 6, 5, 4};   // მარცხნიდან მარჯვნივ

int i = 0;             // რომელი შუქდიოდი ანთია
int nabiji = 1;        // 1: მარჯვნივ, -1: მარცხნივ

void setup() {
  for (int k = 0; k < N; k++) pinMode(LEDS[k], OUTPUT);
}

void loop() {
  digitalWrite(LEDS[i], HIGH);
  delay(30 + analogRead(A0) / 2);
  digitalWrite(LEDS[i], LOW);

  i += nabiji;
  if (i == 0 || i == N - 1) nabiji = -nabiji;   // ბოლოში მიმართულება იცვლება
}
` },
  patterns: { title: 'განათების სურათები მასივში', view: 'none', lang: 'c', code: `#include <avr/io.h>
#include <util/delay.h>

const uint8_t KADRI[] = {
  0b0001, 0b0011, 0b0111, 0b1111,
  0b1110, 0b1100, 0b1000, 0b0000
};
const uint8_t N = sizeof(KADRI);

int main(void) {
  DDRD |= 0b11110000;                 // D4–D7 გამოსავალია

  while (1) {
    for (uint8_t i = 0; i < N; i++) {
      PORTD = (PORTD & 0b00001111) | (KADRI[i] << 4);
      _delay_ms(150);
    }
  }
}
` },
  sos: { title: 'SOS სიგნალი ფუნქციებით', view: 'none', code: `const int ERTI = 200;          // წერტილის ხანგრძლივობა, ms

void anteba(int dro) {         // ანთება და მოკლე პაუზა
  digitalWrite(LED_BUILTIN, HIGH);
  delay(dro);
  digitalWrite(LED_BUILTIN, LOW);
  delay(ERTI);
}

void aso(int dro) {            // ასო სამი ერთნაირი ნიშნით
  for (int i = 0; i < 3; i++) anteba(dro);
  delay(2 * ERTI);
}

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  aso(ERTI);                   // S: სამი წერტილი
  aso(3 * ERTI);               // O: სამი ტირე
  aso(ERTI);                   // S: სამი წერტილი
  delay(4 * ERTI);
}
` },
  returns: { title: 'ფუნქციები, რომლებიც პასუხს აბრუნებს', code: `long kvadrati(long x) {
  return x * x;
}

float farenheiti(float c) {
  return c * 1.8 + 32;
}

int udidesi(int a, int b) {
  if (a > b) return a;
  return b;
}

void setup() {
  Serial.begin(9600);
  Serial.println(kvadrati(12));
  Serial.println(kvadrati(3) + kvadrati(4));
  Serial.println(farenheiti(36.6));
  Serial.println(udidesi(8, udidesi(15, 11)));
}

void loop() {}
` },
  copy: { title: 'ასლი და ნამდვილი ცვლადი', code: `void asli(int x) {        // x არგუმენტის ასლია
  x = x + 10;
}

void namdvili(int &x) {   // x იგივე ცვლადია
  x = x + 10;
}

void setup() {
  Serial.begin(9600);
  int n = 5;
  asli(n);
  Serial.println(n);
  namdvili(n);
  Serial.println(n);
}

void loop() {}
` },
  stepled: { title: 'ყოველ დაჭერაზე შემდეგი შუქდიოდი', view: 'none', code: `const int GILAKI = 2;
const int N = 3;
const int LEDS[N] = {6, 5, 4};   // მარცხნიდან მარჯვნივ
const int PAUZA = 20;

// აბრუნებს true-ს მხოლოდ დაჭერის მომენტში, რხევის გარეშე
bool daachires() {
  static int wina = HIGH, mdgomareoba = HIGH;
  static unsigned long bolo = 0;
  int axla = digitalRead(GILAKI);

  if (axla != wina) {
    wina = axla;
    bolo = millis();
  }
  if (millis() - bolo >= PAUZA && axla != mdgomareoba) {
    mdgomareoba = axla;
    return mdgomareoba == LOW;
  }
  return false;
}

// მხოლოდ ერთ შუქდიოდს ანთებს, დანარჩენს თიშავს
void aante(int nomeri) {
  for (int i = 0; i < N; i++) {
    digitalWrite(LEDS[i], i == nomeri);
  }
}

int n = 0;

void setup() {
  pinMode(GILAKI, INPUT_PULLUP);
  for (int i = 0; i < N; i++) pinMode(LEDS[i], OUTPUT);
  aante(n);
}

void loop() {
  if (daachires()) {
    n = (n + 1) % N;
    aante(n);
  }
}
` },
  dice: { title: 'ათი შემთხვევითი რიცხვი', code: `void setup() {
  Serial.begin(9600);
  // randomSeed(analogRead(A0));

  for (int i = 0; i < 10; i++) {
    Serial.print(random(1, 7));   // 1-დან 6-მდე
    Serial.print(" ");
  }
  Serial.println();
}

void loop() {}
` },
  menu: { title: 'არჩევანი switch ბრძანებით', code: `void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.println("1: ანთება, 0: ჩაქრობა, t: შეცვლა");
}

void loop() {
  if (Serial.available() == 0) return;
  char c = Serial.read();

  switch (c) {
    case '1':
      digitalWrite(LED_BUILTIN, HIGH);
      break;
    case '0':
      digitalWrite(LED_BUILTIN, LOW);
      break;
    case 't':
      digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
      break;
    case '\\n':                // ხაზის ბოლო
      break;
    default:
      Serial.println("ასეთი ბრძანება არ არის");
  }
}
` },
  guess: { title: 'გამოიცანი რიცხვი!', code: `const int ZGVARI = 100;    // უდიდესი რიცხვი
const int CDEBI = 7;       // რამდენი ცდა აქვს მოთამაშეს

int saidumlo;              // ჩაფიქრებული რიცხვი
int cda;                   // მერამდენე ცდაა

void axali_tamashi() {
  saidumlo = random(1, ZGVARI + 1);
  cda = 0;
  Serial.println("ჩავიფიქრე რიცხვი 1-დან 100-მდე. გაქვს 7 ცდა.");
}

int pasuxi() {
  while (Serial.available() == 0) {}               // პასუხს ველოდებით
  int x = Serial.parseInt();
  while (Serial.available() > 0) Serial.read();    // ხაზის ბოლო
  return x;
}

// აბრუნებს true-ს, თუ თამაში დასრულდა
bool sheamowme(int x) {
  cda++;
  Serial.print(x);
  if (x == saidumlo) {
    Serial.print(": გამოიცანი! ცდების რაოდენობა: ");
    Serial.println(cda);
    return true;
  }
  if (x < saidumlo) Serial.println(": ჩემი რიცხვი მეტია");
  else Serial.println(": ჩემი რიცხვი ნაკლებია");

  if (cda == CDEBI) {
    Serial.print("ცდები ამოიწურა. რიცხვი იყო ");
    Serial.println(saidumlo);
    return true;
  }
  return false;
}

void setup() {
  Serial.begin(9600);
  randomSeed(analogRead(A0));
  axali_tamashi();
}

void loop() {
  if (sheamowme(pasuxi())) axali_tamashi();
}
` },
  lcg: { title: 'საკუთარი შემთხვევითი რიცხვები', code: `unsigned long x = 1;   // საწყისი რიცხვი

long chemi() {
  x = (unsigned long long)x * 16807 % 2147483647;
  return x;
}

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 4; i++) {
    Serial.print(chemi());
    Serial.print("  ");
    Serial.println(random());
  }
}

void loop() {}
` },
  traffic: { title: 'მარტივი შუქნიშანი', view: 'none', code: `const int WITELI = 6, YVITELI = 5, MWVANE = 4;

void aante(int fexi, int dro) {
  digitalWrite(fexi, HIGH);
  delay(dro);
  digitalWrite(fexi, LOW);
}

void setup() {
  pinMode(WITELI, OUTPUT);
  pinMode(YVITELI, OUTPUT);
  pinMode(MWVANE, OUTPUT);
}

void loop() {
  aante(WITELI, 3000);
  aante(YVITELI, 1000);
  aante(MWVANE, 3000);
  aante(YVITELI, 1000);
}
` },
  crosswalk: { title: 'შუქნიშანი ფეხით მოსიარულის ღილაკით', view: 'none', code: `enum Mdgomareoba { MANQANEBI, YVITELI, QVEITEBI, CIMCIMI };

const int GILAKI = 2;
const int M_WITELI = 6, M_YVITELI = 5, M_MWVANE = 4;   // მანქანებისთვის
const int Q_WITELI = A0, Q_MWVANE = A1;                // ფეხით მოსიარულეებისთვის

Mdgomareoba axla;              // ახლანდელი მდგომარეობა
unsigned long dawyeba = 0;     // როდის დაიწყო ის
bool motxovna = false;         // დააჭირა თუ არა ვინმემ ღილაკს

void shuqebi(bool mw, bool my, bool mm, bool qw, bool qm) {
  digitalWrite(M_WITELI, mw);
  digitalWrite(M_YVITELI, my);
  digitalWrite(M_MWVANE, mm);
  digitalWrite(Q_WITELI, qw);
  digitalWrite(Q_MWVANE, qm);
}

// ახალ მდგომარეობაში გადასვლა
void gadadi(Mdgomareoba m) {
  axla = m;
  dawyeba = millis();
  switch (m) {
    case MANQANEBI: shuqebi(0, 0, 1, 1, 0); break;
    case YVITELI:   shuqebi(0, 1, 0, 1, 0); break;
    case QVEITEBI:  shuqebi(1, 0, 0, 0, 1); motxovna = false; break;
    case CIMCIMI:   break;
  }
}

void setup() {
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(M_WITELI, OUTPUT);
  pinMode(M_YVITELI, OUTPUT);
  pinMode(M_MWVANE, OUTPUT);
  pinMode(Q_WITELI, OUTPUT);
  pinMode(Q_MWVANE, OUTPUT);
  gadadi(MANQANEBI);
}

void loop() {
  unsigned long gavida = millis() - dawyeba;
  if (digitalRead(GILAKI) == LOW && axla != QVEITEBI) motxovna = true;

  switch (axla) {
    case MANQANEBI:
      if (motxovna && gavida >= 5000) gadadi(YVITELI);
      break;
    case YVITELI:
      if (gavida >= 2000) gadadi(QVEITEBI);
      break;
    case QVEITEBI:
      if (gavida >= 5000) gadadi(CIMCIMI);
      break;
    case CIMCIMI:
      digitalWrite(Q_MWVANE, gavida / 250 % 2);
      if (gavida >= 2000) gadadi(MANQANEBI);
      break;
  }
}
` },
  crossc: { title: 'შუქნიშნის ცხრილი სუფთა C ენაზე', view: 'none', lang: 'c', code: `#include <avr/io.h>
#include <util/delay.h>

typedef struct {
  uint8_t d, c;       // რა იწერება PORTD და PORTC რეგისტრებში
  uint16_t ms;        // რამდენ ხანს გრძელდება
} Nabiji;

const Nabiji GEGMA[] = {
  {1 << PD4, 1 << PC0, 5000},   // მანქანებს მწვანე, ფეხით მოსიარულეებს წითელი
  {1 << PD5, 1 << PC0, 2000},   // ყვითელი და წითელი
  {1 << PD6, 1 << PC1, 5000}    // წითელი და მწვანე
};

int main(void) {
  DDRD |= (1 << PD4) | (1 << PD5) | (1 << PD6);
  DDRC |= (1 << PC0) | (1 << PC1);

  while (1) {
    for (uint8_t i = 0; i < 3; i++) {
      PORTD = GEGMA[i].d | (1 << PD2);              // D2-ის ამწევი რეზისტორი
      PORTC = GEGMA[i].c;
      for (uint16_t t = 0; t < GEGMA[i].ms; t++) _delay_ms(1);
      if (i == 0) while (PIND & (1 << PD2)) {}      // ღილაკს ველოდებით
    }
  }
}
` },
  photoread: { title: 'რას კითხულობს დაფა სინათლის სენსორიდან?', view: 'plot', code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println(analogRead(A0));
  delay(100);
}
` },
  nightlamp: { title: 'რაც უფრო ბნელა, მით უფრო კაშკაშაა', view: 'none', code: `const int SENSORI = A0;
const int LED = 3;
const int BNELI = 200;     // რას კითხულობს დაფა სიბნელეში
const int NATELI = 800;    // რას კითხულობს კარგ განათებაზე

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = constrain(analogRead(SENSORI), BNELI, NATELI);
  analogWrite(LED, map(n, BNELI, NATELI, 255, 0));
}
` },
  onethr: { title: 'ღამის სანათი ერთი ზღვრით', code: `const int LED = 3;
const int ZGVARI = 300;

int wina = LOW;       // შუქდიოდის წინა მდგომარეობა
int k = 0;            // რამდენჯერ გადაირთო

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int axla = analogRead(A0) < ZGVARI;   // ბნელა?
  digitalWrite(LED, axla);

  if (axla != wina) {
    wina = axla;
    k++;
    Serial.println(k);
  }
  delay(20);
}
` },
  twothr: { title: 'ღამის სანათი ორი ზღვრით', code: `const int LED = 3;
const int CHARTVA = 300;     // ამაზე ნაკლები: შუქდიოდი ინთება
const int GAMORTVA = 400;    // ამაზე მეტი: შუქდიოდი ქრება

int wina = LOW;
int k = 0;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = analogRead(A0);
  int axla = wina;                 // შუალედში არაფერი იცვლება
  if (n < CHARTVA) axla = HIGH;
  if (n > GAMORTVA) axla = LOW;
  digitalWrite(LED, axla);

  if (axla != wina) {
    wina = axla;
    k++;
    Serial.println(k);
  }
  delay(20);
}
` },
  lightalarm: { title: 'რაც უფრო ნათელია, მით უფრო ხშირია სიგნალი', view: 'none', code: `const int SENSORI = A0;
const int DINAMIKI = 8;
const int ZGVARI = 300;

void setup() {
  pinMode(DINAMIKI, OUTPUT);
}

void loop() {
  int n = analogRead(SENSORI);
  if (n > ZGVARI) {
    tone(DINAMIKI, 1000, 60);                     // 1000 Hz, 60 ms
    delay(map(n, ZGVARI, 1023, 700, 100));        // პაუზა სიგნალებს შორის
  }
}
` },
  luxmeter: { title: 'განათების გამოთვლა ლუქსებში', code: `const float R2 = 10000;      // წრედის რეზისტორი, Ω
const float R10 = 10000;     // ფოტორეზისტორი 10 lx განათებაზე, Ω
const float GAMMA = 0.7;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(A0);
  float r = R2 * (1024.0 / n - 1);             // ფოტორეზისტორის წინაღობა
  float lx = 10 * pow(r / R10, -1 / GAMMA);
  Serial.print(r);
  Serial.print(" Ohm, ");
  Serial.print(lx);
  Serial.println(" lx");
  delay(500);
}
` },
  thermo1: { title: 'ტემპერატურა ერთი გაზომვით', code: `const float R2 = 10000;      // წრედის რეზისტორი, Ω
const float R25 = 10000;     // თერმისტორი 25 °C-ზე, Ω
const float B = 3950;        // თერმისტორის მუდმივა, K

void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(A0);
  float r = R2 * (1024.0 / n - 1);
  float k = 1 / (log(r / R25) / B + 1 / 298.15);    // კელვინი
  Serial.println(k - 273.15);                       // °C
  delay(300);
}
` },
  thermo: { title: 'თერმომეტრი სამი ერთეულითა და გაფრთხილებით', code: `const int LED = 3;
const float R2 = 10000, R25 = 10000, B = 3950;
const float SHESWOREBA = 0.0;      // დაკალიბრების შესწორება, °C
const float CXELA = 30, GAGRILDA = 28;

char erteuli = 'c';                // c, k ან f
unsigned long bolo = 0;

// 32 გაზომვის საშუალო
float sashualo() {
  long jami = 0;
  for (int i = 0; i < 32; i++) jami += analogRead(A0);
  return jami / 32.0;
}

// ტემპერატურა ცელსიუსებში
float temperatura() {
  float r = R2 * (1024.0 / sashualo() - 1);
  return 1 / (log(r / R25) / B + 1 / 298.15) - 273.15 + SHESWOREBA;
}

void dabechdva(float c) {
  switch (erteuli) {
    case 'k': Serial.print(c + 273.15, 1);   Serial.println(" K");  break;
    case 'f': Serial.print(c * 1.8 + 32, 1); Serial.println(" °F"); break;
    default:  Serial.print(c, 1);            Serial.println(" °C");
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (Serial.available() > 0) {
    char x = Serial.read();
    if (x == 'c' || x == 'k' || x == 'f') erteuli = x;
  }
  if (millis() - bolo >= 500) {
    bolo = millis();
    float c = temperatura();
    dabechdva(c);
    if (c > CXELA) digitalWrite(LED, HIGH);
    if (c < GAGRILDA) digitalWrite(LED, LOW);
  }
}
` },
  thermotab: { title: 'ფორმულა და ცხრილი: რომელია სწრაფი?', code: `// რას კითხულობს დაფა 0, 10, 20, … 60 °C-ზე
const int T[7] = {235, 339, 454, 568, 669, 754, 820};

// ტემპერატურა მეათედ გრადუსებში
int cxrilit(int n) {
  int i = 0;
  while (i < 5 && n > T[i + 1]) i++;
  return i * 100 + (long)(n - T[i]) * 100 / (T[i + 1] - T[i]);
}

float formulit(int n) {
  return 1 / (log(1024.0 / n - 1) / 3950 + 1 / 298.15) - 273.15;
}

void setup() {
  Serial.begin(9600);
  int n = analogRead(A0);

  unsigned long t0 = micros();
  float f = formulit(n);
  unsigned long t1 = micros();
  int c = cxrilit(n);
  unsigned long t2 = micros();

  Serial.print(f);
  Serial.print(" °C, ");
  Serial.print(t1 - t0);
  Serial.println(" us");
  Serial.print(c / 10.0);
  Serial.print(" °C, ");
  Serial.print(t2 - t1);
  Serial.println(" us");
}

void loop() {}
` },
  dimlamp: { title: 'ნათურის სიკაშკაშე სახელურით', view: 'none', code: `const int CHAMKETI = 3;     // ველის ტრანზისტორის ჩამკეტი

void setup() {
  pinMode(CHAMKETI, OUTPUT);
}

void loop() {
  analogWrite(CHAMKETI, analogRead(A0) / 4);
}
` },
  relaycmd: { title: 'ნათურის ჩართვა მონიტორიდან', code: `const int RELE = A1;       // რელეს ტრანზისტორი

void setup() {
  Serial.begin(9600);
  pinMode(RELE, OUTPUT);
  Serial.println("1: ჩართვა, 0: გამორთვა");
}

void loop() {
  if (Serial.available() == 0) return;
  char c = Serial.read();

  if (c == '1') {
    digitalWrite(RELE, HIGH);
    Serial.println("ჩართულია");
  }
  if (c == '0') {
    digitalWrite(RELE, LOW);
    Serial.println("გამორთულია");
  }
}
` },
  shiftman: { title: 'რვა ბიტის გაგზავნა საკუთარი ფუნქციით', view: 'none', code: `const int LACHI = 10;       // RCLK
const int MONACEMI = 11;    // SER
const int TAQTI = 12;       // SRCLK

void gagzavna(byte x) {
  for (int i = 0; i < 8; i++) {             // ჯერ უმცროსი ბიტი
    digitalWrite(MONACEMI, bitRead(x, i));
    digitalWrite(TAQTI, HIGH);              // ბიტი რეგისტრში შედის
    digitalWrite(TAQTI, LOW);
  }
}

void setup() {
  pinMode(LACHI, OUTPUT);
  pinMode(MONACEMI, OUTPUT);
  pinMode(TAQTI, OUTPUT);
}

void loop() {
  for (int n = 0; n < 256; n++) {
    digitalWrite(LACHI, LOW);
    gagzavna(n);
    digitalWrite(LACHI, HIGH);              // რვავე გამოსავალი იცვლება
    delay(300);
  }
}
` },
  shiftrun: { title: 'მორბენალი შუქდიოდი shiftOut ბრძანებით', view: 'none', code: `const int LACHI = 10, MONACEMI = 11, TAQTI = 12;

void achvene(byte x) {
  digitalWrite(LACHI, LOW);
  shiftOut(MONACEMI, TAQTI, LSBFIRST, x);
  digitalWrite(LACHI, HIGH);
}

void setup() {
  pinMode(LACHI, OUTPUT);
  pinMode(MONACEMI, OUTPUT);
  pinMode(TAQTI, OUTPUT);
}

void loop() {
  for (int i = 0; i < 7; i++) {
    achvene(1 << i);
    delay(100);
  }
  for (int i = 7; i > 0; i--) {
    achvene(1 << i);
    delay(100);
  }
}
` },
  shiftanim: { title: 'კიდიდან ცენტრისკენ და უკან', view: 'none', code: `const int LACHI = 10, MONACEMI = 11, TAQTI = 12;

void achvene(byte x) {
  digitalWrite(LACHI, LOW);
  shiftOut(MONACEMI, TAQTI, LSBFIRST, x);
  digitalWrite(LACHI, HIGH);
}

void setup() {
  pinMode(LACHI, OUTPUT);
  pinMode(MONACEMI, OUTPUT);
  pinMode(TAQTI, OUTPUT);
}

void loop() {
  for (int i = 0; i < 3; i++) {             // კიდიდან ცენტრისკენ
    achvene((1 << i) | (1 << (7 - i)));
    delay(150);
  }
  for (int i = 3; i > 0; i--) {             // ცენტრიდან კიდისკენ
    achvene((1 << i) | (1 << (7 - i)));
    delay(150);
  }
}
` },
  shiftspeed: { title: 'რამდენი დრო სჭირდება რვა ბიტს?', code: `const int LACHI = 10, MONACEMI = 11, TAQTI = 12;

// იგივე გაგზავნა PORTB რეგისტრით: D11 არის PB3, D12 კი PB4
void swrapad(byte x) {
  for (byte m = 1; m; m <<= 1) {
    if (x & m) PORTB |= (1 << PB3); else PORTB &= ~(1 << PB3);
    PORTB |= (1 << PB4);
    PORTB &= ~(1 << PB4);
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(LACHI, OUTPUT);
  pinMode(MONACEMI, OUTPUT);
  pinMode(TAQTI, OUTPUT);

  unsigned long t0 = micros();
  for (int i = 0; i < 100; i++) shiftOut(MONACEMI, TAQTI, LSBFIRST, i);
  unsigned long t1 = micros();
  for (int i = 0; i < 100; i++) swrapad(i);
  unsigned long t2 = micros();

  Serial.print("shiftOut: ");
  Serial.print((t1 - t0) / 100.0);
  Serial.println(" us");
  Serial.print("PORTB: ");
  Serial.print((t2 - t1) / 100.0);
  Serial.println(" us");
}

void loop() {}
` },
  pollbtn: { title: 'ღილაკი მოწმდება წამში ერთხელ', code: `const int GILAKI = 2;
int n = 0;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(GILAKI) == LOW) {
    n++;
    Serial.println(n);
  }
  delay(1000);          // ხანგრძლივი საქმე
}
` },
  intrbtn: { title: 'დაჭერას წყვეტა ამჩნევს', code: `const int GILAKI = 2;
volatile int n = 0;     // ამ ცვლადს წყვეტის ფუნქცია ცვლის
int dabechdili = 0;

void dachera() {
  n++;
}

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(GILAKI), dachera, FALLING);
}

void loop() {
  if (n != dabechdili) {
    dabechdili = n;
    Serial.println(dabechdili);
  }
  delay(1000);          // ხანგრძლივი საქმე
}
` },
  novolatile: { title: 'რატომ არ გრძელდება პროგრამა?', code: `bool dacherilia = false;      // აქ volatile აკლია

void dachera() {
  dacherilia = true;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), dachera, FALLING);
  Serial.println("დააჭირე ღილაკს");
  while (!dacherilia) {}
  Serial.println("დავიწყეთ!");
}

void loop() {}
` },
  intrclean: { title: 'წყვეტა რხევამაქრით', code: `const int GILAKI = 2;
const int LED = 3;
const unsigned long PAUZA = 50;      // ms

volatile int n = 0;
volatile unsigned long bolo = 0;     // ბოლო ფრონტის დრო

void dachera() {
  unsigned long axla = millis();
  if (axla - bolo > PAUZA && digitalRead(GILAKI) == LOW) {
    n++;
    digitalWrite(LED, !digitalRead(LED));
  }
  bolo = axla;
}

int dabechdili = 0;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(GILAKI), dachera, CHANGE);
}

void loop() {
  if (n != dabechdili) {
    dabechdili = n;
    Serial.println(dabechdili);
  }
  delay(1000);                       // ხანგრძლივი საქმე
}
` },
  intrc: { title: 'გარე წყვეტა სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <avr/interrupt.h>

ISR(INT0_vect) {                     // D2 ფეხის წყვეტა
  if (PIND & (1 << PD2)) PORTD &= ~(1 << PD3);
  else PORTD |= (1 << PD3);
}

int main(void) {
  DDRD |= (1 << PD3);
  PORTD |= (1 << PD2);               // ამწევი რეზისტორი
  EICRA |= (1 << ISC00);             // დონის ყოველი ცვლილება
  EIMSK |= (1 << INT0);              // INT0 წყვეტა ნებადართულია
  sei();                             // წყვეტები საერთოდ ნებადართულია

  while (1) {}
}
` },
  tick: { title: 'შუქდიოდი ტაიმერის წყვეტით', code: `// ტაიმერი 1: წყვეტა წამში ორჯერ
void taimeri() {
  noInterrupts();
  TCCR1A = 0;
  TCCR1B = (1 << WGM12) | (1 << CS12);   // OCR1A-მდე თვლა, 16 MHz / 256
  OCR1A = 31249;                         // 62 500 / 2 - 1
  TCNT1 = 0;
  TIMSK1 = (1 << OCIE1A);
  interrupts();
}

ISR(TIMER1_COMPA_vect) {
  digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
}

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  taimeri();
}

void loop() {
  Serial.println("დიდი საქმე");
  delay(3000);
}
` },
  stopwatch: { title: 'წამზომი', code: `const int GILAKI = 2;
const int LED = 3;

volatile unsigned int meatedi = 0;   // წამის მეათედები
volatile bool mushaobs = false;
volatile unsigned long bolo = 0;

// ტაიმერი 1: წყვეტა წამში ათჯერ
ISR(TIMER1_COMPA_vect) {
  if (mushaobs) meatedi++;
}

// ღილაკი: გაშვება და გაჩერება
void dachera() {
  unsigned long t = millis();
  if (t - bolo > 50 && digitalRead(GILAKI) == LOW) {
    if (!mushaobs) meatedi = 0;
    mushaobs = !mushaobs;
    digitalWrite(LED, mushaobs);
  }
  bolo = t;
}

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED, OUTPUT);

  TCCR1A = 0;
  TCCR1B = (1 << WGM12) | (1 << CS11) | (1 << CS10);   // 16 MHz / 64
  OCR1A = 24999;                                       // 250 000 / 10 - 1
  TCNT1 = 0;
  TIMSK1 = (1 << OCIE1A);
  attachInterrupt(digitalPinToInterrupt(GILAKI), dachera, CHANGE);
  Serial.println("დააჭირე ღილაკს");
}

unsigned int wina = 0;

void loop() {
  noInterrupts();
  unsigned int axla = meatedi;       // ორივე ბაიტი ერთად იკითხება
  interrupts();

  if (axla != wina) {
    wina = axla;
    Serial.println(axla / 10.0, 1);
  }
}
` },
  freqmeter: { title: 'სიხშირის მთვლელი', code: `volatile unsigned int impulsi = 0;
volatile unsigned int sixshire = 0;
volatile bool mzadaa = false;

void fronti() {
  impulsi++;
}

ISR(TIMER1_COMPA_vect) {        // ზუსტად წამში ერთხელ
  sixshire = impulsi;
  impulsi = 0;
  mzadaa = true;
}

void setup() {
  Serial.begin(9600);
  TCCR1A = 0;
  TCCR1B = (1 << WGM12) | (1 << CS12);   // 16 MHz / 256
  OCR1A = 62499;
  TCNT1 = 0;
  TIMSK1 = (1 << OCIE1A);
  attachInterrupt(digitalPinToInterrupt(2), fronti, RISING);
}

void loop() {
  if (mzadaa) {
    mzadaa = false;
    noInterrupts();
    unsigned int f = sixshire;
    interrupts();
    Serial.print(f);
    Serial.println(" Hz");
  }
}
` },
  uartsend: { title: 'გამგზავნი', code: `const int SAXELURI = A0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(SAXELURI) / 4;     // 0-დან 255-მდე
  Serial.print(n);
  Serial.print('\\n');                   // რიცხვის დასასრული
  delay(100);
}
` },
  uartrecv: { title: 'მიმღები', code: `const int LED = 3;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (Serial.available() > 0) {
    int n = Serial.parseInt();
    if (Serial.read() == '\\n') {        // რიცხვი სრულად მოვიდა
      analogWrite(LED, n);
    }
  }
}
` },
  uartask: { title: 'გამგზავნი პასუხს ამოწმებს', code: `const int SAXELURI = A0;

void setup() {
  Serial.begin(9600);
  Serial.setTimeout(200);               // პასუხს 200 ms ელოდება
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  int n = analogRead(SAXELURI) / 4;
  Serial.print(n);
  Serial.print('\\n');
  int pasuxi = Serial.parseInt();
  digitalWrite(LED_BUILTIN, pasuxi == n);
  delay(100);
}
` },
  uartans: { title: 'მიმღები პასუხობს', code: `const int LED = 3;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (Serial.available() > 0) {
    int n = Serial.parseInt();
    if (Serial.read() == '\\n') {
      analogWrite(LED, n);
      Serial.print(n);                  // მიღებულ რიცხვს უკან აგზავნის
      Serial.print('\\n');
    }
  }
}
` },
  uartc: { title: 'სერიალური კავშირი სუფთა C ენაზე', lang: 'c', code: `#include <avr/io.h>
#include <util/delay.h>

void gagzavna(char c) {
  while (!(UCSR0A & (1 << UDRE0))) {}   // ბუფერი ცარიელია?
  UDR0 = c;
}

int main(void) {
  UBRR0 = 103;                          // 9600 ბიტი წამში
  UCSR0B = (1 << TXEN0);                // გადამცემი ჩართულია
  UCSR0C = (1 << UCSZ01) | (1 << UCSZ00);   // 8 ბიტი

  while (1) {
    for (char c = 'A'; c <= 'Z'; c++) gagzavna(c);
    gagzavna('\\n');
    _delay_ms(1000);
  }
}
` },
  i2cscan: { title: 'ვინ არის მაგისტრალზე?', code: `#include <Wire.h>

void setup() {
  Serial.begin(9600);
  Wire.begin();                         // ოსტატს მისამართი არ სჭირდება
  for (int a = 1; a < 127; a++) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() == 0) {  // 0: მისამართს უპასუხეს
      Serial.print("მისამართი ");
      Serial.println(a);
    }
  }
  Serial.println("დასასრული");
}

void loop() {}
` },
  i2cmaster: { title: 'ოსტატი', code: `#include <Wire.h>

const int SHEGIRDI = 8;

void setup() {
  Serial.begin(9600);
  Wire.begin();
}

void loop() {
  Wire.requestFrom(SHEGIRDI, 1);        // ერთი ბაიტი მოითხოვა
  if (Wire.available() > 0) {
    byte n = Wire.read();
    Serial.println(n);

    Wire.beginTransmission(SHEGIRDI);
    Wire.write(n % 2);                  // კენტია: 1, ლუწია: 0
    Wire.endTransmission();
  } else {
    Serial.println("პასუხი არ მოვიდა");
  }
  delay(500);
}
` },
  i2cslave: { title: 'შეგირდი', view: 'none', code: `#include <Wire.h>

const int GILAKI = 2;
volatile byte n = 0;                    // რამდენჯერ დააჭირეს
volatile unsigned long bolo = 0;

void dachera() {
  if (millis() - bolo > 50) n++;
  bolo = millis();
}

void motxovna() {                       // ოსტატი მონაცემს ითხოვს
  Wire.write(n);
}

void brdzaneba(int raodenoba) {         // ოსტატმა ბაიტი გამოაგზავნა
  digitalWrite(LED_BUILTIN, Wire.read());
}

void setup() {
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED_BUILTIN, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(GILAKI), dachera, FALLING);
  Wire.begin(8);                        // საკუთარი მისამართი
  Wire.onRequest(motxovna);
  Wire.onReceive(brdzaneba);
}

void loop() {}
` },
  eeboot: { title: 'რამდენჯერ ჩაირთო დაფა?', code: `#include <EEPROM.h>

void setup() {
  Serial.begin(9600);
  byte n = EEPROM.read(0);
  if (n == 255) n = 0;          // ახალ მეხსიერებაში ყველგან 255 წერია
  n++;
  EEPROM.write(0, n);
  Serial.print("ჩართვა ნომერი ");
  Serial.println(n);
}

void loop() {}
` },
  eeread: { title: 'სხვა პროგრამა იმავე ბაიტს კითხულობს', code: `#include <EEPROM.h>

void setup() {
  Serial.begin(9600);
  for (int a = 0; a < 8; a++) {
    Serial.print(a);
    Serial.print(": ");
    Serial.println(EEPROM.read(a));
  }
}

void loop() {}
` },
  eeput: { title: 'დიდი და წილადი რიცხვის შენახვა', code: `#include <EEPROM.h>

void setup() {
  Serial.begin(9600);
  float temp = 21.5;
  long manzili = 123456;
  EEPROM.put(100, temp);        // ბაიტები 100-103
  EEPROM.put(104, manzili);     // ბაიტები 104-107

  float t;
  long m;
  EEPROM.get(100, t);
  EEPROM.get(104, m);
  Serial.println(t);
  Serial.println(m);
}

void loop() {}
` },
  eespeed: { title: 'რამდენი დრო სჭირდება ჩაწერას?', code: `#include <EEPROM.h>

void setup() {
  Serial.begin(9600);
  byte x = EEPROM.read(500) + 1;        // ახალი მნიშვნელობა

  unsigned long t0 = micros();
  EEPROM.write(500, x);
  EEPROM.write(501, x);
  unsigned long t1 = micros();
  while (!eeprom_is_ready()) {}
  unsigned long t2 = micros();
  volatile byte y;
  for (int i = 0; i < 100; i++) y = EEPROM.read(500);
  unsigned long t3 = micros();
  for (int i = 0; i < 100; i++) EEPROM.update(500, x);
  unsigned long t4 = micros();

  Serial.print("write: ");  Serial.print((t2 - t0) / 2);      Serial.println(" us");
  Serial.print("read: ");   Serial.print((t3 - t2) / 100.0);  Serial.println(" us");
  Serial.print("update: "); Serial.print((t4 - t3) / 100.0);  Serial.println(" us");
}

void loop() {}
` },
  eelamp: { title: 'სანათი პარამეტრს იმახსოვრებს', code: `#include <EEPROM.h>

const int GILAKI = 2;
const int LED = 3;
const byte SIKASHKASHE[4] = {0, 20, 90, 255};
byte done = 0;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  done = EEPROM.read(0);
  if (done > 3) done = 0;       // პირველი ჩართვა ან უცხო მონაცემი
  analogWrite(LED, SIKASHKASHE[done]);
}

void loop() {
  if (digitalRead(GILAKI) == LOW) {
    done = (done + 1) % 4;
    analogWrite(LED, SIKASHKASHE[done]);
    EEPROM.update(0, done);
    Serial.println(done);
    delay(50);                  // რხევა
    while (digitalRead(GILAKI) == LOW) {}
    delay(50);
  }
}
` },
  eec: { title: 'EEPROM სუფთა C ენაზე', lang: 'c', code: `#include <avr/io.h>

void chawera(unsigned int a, unsigned char x) {
  while (EECR & (1 << EEPE)) {}         // წინა ჩაწერა დასრულდა?
  EEAR = a;
  EEDR = x;
  EECR |= (1 << EEMPE);                 // ნებართვა 4 ტაქტით
  EECR |= (1 << EEPE);                  // ჩაწერა იწყება
}

unsigned char wakitxva(unsigned int a) {
  while (EECR & (1 << EEPE)) {}
  EEAR = a;
  EECR |= (1 << EERE);
  return EEDR;
}

int main(void) {
  DDRB |= (1 << PB5);
  unsigned char n = wakitxva(200);
  chawera(200, n + 1);
  if (n & 1) PORTB |= (1 << PB5);       // ყოველ მეორე ჩართვაზე
  while (1) {}
}
`, view: 'none' },
  bits: { title: 'ბიტური ოპერაციების შედეგები', code: `// ბაიტს რვა ბიტად ბეჭდავს
void bitebi(const char* saxeli, byte x) {
  Serial.print(saxeli);
  for (int i = 7; i >= 0; i--) {
    Serial.print((x >> i) & 1);
  }
  Serial.println();
}

void setup() {
  Serial.begin(9600);
  byte a = 0b11001010;
  byte b = 0b00001111;
  bitebi("a      = ", a);
  bitebi("b      = ", b);
  bitebi("a & b  = ", a & b);
  bitebi("a | b  = ", a | b);
  bitebi("a ^ b  = ", a ^ b);
  bitebi("~a     = ", ~a);
  bitebi("a << 2 = ", a << 2);
  bitebi("a >> 2 = ", a >> 2);
}

void loop() {
}
` },
  mask: { title: 'ერთი ბიტის შეცვლა', code: `// ბაიტს რვა ბიტად ბეჭდავს
void bitebi(const char* saxeli, byte x) {
  Serial.print(saxeli);
  for (int i = 7; i >= 0; i--) {
    Serial.print((x >> i) & 1);
  }
  Serial.println();
}

void setup() {
  Serial.begin(9600);
  byte x = 0b00000101;
  bitebi("თავიდან:       ", x);

  x |= (1 << 3);    // ჩართვა
  bitebi("ბიტი 3 ჩაირთო:  ", x);

  x &= ~(1 << 0);   // გამორთვა
  bitebi("ბიტი 0 გაითიშა: ", x);

  x ^= (1 << 7);    // შებრუნება
  bitebi("ბიტი 7 შეიცვალა:", x);

  if (x & (1 << 2)) {  // შემოწმება
    Serial.println("ბიტი 2 ჩართულია");
  }
}

void loop() {
}
` },
  date: { title: 'თარიღი ორ ბაიტში', code: `void setup() {
  Serial.begin(9600);
  unsigned int dge = 31, tve = 12, weli = 26;

  // წელი: 7 ბიტი, თვე: 4 ბიტი, დღე: 5 ბიტი
  unsigned int d = (weli << 9) | (tve << 5) | dge;
  Serial.println(d);
  Serial.println(sizeof(d));   // ბაიტების რაოდენობა

  Serial.print(d & 0b11111);          // დღე
  Serial.print(".");
  Serial.print((d >> 5) & 0b1111);    // თვე
  Serial.print(".20");
  Serial.println(d >> 9);             // წელი
}

void loop() {
}
` },
  cycles: { title: 'რამდენი ტაქტი სჭირდება ბრძანებას?', code: `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  TCCR1A = 0;
  TCCR1B = 1;     // ტაიმერი ყოველ ტაქტს ითვლის

  noInterrupts();
  TCNT1 = 0;
  digitalWrite(13, HIGH);
  unsigned int a = TCNT1;
  TCNT1 = 0;
  PORTB |= (1 << PB5);
  unsigned int b = TCNT1;
  TCNT1 = 0;
  unsigned int c = TCNT1;  // გაზომვის საკუთარი დრო
  interrupts();

  Serial.print("digitalWrite: ");
  Serial.println(a - c);
  Serial.print("PORTB: ");
  Serial.println(b - c);
}

void loop() {
}
` },
  portcount: { title: 'ორობითი მთვლელი ერთი ბრძანებით', view: 'none', lang: 'c', code: `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  uint8_t n = 0;
  DDRD |= 0b11110000;    // D4–D7 გამოსავალია

  while (1) {
    PORTD = (PORTD & 0b00001111) | (n << 4);
    n++;
    _delay_ms(500);
  }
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
  chars: { title: 'ტექსტი მეხსიერებაში', code: `char s[] = "Nano";

void setup() {
  Serial.begin(9600);
  Serial.println(strlen(s));    // რამდენი ნიშანია
  Serial.println(sizeof(s));    // რამდენ ბაიტს იკავებს
  for (byte i = 0; i < sizeof(s); i++) {
    Serial.print(i);
    Serial.print("\\t");
    Serial.println((int)s[i]);  // ნიშნის კოდი
  }
}

void loop() {
}
` },
  strcompare: { title: 'ორი ტექსტის შედარება', code: `char a[] = "on";
char b[] = "on";

void setup() {
  Serial.begin(9600);
  Serial.println(a == b);             // ეს ტექსტებს არ ადარებს
  Serial.println(strcmp(a, b) == 0);  // ეს ადარებს
  Serial.println(strcmp("ana", "nino") < 0);
}

void loop() {
}
` },
  orders: { title: 'შუქდიოდების მართვა სიტყვებით', code: `const int WITELI = 3;
const int MWVANE = 5;

char text[20];     // მიღებული ხაზი
byte n = 0;        // რამდენი ნიშანი დაგროვდა

// true, თუ ხაზი ბოლომდე მოვიდა
bool xazi_movida() {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\\n') {
      text[n] = '\\0';
      n = 0;
      return true;
    }
    if (n < sizeof(text) - 1) {
      text[n] = c;
      n++;
    }
  }
  return false;
}

void setup() {
  Serial.begin(9600);
  pinMode(WITELI, OUTPUT);
  pinMode(MWVANE, OUTPUT);
}

void loop() {
  if (!xazi_movida()) return;

  if (strcmp(text, "red on") == 0) digitalWrite(WITELI, HIGH);
  else if (strcmp(text, "red off") == 0) digitalWrite(WITELI, LOW);
  else if (strcmp(text, "green on") == 0) digitalWrite(MWVANE, HIGH);
  else if (strcmp(text, "green off") == 0) digitalWrite(MWVANE, LOW);
  else {
    Serial.print("უცნობი ბრძანებაა: ");
    Serial.println(text);
  }
}
` },
  fmt: { title: 'ლამაზად დაბეჭდილი დრო და ტემპერატურა', code: `void setup() {
  Serial.begin(9600);
  char s[20];

  int saati = 7, wuti = 5, wami = 9;
  snprintf(s, sizeof(s), "%02d:%02d:%02d", saati, wuti, wami);
  Serial.println(s);

  char t[8];
  dtostrf(23.456, 6, 1, t);      // 6 ადგილი, მძიმის შემდეგ 1 ციფრი
  snprintf(s, sizeof(s), "t =%s C", t);
  Serial.println(s);
}

void loop() {
}
` },
  strobj: { title: 'String და მისი ბრძანებები', code: `void setup() {
  Serial.begin(9600);
  String s = "pwm=200";
  int k = s.indexOf('=');                  // რომელ ადგილზეა =
  String saxeli = s.substring(0, k);       // მის წინ
  int ricxvi = s.substring(k + 1).toInt(); // მის შემდეგ

  Serial.println(k);
  Serial.println(saxeli);
  Serial.println(ricxvi + 1);
}

void loop() {
}
` },
  georgian: { title: 'რამდენი ბაიტია ქართული ასო?', code: `void setup() {
  Serial.begin(9600);
  Serial.println(strlen("gamarjoba"));
  Serial.println(strlen("გამარჯობა"));

  char a[] = "ა";
  for (byte i = 0; i < strlen(a); i++) {
    Serial.println((byte)a[i]);
  }
}

void loop() {
}
` },
  setval: { title: 'რიცხვი ბრძანების შიგნით', code: `char text[] = "pwm 120";

void setup() {
  Serial.begin(9600);
  if (strncmp(text, "pwm ", 4) == 0) {   // პირველი 4 ნიშანი ემთხვევა?
    int x = atoi(text + 4);              // რიცხვი მე-4 ნიშნიდან იწყება
    Serial.println(x);
    Serial.println(x / 2);
  }
}

void loop() {
}
` },
  digits: { title: 'რიცხვიდან ტექსტი ციფრ-ციფრ', code: `// n რიცხვს s მასივში ტექსტად წერს
void textad(unsigned int n, char s[]) {
  byte k = 0;
  do {
    s[k] = '0' + n % 10;   // ბოლო ციფრი
    n = n / 10;            // ბოლო ციფრი მოვაშოროთ
    k++;
  } while (n > 0);
  s[k] = '\\0';

  // ციფრები უკუღმა ჩაიწერა, ამიტომ გადავაბრუნოთ
  for (byte i = 0; i < k / 2; i++) {
    char c = s[i];
    s[i] = s[k - 1 - i];
    s[k - 1 - i] = c;
  }
}

void setup() {
  Serial.begin(9600);
  char s[6];
  textad(4096, s);
  Serial.println(s);
  Serial.println(strlen(s));
}

void loop() {
}
` },
  days: { title: 'სტრუქტურების მასივი', code: `struct Dge {
  char saxeli[10];
  float t;            // ტემპერატურა
  int tenianoba;      // ტენიანობა, %
};

const int N = 3;
Dge kvira[N] = {
  {"ორშ", 12.5, 60},
  {"სამ", 15.0, 45},
  {"ოთხ", 9.5, 80}
};

void setup() {
  Serial.begin(9600);
  int tbili = 0;
  for (int i = 1; i < N; i++) {
    if (kvira[i].t > kvira[tbili].t) tbili = i;
  }
  Serial.print("ყველაზე თბილი დღე: ");
  Serial.println(kvira[tbili].saxeli);
  Serial.print("ტენიანობა ამ დღეს: ");
  Serial.println(kvira[tbili].tenianoba);
}

void loop() {
}
` },
  points: { title: 'სტრუქტურა და ფუნქცია', code: `struct Wertili {
  int x;
  int y;
};

float mandzili(Wertili a, Wertili b) {
  float dx = b.x - a.x, dy = b.y - a.y;
  return sqrt(dx * dx + dy * dy);
}

void gadawie(Wertili &p, int dx) {   // & : თვითონ p იცვლება
  p.x += dx;
}

void setup() {
  Serial.begin(9600);
  Wertili a = {0, 0}, b = {3, 4};
  Serial.println(mandzili(a, b));
  gadawie(b, 2);
  Serial.println(b.x);
  Serial.println(mandzili(a, b));
}

void loop() {
}
` },
  table: { title: 'ცხრილი: დღეები და საათები', code: `const int DGE = 3, GAZOMVA = 4;
int t[DGE][GAZOMVA] = {
  {8, 14, 19, 11},
  {9, 16, 22, 13},
  {7, 12, 15, 10}
};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < DGE; i++) {        // სტრიქონები
    int jami = 0;
    for (int j = 0; j < GAZOMVA; j++) {   // სვეტები
      Serial.print(t[i][j]);
      Serial.print("\\t");
      jami += t[i][j];
    }
    Serial.print("| ");
    Serial.println(jami / 4.0);           // დღის საშუალო
  }
}

void loop() {
}
` },
  heart: { title: 'სურათი რიცხვებით', code: `const byte GULI[6][7] = {
  {0, 1, 1, 0, 1, 1, 0},
  {1, 1, 1, 1, 1, 1, 1},
  {1, 1, 1, 1, 1, 1, 1},
  {0, 1, 1, 1, 1, 1, 0},
  {0, 0, 1, 1, 1, 0, 0},
  {0, 0, 0, 1, 0, 0, 0}
};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 6; i++) {
    for (int j = 0; j < 7; j++) {
      if (GULI[i][j] == 1) Serial.print("##");
      else Serial.print("..");
    }
    Serial.println();
  }
}

void loop() {
}
` },
  packed: { title: 'იგივე სურათი ბიტებით', code: `const byte GULI[6] = {
  0b0110110,
  0b1111111,
  0b1111111,
  0b0111110,
  0b0011100,
  0b0001000
};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 6; i++) {
    for (int j = 6; j >= 0; j--) {
      if (bitRead(GULI[i], j) == 1) Serial.print("##");
      else Serial.print("..");
    }
    Serial.println();
  }
  Serial.print("ბაიტი: ");
  Serial.println(sizeof(GULI));
}

void loop() {
}
` },
  lightshow: { title: 'განათება კადრებით', view: 'none', code: `const int LEDS[4] = {7, 6, 5, 4};   // მარცხნიდან მარჯვნივ

struct Kadri {
  byte led[4];        // რომელი შუქდიოდი ანთია
  int dro;            // რამდენ ხანს, ms
};

const Kadri FILMI[] = {
  {{1, 0, 0, 1}, 300},
  {{0, 1, 1, 0}, 300},
  {{1, 0, 0, 1}, 300},
  {{0, 1, 1, 0}, 300},
  {{1, 1, 1, 1}, 800},
  {{0, 0, 0, 0}, 400}
};
const int N = sizeof(FILMI) / sizeof(FILMI[0]);

void aante(const Kadri &k) {
  for (int i = 0; i < 4; i++) digitalWrite(LEDS[i], k.led[i]);
}

void setup() {
  for (int i = 0; i < 4; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  for (int i = 0; i < N; i++) {
    aante(FILMI[i]);
    // სახელური სიჩქარეს 0.25-დან 4-მდე ცვლის
    float ramdenjer = 0.25 + analogRead(A0) * 3.75 / 1023;
    delay(FILMI[i].dro / ramdenjer);
  }
}
` },
  counters2: { title: 'ერთი კლასი, ორი object (ობიექტი)', code: `class Mtvleli {
  private:
    int n = 0;

  public:
    void daamate() { n++; }
    void gaanule() { n = 0; }
    int ricxvi() { return n; }
};

Mtvleli manqana, avtobusi;

void setup() {
  Serial.begin(9600);
  manqana.daamate();
  manqana.daamate();
  avtobusi.daamate();
  Serial.println(manqana.ricxvi());
  Serial.println(avtobusi.ricxvi());

  manqana.gaanule();
  Serial.println(manqana.ricxvi());
  Serial.println(avtobusi.ricxvi());
}

void loop() {
}
` },
  blinkers: { title: 'სამი შუქდიოდი, სამი რიტმი', view: 'none', code: `class Mocimcime {
  private:
    byte pexi;
    unsigned int pauza;
    unsigned long bolo = 0;

  public:
    Mocimcime(byte p, unsigned int t) {   // constructor (კონსტრუქტორი)
      pexi = p;
      pauza = t;
    }
    void daiwye() {
      pinMode(pexi, OUTPUT);
    }
    void sheamowme() {
      if (millis() - bolo >= pauza) {
        bolo += pauza;
        digitalWrite(pexi, !digitalRead(pexi));
      }
    }
};

Mocimcime a(6, 200);
Mocimcime b(5, 330);
Mocimcime c(4, 500);

void setup() {
  a.daiwye();
  b.daiwye();
  c.daiwye();
}

void loop() {
  a.sheamowme();
  b.sheamowme();
  c.sheamowme();
}
` },
  twoclass: { title: 'ღილაკი და შუქდიოდები კლასებით', view: 'none', code: `class Gilaki {
  private:
    byte pexi;
    int wina = HIGH, mdgomareoba = HIGH;
    unsigned long bolo = 0;

  public:
    Gilaki(byte p) { pexi = p; }
    void daiwye() { pinMode(pexi, INPUT_PULLUP); }

    // true მხოლოდ დაჭერის მომენტში
    bool daachires() {
      int axla = digitalRead(pexi);
      if (axla != wina) {
        wina = axla;
        bolo = millis();
      }
      if (millis() - bolo >= 20 && axla != mdgomareoba) {
        mdgomareoba = axla;
        return mdgomareoba == LOW;
      }
      return false;
    }
};

class Shuqi {
  private:
    byte pexi;
    bool antia = false;

  public:
    Shuqi(byte p) { pexi = p; }
    void daiwye() { pinMode(pexi, OUTPUT); }
    void chartva(bool x) { antia = x; digitalWrite(pexi, x); }
    void gadartva() { chartva(!antia); }
    bool anteba() { return antia; }
};

Gilaki gilaki(2);
Shuqi erti(4), ori(5), otxi(6);   // მარჯვნიდან მარცხნივ

void setup() {
  gilaki.daiwye();
  erti.daiwye();
  ori.daiwye();
  otxi.daiwye();
}

void loop() {
  if (gilaki.daachires()) {      // ერთი დაჭერა: რიცხვს ერთი ემატება
    erti.gadartva();
    if (!erti.anteba()) {
      ori.gadartva();
      if (!ori.anteba()) otxi.gadartva();
    }
  }
}
` },
  typo: { title: 'პროგრამა, რომელიც არ ითარგმნება', broken: true, code: `int sichqare = 200;

void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(sicqare);
  digitalWrite(13, low);
  delay(sicqare);
}
` },
  badavg: { title: 'ორმოცდაათი გაზომვის საშუალო', code: `int gazomva() {
  return 1000;          // ჯერ ყოველთვის 1000
}

void setup() {
  Serial.begin(9600);
  int jami = 0;
  for (int i = 1; i <= 50; i++) {
    jami += gazomva();
    // Serial.print(i); Serial.print("\\t"); Serial.println(jami);
  }
  Serial.print("საშუალო: ");
  Serial.println(jami / 50);
}

void loop() {
}
` },
  wrappwm: { title: 'რატომ ქრება შუქდიოდი?', code: `const int LED = 3;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int n = analogRead(A0);
  analogWrite(LED, n);
  Serial.println(n);
  delay(200);
}
` },
  dbg: { title: 'საცდელი ბეჭდვის გამორთვა', code: `#define CDA 1        // 1: ვბეჭდავთ, 0: არა

#if CDA
  #define ANAXE(x) Serial.print(#x " = "); Serial.println(x)
#else
  #define ANAXE(x)
#endif

void setup() {
  Serial.begin(9600);
  int a = 7, b = 5;
  int c = a * b - 3;
  ANAXE(a);
  ANAXE(b);
  ANAXE(c);
  Serial.println("დასასრული");
}

void loop() {
}
` },
  printcost: { title: 'რა დრო სჭირდება ბეჭდვას?', code: `void setup() {
  Serial.begin(9600);
  unsigned long t1 = micros();
  Serial.print("mokle");
  unsigned long t2 = micros();
  for (int i = 0; i < 100; i++) Serial.print("*");
  unsigned long t3 = micros();

  Serial.println();
  Serial.println(t2 - t1);     // 5 ნიშანი
  Serial.println(t3 - t2);     // კიდევ 100 ნიშანი
}

void loop() {
}
` },
  address: { title: 'მისამართი და pointer (მიმთითებელი)', code: `int x = 5;

void setup() {
  Serial.begin(9600);
  int *p = &x;                     // p-ში x-ის მისამართია
  Serial.println((unsigned int)p); // მისამართი
  Serial.println(*p);              // რა წერია იქ
  *p = 8;                          // იმავე ადგილას ვწერთ
  Serial.println(x);
}

void loop() {
}
` },
  swap: { title: 'ორი ცვლადის გაცვლა', code: `void gacvale(int *a, int *b) {
  int t = *a;
  *a = *b;
  *b = t;
}

void setup() {
  Serial.begin(9600);
  int x = 3, y = 7;
  gacvale(&x, &y);
  Serial.println(x);
  Serial.println(y);
}

void loop() {
}
` },
  ramtext: { title: 'ტექსტი SRAM-ში', code: `void setup() {
  Serial.begin(9600);
  Serial.println("Me var Arduino Nano da gazomvas viwyeb.");
  Serial.println("Sensori A0 pexze unda iyos miertebuli.");
  Serial.println("Shedegs yovel wamshi davbechdav.");
}

void loop() {
}
` },
  flashtext: { title: 'იგივე ტექსტი Flash-ში', code: `void setup() {
  Serial.begin(9600);
  Serial.println(F("Me var Arduino Nano da gazomvas viwyeb."));
  Serial.println(F("Sensori A0 pexze unda iyos miertebuli."));
  Serial.println(F("Shedegs yovel wamshi davbechdav."));
}

void loop() {
}
` },
  freeram: { title: 'რამდენი ბაიტია თავისუფალი?', code: `extern int __heap_start, *__brkval;

// მანძილი stack-ის ბოლოსა და heap-ის ბოლოს შორის
int tavisupali() {
  int v;
  int *heap = __brkval ? __brkval : &__heap_start;
  return (int)&v - (int)heap;
}

void sigrme(int n) {        // თავის თავს იძახებს
  char texti[50];            // ეს მასივი stack-შია
  snprintf(texti, sizeof(texti), "%d\\t%d", n, tavisupali());
  Serial.println(texti);
  if (n < 5) sigrme(n + 1);
}

void setup() {
  Serial.begin(9600);
  sigrme(1);
  Serial.print("ბოლოს\\t");
  Serial.println(tavisupali());
}

void loop() {
}
` },
  sintable: { title: 'სუნთქვის ეფექტი ცხრილით', view: 'none', code: `const int LED = 3;

// 32 წერტილი: 127.5 · (1 - cos(2πi/32))
const byte TALGA[32] PROGMEM = {
  0, 2, 10, 21, 37, 57, 79, 103, 128, 152, 176, 198, 218, 234, 245, 253,
  255, 253, 245, 234, 218, 198, 176, 152, 128, 103, 79, 57, 37, 21, 10, 2
};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int i = 0; i < 32; i++) {
    byte x = pgm_read_byte(&TALGA[i]);   // Flash-იდან ვკითხულობთ
    analogWrite(LED, x);
    delay(60);
  }
}
` },
  fragment: { title: 'String და თავისუფალი მეხსიერება', code: `extern int __heap_start, *__brkval;
int tavisupali() {
  int v;
  return (int)&v - (int)(__brkval ? __brkval : &__heap_start);
}

void setup() {
  Serial.begin(9600);
  Serial.println(tavisupali());

  String grdzeli = "";
  for (int i = 0; i < 200; i++) grdzeli += '*';
  String mokle = "ok";                 // grdzeli-ის შემდეგ დადგა
  Serial.println(tavisupali());

  grdzeli = String();                  // 200 ნიშანი აღარ გვჭირდება
  Serial.println(tavisupali());
}

void loop() {
}
` },
  sintablec: { title: 'ცხრილი Flash-ში, სუფთა C', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <avr/pgmspace.h>
#include <util/delay.h>

const uint8_t TALGA[16] PROGMEM = {
  0, 10, 37, 79, 128, 176, 218, 245, 255, 245, 218, 176, 128, 79, 37, 10
};

int main(void) {
  DDRD |= (1 << DDD3);
  TCCR2A = (1 << COM2B1) | (1 << WGM20);
  TCCR2B = (1 << CS22);
  while (1) {
    for (uint8_t i = 0; i < 16; i++) {
      OCR2B = pgm_read_byte(TALGA + i);
      _delay_ms(120);
    }
  }
}
` },
  scale: { title: 'გამა: დო, რე, მი', view: 'none', code: `const int DINAMIKI = 8;
// დო რე მი ფა სოლ ლა სი დო, სიხშირე Hz-ებში
const int GAMA[8] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() {
  for (int i = 0; i < 8; i++) {
    tone(DINAMIKI, GAMA[i]);
    delay(300);
    noTone(DINAMIKI);
    delay(30);
  }
}

void loop() {
}
` },
  notefreq: { title: 'ნოტების სიხშირის გამოთვლა', code: `const char *NOTA[13] = {"do", "do#", "re", "re#", "mi", "fa", "fa#",
                        "sol", "sol#", "la", "la#", "si", "do"};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 13; i++) {
    float f = 440 * pow(2, (i - 9) / 12.0);   // la ნოტა მე-9 ადგილზეა
    Serial.print(NOTA[i]);
    Serial.print("\\t");
    Serial.println(f);
  }
}

void loop() {
}
` },
  theremin: { title: 'ნოტის არჩევა სახელურით', view: 'none', code: `const int DINAMIKI = 8;
const int GAMA[8] = {262, 294, 330, 349, 392, 440, 494, 523};
int wina = -1;            // რომელი ნოტა ჟღერს ახლა

void setup() {
}

void loop() {
  int i = analogRead(A0) / 128;     // 0-დან 7-მდე
  if (i != wina) {
    wina = i;
    tone(DINAMIKI, GAMA[i]);
  }
}
` },
  odetojoy: { title: 'ბეთჰოვენის „სიხარულის ოდა“', view: 'none', code: `const int DINAMIKI = 8;
const int DO = 262, RE = 294, MI = 330, FA = 349, SOL = 392;

struct Nota {
  int f;          // სიხშირე, Hz
  byte t;         // ხანგრძლივობა მერვედებში
};

const Nota MELODIA[] = {
  {MI, 2}, {MI, 2}, {FA, 2}, {SOL, 2}, {SOL, 2}, {FA, 2}, {MI, 2}, {RE, 2},
  {DO, 2}, {DO, 2}, {RE, 2}, {MI, 2}, {MI, 3}, {RE, 1}, {RE, 4}
};
const int N = sizeof(MELODIA) / sizeof(MELODIA[0]);

int i = 0;
unsigned long shemdegi = 0;     // როდის დაიწყება შემდეგი ნოტა

void setup() {
}

void loop() {
  if (millis() >= shemdegi) {
    int mervedi = map(analogRead(A0), 0, 1023, 350, 100);   // ms
    unsigned int t = MELODIA[i].t * mervedi;
    tone(DINAMIKI, MELODIA[i].f, t * 9 / 10);   // ბოლოს მოკლე პაუზა რჩება
    shemdegi = millis() + t;
    i = (i + 1) % N;
  }
}
` },
  beep: { title: 'ბგერა tone ბრძანების გარეშე', view: 'none', code: `const int DINAMIKI = 8;

void setup() {
  pinMode(DINAMIKI, OUTPUT);
}

void loop() {
  digitalWrite(DINAMIKI, HIGH);
  delayMicroseconds(1136);      // ნახევარი პერიოდი
  digitalWrite(DINAMIKI, LOW);
  delayMicroseconds(1136);
}
` },
  tonec: { title: '440 Hz სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <avr/interrupt.h>

ISR(TIMER1_COMPA_vect) {
  PINB = (1 << PB0);                       // D8 ფეხი საწინააღმდეგო დონეზე გადადის
}

int main(void) {
  DDRB |= (1 << PB0);
  TCCR1B = (1 << WGM12) | (1 << CS11);     // CTC რეჟიმი, 16 MHz / 8
  OCR1A = 2272;                            // 2 000 000 / (2 · 440) - 1
  TIMSK1 |= (1 << OCIE1A);
  sei();
  while (1) {}
}
` },
  pulse1: { title: 'იმპულსის ხანგრძლივობის გაზომვა', code: `const int GAMOSAVALI = 3;
const int SHESAVALI = 7;

void setup() {
  Serial.begin(9600);
  pinMode(GAMOSAVALI, OUTPUT);
  pinMode(SHESAVALI, INPUT);
  analogWrite(GAMOSAVALI, 64);
}

void loop() {
  unsigned long t = pulseIn(SHESAVALI, HIGH);   // მიკროწამები
  Serial.println(t);
  delay(500);
}
` },
  duty: { title: 'პერიოდი, სიხშირე და შევსების კოეფიციენტი', code: `const int GAMOSAVALI = 3;
const int SHESAVALI = 7;

void setup() {
  Serial.begin(9600);
  pinMode(GAMOSAVALI, OUTPUT);
}

void loop() {
  analogWrite(GAMOSAVALI, analogRead(A0) / 4);

  unsigned long m = pulseIn(SHESAVALI, HIGH, 10000);   // მაღალი დონე, მკწმ
  unsigned long d = pulseIn(SHESAVALI, LOW, 10000);    // დაბალი დონე, მკწმ
  if (m == 0 || d == 0) {
    Serial.println("იმპულსი არ არის");
  } else {
    unsigned long T = m + d;
    Serial.print(m);
    Serial.print(" us\\t");
    Serial.print(1000000.0 / T, 0);
    Serial.print(" Hz\\t");
    Serial.print(100.0 * m / T, 0);
    Serial.println(" %");
  }
  delay(300);
}
` },
  morsekey: { title: 'მორზეს გასაღები: წერტილი თუ ტირე?', code: `const int GILAKI = 2;

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
}

void loop() {
  // დაჭერა დაბალი დონეა; დაჭერას 5 წამს ველოდებით
  unsigned long t = pulseIn(GILAKI, LOW, 5000000) / 1000;   // ms
  if (t < 20) return;              // კონტაქტის რხევა ან დაჭერა არ ყოფილა
  Serial.print(t);
  if (t < 250) Serial.println(" ms\\t.");
  else Serial.println(" ms\\t-");
}
` },
  ownpulse: { title: 'საკუთარი pulseIn', code: `// მაღალი იმპულსის ხანგრძლივობა მიკროწამებში
unsigned long impulsi(byte pexi, unsigned long zgvari) {
  unsigned long t0 = micros();
  while (digitalRead(pexi) == HIGH) if (micros() - t0 > zgvari) return 0;
  while (digitalRead(pexi) == LOW) if (micros() - t0 > zgvari) return 0;
  unsigned long dasawyisi = micros();
  while (digitalRead(pexi) == HIGH) if (micros() - t0 > zgvari) return 0;
  return micros() - dasawyisi;
}

void setup() {
  Serial.begin(9600);
  pinMode(3, OUTPUT);
  analogWrite(3, 64);
  delay(10);
  Serial.println(impulsi(7, 100000));
  Serial.println(pulseIn(7, HIGH, 100000));
}

void loop() {
}
` },
  refs: { title: 'ერთი ძაბვა, ორი საყრდენი', code: `// საყრდენის შეცვლის შემდეგ პირველი გაზომვები არ ვარგა
int wakitxva() {
  for (byte i = 0; i < 10; i++) analogRead(A0);
  return analogRead(A0);
}

void dabechdva(int n, float vref) {
  Serial.print(n);
  Serial.print("\\t");
  Serial.print(n * vref / 1024 * 1000, 1);
  Serial.println(" mV");
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  analogReference(DEFAULT);        // 5 V
  dabechdva(wakitxva(), 5.0);
  analogReference(INTERNAL);       // 1.1 V
  dabechdva(wakitxva(), 1.1);
  Serial.println();
  delay(1000);
}
` },
  vcc: { title: 'კვების ძაბვის გაზომვა სადენის გარეშე', code: `// აბრუნებს 5V ფეხის ძაბვას ვოლტებში
float kveba() {
  ADMUX = (1 << REFS0) | 14;        // საყრდენი 5V, შესავალი შიდა 1.1 V
  delay(5);
  ADCSRA |= (1 << ADSC);
  while (ADCSRA & (1 << ADSC)) {}
  return 1.1 * 1024 / ADC;
}

void setup() {
  Serial.begin(9600);
  Serial.println(kveba());
}

void loop() {
}
` },
  smooth: { title: 'გლუვი საშუალო', view: 'plot', labels: { x: 'დრო, წმ', y: 'n' }, code: `const float K = 0.1;        // რა ნაწილს ვიღებთ ახალი გაზომვიდან
float y = 0;

void setup() {
  Serial.begin(9600);
  y = analogRead(A0);
}

void loop() {
  int x = analogRead(A0);
  y += K * (x - y);

  Serial.print("გაზომვა:");
  Serial.print(x);
  Serial.print(",გლუვი:");
  Serial.println(y);
  delay(30);
}
` },
  median: { title: 'საშუალო და მედიანა ხელშეშლის დროს', view: 'plot', labels: { x: 'დრო, წმ', y: 'n' }, code: `const byte N = 5;
int a[N];                   // ბოლო ხუთი გაზომვა
byte k = 0;

// ზოგჯერ სადენში მოკლე ხელშეშლა ჩნდება, მაგალითად ძრავის ჩართვისას
int gazomva() {
  int x = analogRead(A0);
  if (random(25) == 0) x += 300;
  return x;
}

int mediana() {
  int b[N];
  for (byte i = 0; i < N; i++) b[i] = a[i];
  for (byte i = 0; i < N - 1; i++)          // დალაგება ზრდის მიხედვით
    for (byte j = i + 1; j < N; j++)
      if (b[j] < b[i]) { int t = b[i]; b[i] = b[j]; b[j] = t; }
  return b[N / 2];                          // შუა ელემენტი
}

void setup() {
  Serial.begin(9600);
  for (byte i = 0; i < N; i++) a[i] = analogRead(A0);
}

void loop() {
  a[k] = gazomva();
  int axali = a[k];
  k = (k + 1) % N;

  int jami = 0;
  for (byte i = 0; i < N; i++) jami += a[i];

  Serial.print("გაზომვა:");
  Serial.print(axali);
  Serial.print(",საშუალო:");
  Serial.print(jami / N);
  Serial.print(",მედიანა:");
  Serial.println(mediana());
  delay(40);
}
` },
  oversample: { title: '12 ბიტი 10-ბიტიანი გარდამქმნელით', code: `// 16 გაზომვის ჯამი ოთხზე იყოფა: შედეგი 0-დან 4092-მდეა
int gazomva12() {
  int jami = 0;
  for (byte i = 0; i < 16; i++) jami += analogRead(A0);
  return jami / 4;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(A0);
  int m = gazomva12();
  Serial.print(n * 5000.0 / 1024, 1);
  Serial.print(" mV\\t");
  Serial.print(m * 5000.0 / 4096, 1);
  Serial.println(" mV");
  delay(500);
}
` },
  millivolt: { title: 'ზუსტი მილივოლტმეტრი', view: 'plot', labels: { x: 'დრო, წმ', y: 'ძაბვა, mV' }, code: `const float VREF = 1.1;      // დაკალიბრების შემდეგ აქ ზუსტი რიცხვი ჩაწერე
const float K = 0.2;
float y = 0;

int sashualo() {              // 16 გაზომვის საშუალო
  int jami = 0;
  for (byte i = 0; i < 16; i++) jami += analogRead(A0);
  return jami / 16;
}

void setup() {
  Serial.begin(9600);
  analogReference(INTERNAL);
  for (byte i = 0; i < 3; i++) y = sashualo();
}

void loop() {
  y += K * (sashualo() - y);
  Serial.print("mV:");
  Serial.println(y * VREF * 1000 / 1024, 1);
  delay(50);
}
` },
  pcbasic: { title: 'წყვეტა A0 და A1 ფეხებზე', code: `volatile int n = 0;

ISR(PCINT1_vect) {          // A0–A5 ფეხების საერთო წყვეტა
  n++;
}

void setup() {
  Serial.begin(9600);
  pinMode(A0, INPUT_PULLUP);
  pinMode(A1, INPUT_PULLUP);
  PCMSK1 |= (1 << PCINT8) | (1 << PCINT9);   // რომელი ფეხები: A0 და A1
  PCICR |= (1 << PCIE1);                     // C ჭიშკრის წყვეტა ნებადართულია
}

void loop() {
  Serial.println(n);
  delay(1000);              // ხანგრძლივი საქმე
}
` },
  pcwho: { title: 'რომელ ღილაკს დააჭირეს?', code: `const byte LED[2] = {3, 4};
volatile int n[2] = {0, 0};
volatile unsigned long bolo[2] = {0, 0};
volatile byte wina = 0b11;             // ღილაკები აშვებულია

ISR(PCINT1_vect) {
  byte axla = PINC & 0b11;             // A0 და A1 ფეხების დონე
  byte shecvlili = axla ^ wina;        // რომელი ბიტი შეიცვალა
  wina = axla;

  for (byte i = 0; i < 2; i++) {
    if (!(shecvlili & (1 << i))) continue;
    bool dacherilia = !(axla & (1 << i));
    if (dacherilia && millis() - bolo[i] > 50) {
      n[i]++;
      digitalWrite(LED[i], !digitalRead(LED[i]));
    }
    bolo[i] = millis();
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(A0, INPUT_PULLUP);
  pinMode(A1, INPUT_PULLUP);
  pinMode(LED[0], OUTPUT);
  pinMode(LED[1], OUTPUT);
  PCMSK1 |= (1 << PCINT8) | (1 << PCINT9);
  PCICR |= (1 << PCIE1);
}

void loop() {
  Serial.print(n[0]);
  Serial.print("\\t");
  Serial.println(n[1]);
  delay(1000);                         // ხანგრძლივი საქმე
}
` },
  pcany: { title: 'წყვეტის ჩართვა ნებისმიერ ფეხზე', code: `// pexi: ნებისმიერი ფეხი D2–D13 ან A0–A5
void chartePCINT(byte pexi) {
  *digitalPinToPCMSK(pexi) |= (1 << digitalPinToPCMSKbit(pexi));
  PCICR |= (1 << digitalPinToPCICRbit(pexi));
}

ISR(PCINT1_vect) {
  digitalWrite(3, digitalRead(A0) == LOW);
}

void setup() {
  Serial.begin(9600);
  pinMode(3, OUTPUT);
  pinMode(A0, INPUT_PULLUP);
  chartePCINT(A0);
  Serial.println(PCMSK1, BIN);
  Serial.println(PCICR, BIN);
}

void loop() {
}
` },
  pcc: { title: 'PCINT სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <avr/interrupt.h>

ISR(PCINT1_vect) {
  if (PINC & (1 << PC0)) PORTD &= ~(1 << PD3);   // A0 აშვებულია
  else PORTD |= (1 << PD3);
  if (PINC & (1 << PC1)) PORTD &= ~(1 << PD4);   // A1 აშვებულია
  else PORTD |= (1 << PD4);
}

int main(void) {
  DDRD |= (1 << PD3) | (1 << PD4);
  PORTC |= (1 << PC0) | (1 << PC1);              // ამწევი რეზისტორები
  PCMSK1 = (1 << PCINT8) | (1 << PCINT9);
  PCICR = (1 << PCIE1);
  sei();
  while (1) {}
}
` },
  sleepbtn: { title: 'დაფა იძინებს, ღილაკი აღვიძებს', view: 'none', code: `#include <avr/sleep.h>

const int GILAKI = 2;
const int LED = 3;

void gaigvidze() {
}

void daidzine() {
  set_sleep_mode(SLEEP_MODE_PWR_DOWN);          // ყველაზე ღრმა ძილი
  attachInterrupt(digitalPinToInterrupt(GILAKI), gaigvidze, LOW);
  sleep_mode();                                 // პროგრამა აქ ჩერდება
  detachInterrupt(digitalPinToInterrupt(GILAKI));
}

void setup() {
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(2000);
  digitalWrite(LED, LOW);
  daidzine();
}
` },
  wdtsleep: { title: 'წამში ერთხელ გაღვიძება', view: 'none', code: `#include <avr/sleep.h>
#include <avr/wdt.h>

const int LED = 3;

ISR(WDT_vect) {                     // watchdog-ის წყვეტა
}

// x: WDTO_15MS … WDTO_8S
void dzili(byte x) {
  wdt_enable(x);
  WDTCSR |= (1 << WDIE);            // გადატვირთვის ნაცვლად წყვეტა
  set_sleep_mode(SLEEP_MODE_PWR_DOWN);
  sleep_mode();
  wdt_disable();
}

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(50);
  digitalWrite(LED, LOW);
  dzili(WDTO_1S);
}
` },
  millisstop: { title: 'რას აჩვენებს millis ძილის შემდეგ?', code: `#include <avr/sleep.h>
#include <avr/wdt.h>

ISR(WDT_vect) {
}

void dzili(byte x) {
  wdt_enable(x);
  WDTCSR |= (1 << WDIE);
  set_sleep_mode(SLEEP_MODE_PWR_DOWN);
  sleep_mode();
  wdt_disable();
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println(millis());
  Serial.flush();                   // ძილის წინ ტექსტი ბოლომდე გავგზავნოთ
  dzili(WDTO_1S);
}
` },
  wdtreset: { title: 'watchdog გაჭედილ პროგრამას თავიდან უშვებს', code: `#include <avr/wdt.h>

int n = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("დაფა ჩაირთო");
  wdt_enable(WDTO_2S);
}

void loop() {
  wdt_reset();               // „ყველაფერი რიგზეა“
  n++;
  Serial.println(n);
  delay(500);

  if (n == 4) {
    Serial.println("პროგრამა გაიჭედა");
    while (true) {
    }
  }
}
` },
  sleepc: { title: 'ძილი და გაღვიძება სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <avr/interrupt.h>
#include <util/delay.h>

EMPTY_INTERRUPT(INT0_vect);              // ფუნქცია, რომელიც არაფერს აკეთებს

int main(void) {
  DDRD |= (1 << PD3);
  PORTD |= (1 << PD2);                   // ამწევი რეზისტორი
  EIMSK |= (1 << INT0);                  // D2-ზე დაბალი დონე წყვეტას იწვევს
  SMCR = (1 << SM1);                     // ყველაზე ღრმა ძილი

  while (1) {
    PORTD |= (1 << PD3);
    _delay_ms(2000);
    PORTD &= ~(1 << PD3);
    SMCR |= (1 << SE);
    sei();
    __asm__ __volatile__("sleep");
    SMCR &= ~(1 << SE);
    cli();
  }
}
` },
  spiloop: { title: 'დაფა საკუთარ თავს ელაპარაკება', code: `#include <SPI.h>

void setup() {
  Serial.begin(9600);
  SPI.begin();
  SPI.beginTransaction(SPISettings(1000000, MSBFIRST, SPI_MODE0));
  for (byte i = 0; i < 4; i++) {
    byte gagzavnili = 50 * i + 7;
    byte migebuli = SPI.transfer(gagzavnili);   // გზავნის და იმავდროულად იღებს
    Serial.print(gagzavnili);
    Serial.print(" -> ");
    Serial.println(migebuli);
  }
  SPI.endTransaction();
}

void loop() {
}
` },
  spishift: { title: 'რვა შუქდიოდი SPI-ით', view: 'none', code: `#include <SPI.h>

const int LATCH = 10;

void gagzavna(byte x) {
  SPI.beginTransaction(SPISettings(4000000, MSBFIRST, SPI_MODE0));
  digitalWrite(LATCH, LOW);
  SPI.transfer(x);
  digitalWrite(LATCH, HIGH);       // ბაიტი გამოსავალზე ჩნდება
  SPI.endTransaction();
}

void setup() {
  pinMode(LATCH, OUTPUT);
  SPI.begin();
}

void loop() {
  for (byte i = 0; i < 8; i++) { gagzavna(1 << i); delay(80); }
  for (byte i = 6; i > 0; i--) { gagzavna(1 << i); delay(80); }
}
` },
  spispeed: { title: 'shiftOut თუ SPI?', code: `#include <SPI.h>

void setup() {
  Serial.begin(9600);
  pinMode(11, OUTPUT);
  pinMode(13, OUTPUT);

  unsigned long t1 = micros();
  for (int i = 0; i < 100; i++) shiftOut(11, 13, MSBFIRST, 170);
  unsigned long t2 = micros();

  SPI.begin();
  SPI.beginTransaction(SPISettings(8000000, MSBFIRST, SPI_MODE0));
  unsigned long t3 = micros();
  for (int i = 0; i < 100; i++) SPI.transfer(170);
  unsigned long t4 = micros();
  SPI.endTransaction();

  Serial.print("shiftOut: ");
  Serial.println((t2 - t1) / 100.0);
  Serial.print("SPI: ");
  Serial.println((t4 - t3) / 100.0);
}

void loop() {
}
` },
  spic: { title: 'SPI სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <util/delay.h>

void spi_gagzavna(uint8_t x) {
  PORTB &= ~(1 << PB2);                  // LATCH დაბალია
  SPDR = x;                              // გადაცემა იწყება
  while (!(SPSR & (1 << SPIF))) {}       // რვავე ბიტი გაიგზავნა?
  PORTB |= (1 << PB2);                   // LATCH მაღალია
}

int main(void) {
  DDRB |= (1 << PB2) | (1 << PB3) | (1 << PB5);   // D10, D11, D13
  SPCR = (1 << SPE) | (1 << MSTR);                // SPI ჩართულია, დაფა ოსტატია
  uint8_t n = 0;
  while (1) {
    spi_gagzavna(n++);
    _delay_ms(200);
  }
}
` },
  batmon: { title: 'დაფა საკუთარ ბატარეას ამოწმებს', code: `const int LED = 3;
const float GAMYOFI = 3.0;          // (20 kΩ + 10 kΩ) / 10 kΩ
const float ZGVARI = 7.0;           // ამაზე დაბლა ბატარეა გამოსაცვლელია

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  float u = analogRead(A0) * 5.0 / 1024 * GAMYOFI;
  if (u < ZGVARI) digitalWrite(LED, !digitalRead(LED));   // ციმციმი
  else digitalWrite(LED, HIGH);
  Serial.println(u);
  delay(200);
}
` },
  onoff: { title: 'ჩართვა და გამორთვა ორი ზღვრით', view: 'plot', labels: { x: 'დრო, წმ', y: 'ძაბვა, V' }, code: `const int GAMOSAVALI = 3;
const float ZONA = 0.1;            // ჰისტერეზისი, V
int u = 0;                         // ძალა: 0 ან 255

void setup() {
  Serial.begin(9600);
  pinMode(GAMOSAVALI, OUTPUT);
}

void loop() {
  float mizani = analogRead(A1) * 5.0 / 1024;
  float y = analogRead(A0) * 5.0 / 1024;

  if (y < mizani - ZONA) u = 255;
  if (y > mizani + ZONA) u = 0;
  analogWrite(GAMOSAVALI, u);

  Serial.print("მიზანი:");
  Serial.print(mizani);
  Serial.print(",გაზომვა:");
  Serial.println(y);
  delay(100);
}
` },
  prop: { title: 'პროპორციული რეგულატორი', view: 'plot', labels: { x: 'დრო, წმ', y: 'ძაბვა, V' }, code: `const int GAMOSAVALI = 3;
const float KP = 100;

void setup() {
  Serial.begin(9600);
  pinMode(GAMOSAVALI, OUTPUT);
}

void loop() {
  float mizani = analogRead(A1) * 5.0 / 1024;
  float y = analogRead(A0) * 5.0 / 1024;

  float e = mizani - y;                      // ცდომილება
  float u = constrain(KP * e, 0, 255);
  analogWrite(GAMOSAVALI, u);

  Serial.print("მიზანი:");
  Serial.print(mizani);
  Serial.print(",გაზომვა:");
  Serial.println(y);
  delay(100);
}
` },
  pid: { title: 'PID რეგულატორი', view: 'plot', labels: { x: 'დრო, წმ', y: 'ძაბვა, V' }, code: `const int GAMOSAVALI = 3;
const float KP = 120, KI = 60, KD = 40;
const float DT = 0.1;                 // გამოთვლებს შორის დრო, წმ

float jami = 0;                       // ინტეგრალური ნაწილი
float wina = 0;                       // წინა გაზომვა
unsigned long bolo = 0;

float pid(float mizani, float y) {
  float e = mizani - y;
  jami = constrain(jami + KI * e * DT, 0, 255);
  float u = KP * e + jami - KD * (y - wina) / DT;
  wina = y;
  return constrain(u, 0, 255);
}

void setup() {
  Serial.begin(9600);
  pinMode(GAMOSAVALI, OUTPUT);
}

void loop() {
  if (millis() - bolo < 100) return;  // ზუსტად 10-ჯერ წამში
  bolo += 100;

  float mizani = analogRead(A1) * 5.0 / 1024;
  float y = analogRead(A0) * 5.0 / 1024;
  float u = pid(mizani, y);
  analogWrite(GAMOSAVALI, u);

  Serial.print("მიზანი:");
  Serial.print(mizani);
  Serial.print(",გაზომვა:");
  Serial.print(y);
  Serial.print(",ძალა:");
  Serial.println(u / 51);             // 255 შეესაბამება 5-ს
}
` },
  digitone: { title: 'ერთი ციფრი 0-დან 9-მდე', view: 'none', code: `const byte SEGMENTI[] = {7, 9, 3, 5, 6, 8, 2, 4};   // a b c d e f g წერტილი
const byte ADGILI[] = {A3, A1, A0, A2};             // ციფრების საერთო ფეხები
const byte CIPRI[] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,   // 0 1 2 3 4
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111    // 5 6 7 8 9
};

void setup() {
  for (byte s = 0; s < 8; s++) pinMode(SEGMENTI[s], OUTPUT);
  for (byte k = 0; k < 4; k++) pinMode(ADGILI[k], OUTPUT);
  for (byte k = 1; k < 4; k++) digitalWrite(ADGILI[k], HIGH);   // სამი ციფრი გამორთულია
  digitalWrite(ADGILI[0], LOW);                                 // პირველი ჩართულია
}

void loop() {
  for (byte n = 0; n < 10; n++) {
    for (byte s = 0; s < 8; s++) digitalWrite(SEGMENTI[s], bitRead(CIPRI[n], s));
    delay(700);
  }
}
` },
  muxslow: { title: 'ოთხი ციფრი რიგრიგობით', view: 'none', code: `const byte SEGMENTI[] = {7, 9, 3, 5, 6, 8, 2, 4};   // a b c d e f g წერტილი
const byte ADGILI[] = {A3, A1, A0, A2};             // ციფრების საერთო ფეხები
const byte CIPRI[] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,   // 0 1 2 3 4
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111    // 5 6 7 8 9
};

const int PAUZA = 300;      // რამდენი მილიწამი ანათებს ერთი ციფრი

void achvene(byte k, byte xazebi) {
  for (byte i = 0; i < 4; i++) digitalWrite(ADGILI[i], HIGH);             // ყველა ციფრი ითიშება
  for (byte s = 0; s < 8; s++) digitalWrite(SEGMENTI[s], bitRead(xazebi, s));
  digitalWrite(ADGILI[k], LOW);                                           // მხოლოდ ერთი ირთვება
}

void setup() {
  for (byte s = 0; s < 8; s++) pinMode(SEGMENTI[s], OUTPUT);
  for (byte k = 0; k < 4; k++) pinMode(ADGILI[k], OUTPUT);
}

void loop() {
  int ricxvi = 2027;
  for (int k = 3; k >= 0; k--) {
    achvene(k, CIPRI[ricxvi % 10]);      // ბოლო ციფრი
    ricxvi = ricxvi / 10;                // დანარჩენი ციფრები
    delay(PAUZA);
  }
}
` },
  multiplex: { title: 'წამზომი ოთხციფრიან ინდიკატორზე', view: 'none', code: `const byte SEGMENTI[] = {7, 9, 3, 5, 6, 8, 2, 4};   // a b c d e f g წერტილი
const byte ADGILI[] = {A3, A1, A0, A2};             // ციფრების საერთო ფეხები
const byte CIPRI[] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,   // 0 1 2 3 4
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111    // 5 6 7 8 9
};

void achvene(byte k, byte xazebi) {
  for (byte i = 0; i < 4; i++) digitalWrite(ADGILI[i], HIGH);             // ყველა ციფრი ითიშება
  for (byte s = 0; s < 8; s++) digitalWrite(SEGMENTI[s], bitRead(xazebi, s));
  digitalWrite(ADGILI[k], LOW);                                           // მხოლოდ ერთი ირთვება
}

void setup() {
  for (byte s = 0; s < 8; s++) pinMode(SEGMENTI[s], OUTPUT);
  for (byte k = 0; k < 4; k++) pinMode(ADGILI[k], OUTPUT);
}

void loop() {
  int ricxvi = (millis() / 10) % 10000;      // წამის მეასედები
  for (int k = 3; k >= 0; k--) {
    byte xazebi = CIPRI[ricxvi % 10];
    if (k == 1) bitSet(xazebi, 7);           // წერტილი მეორე ციფრის შემდეგ
    achvene(k, xazebi);
    ricxvi = ricxvi / 10;
    delay(2);
  }
}
` },
  muxtimer: { title: 'ინდიკატორს წყვეტა მართავს', view: 'none', code: `const byte SEGMENTI[] = {7, 9, 3, 5, 6, 8, 2, 4};   // a b c d e f g წერტილი
const byte ADGILI[] = {A3, A1, A0, A2};             // ციფრების საერთო ფეხები
const byte CIPRI[] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,   // 0 1 2 3 4
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111    // 5 6 7 8 9
};
volatile byte ekrani[4];      // რა უნდა აჩვენოს თითოეულმა ციფრმა

void achvene(byte k, byte xazebi) {
  for (byte i = 0; i < 4; i++) digitalWrite(ADGILI[i], HIGH);             // ყველა ციფრი ითიშება
  for (byte s = 0; s < 8; s++) digitalWrite(SEGMENTI[s], bitRead(xazebi, s));
  digitalWrite(ADGILI[k], LOW);                                           // მხოლოდ ერთი ირთვება
}

ISR(TIMER2_COMPA_vect) {      // ყოველ 2 მილიწამში
  static byte k = 0;
  achvene(k, ekrani[k]);
  k = (k + 1) % 4;
}

void dawere(int ricxvi) {
  for (int k = 3; k >= 0; k--) {
    ekrani[k] = CIPRI[ricxvi % 10];
    ricxvi = ricxvi / 10;
  }
}

void setup() {
  for (byte s = 0; s < 8; s++) pinMode(SEGMENTI[s], OUTPUT);
  for (byte k = 0; k < 4; k++) pinMode(ADGILI[k], OUTPUT);
  TCCR2A = (1 << WGM21);                   // ნულდება, როცა OCR2A-ს მიაღწევს
  TCCR2B = (1 << CS22) | (1 << CS21);      // 16 MHz / 256 = 62 500 Hz
  OCR2A = 124;                             // 125 / 62 500 = 0,002 წამი
  TIMSK2 = (1 << OCIE2A);
}

void loop() {
  static int n = 0;
  dawere(n);
  n = n + 1;
  delay(1000);                // ინდიკატორი ამ დროსაც ანათებს
}
` },
  soilraw: { title: 'ნიადაგის სენსორის პირდაპირი ჩვენება', view: 'plot', code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(A0);
  Serial.print("ჩვენება:");
  Serial.println(n);
  delay(200);
}
` },
  soilmap: { title: 'ტენიანობა პროცენტებში', code: `const int SENSORI = A0, LED = 3;
const int MSHRALI = 573;      // ჩვენება მშრალ მიწაში
const int SVELI = 245;        // ჩვენება წყლით სავსე მიწაში

int tenianoba() {
  long jami = 0;
  for (int i = 0; i < 10; i++) jami += analogRead(SENSORI);
  int n = jami / 10;
  return constrain(map(n, MSHRALI, SVELI, 0, 100), 0, 100);
}

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int t = tenianoba();
  if (t < 30) digitalWrite(LED, HIGH);      // მცენარეს წყალი სჭირდება
  if (t > 45) digitalWrite(LED, LOW);
  Serial.print(t);
  Serial.println(" %");
  delay(300);
}
` },
  sonartime: { title: 'რამდენ ხანს იარა ბგერამ?', code: `const int TRIG = 7, ECHO = 8;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  digitalWrite(TRIG, HIGH);                // გაზომვა დაიწყე
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  unsigned long t = pulseIn(ECHO, HIGH);   // ბგერის გზის დრო, მკწმ
  Serial.print(t);
  Serial.println(" us");
  delay(300);
}
` },
  sonarcm: { title: 'მანძილი სანტიმეტრებში', code: `const int TRIG = 7, ECHO = 8;

// მანძილი სანტიმეტრებში; თუ ექო არ დაბრუნდა, პასუხია -1
float mandzili() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long t = pulseIn(ECHO, HIGH, 25000);
  if (t == 0) return -1;
  return t * 0.0343 / 2;
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  float d = mandzili();
  if (d < 0) {
    Serial.println("საგანი არ ჩანს");
  } else {
    Serial.print(d, 1);
    Serial.println(" სმ");
  }
  delay(300);
}
` },
  sonarpark: { title: 'პარკირების სენსორი', code: `const int TRIG = 7, ECHO = 8, LED = 9;
const int AXLOS = 4, SHORS = 18;           // ზღვრები, სმ
unsigned long gazomva = 0, cimcimi = 0;
float d = -1;

float mandzili() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long t = pulseIn(ECHO, HIGH, 25000);
  if (t == 0) return -1;
  return t * 0.0343 / 2;
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
}

void loop() {
  unsigned long axla = millis();

  if (axla - gazomva >= 100) {             // წამში ათი გაზომვა
    gazomva = axla;
    d = mandzili();
    Serial.println(d, 1);
  }

  if (d < 0 || d > SHORS) {
    digitalWrite(LED, LOW);                // გზა თავისუფალია
  } else if (d < AXLOS) {
    digitalWrite(LED, HIGH);               // გაჩერდი!
  } else {
    int pauza = map(d, AXLOS, SHORS, 50, 500);
    if (axla - cimcimi >= pauza) {
      cimcimi = axla;
      digitalWrite(LED, !digitalRead(LED));
    }
  }
}
` },
  sonarc: { title: 'მანძილის გაზომვა სუფთა C ენაზე', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  DDRD |= (1 << PD7);                      // D7: TRIG
  DDRB |= (1 << PB1);                      // D9: შუქდიოდი
  TCCR1B = (1 << CS11);                    // ტაიმერის ერთი ნაბიჯი 0,5 მკწმ-ია

  while (1) {
    _delay_ms(60);                         // წინა ექო ჩაცხრა, სენსორი მზადაა
    PORTD |= (1 << PD7);
    _delay_us(10);
    PORTD &= ~(1 << PD7);

    while (!(PINB & (1 << PB0))) {}        // D8: ECHO იმპულსის დასაწყისი
    TCNT1 = 0;
    while (PINB & (1 << PB0)) {}           // იმპულსის დასასრული
    uint16_t n = TCNT1;

    if (n < 1166) PORTB |= (1 << PB1);     // საგანი 10 სმ-ზე ახლოა
    else PORTB &= ~(1 << PB1);
  }
}
` },
  servothree: { title: 'სამი კუთხე', view: 'none', code: `#include <Servo.h>

Servo mxari;

void setup() {
  mxari.attach(9);        // ნარინჯისფერი სადენი D9 ფეხზეა
}

void loop() {
  mxari.write(0);
  delay(1000);
  mxari.write(90);
  delay(1000);
  mxari.write(180);
  delay(1000);
}
` },
  servoknob: { title: 'სახელური კუთხეს მართავს', code: `#include <Servo.h>

const int SAXELURI = A0;
Servo mxari;

void setup() {
  Serial.begin(9600);
  mxari.attach(9);
}

void loop() {
  int x = analogRead(SAXELURI);
  int kutxe = map(x, 0, 1023, 0, 180);
  mxari.write(kutxe);
  Serial.println(kutxe);
  delay(20);              // ახალი იმპულსი ყოველ 20 მწმ-ში იგზავნება
}
` },
  servosoft: { title: 'მდორე მოძრაობა', code: `#include <Servo.h>

const unsigned long NABIJI = 15;   // ერთი გრადუსი 15 მილიწამში
Servo mxari;
int axla = 90, mizani = 90;
unsigned long bolo = 0;

void midi() {                      // მიზნისკენ ერთი გრადუსით
  if (axla == mizani || millis() - bolo < NABIJI) return;
  bolo = millis();
  axla += mizani > axla ? 1 : -1;
  mxari.write(axla);
}

void setup() {
  Serial.begin(9600);
  mxari.attach(9);
  mxari.write(axla);
}

void loop() {
  midi();
  if (axla == mizani) {
    mizani = mizani == 150 ? 30 : 150;
    Serial.print("ახალი მიზანი: ");
    Serial.println(mizani);
  }
}
` },
  servoc: { title: 'იმპულსი ტაიმერიდან, სუფთა C', lang: 'c', view: 'none', code: `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  DDRB |= (1 << PB1);                                   // D9 გამოსავალია
  TCCR1A = (1 << COM1A1) | (1 << WGM11);
  TCCR1B = (1 << WGM13) | (1 << WGM12) | (1 << CS11);   // ნაბიჯი 0,5 მკწმ
  ICR1 = 39999;                                         // პერიოდი 20 მწმ

  while (1) {
    OCR1A = 2000;                                       // 1 მწმ
    _delay_ms(1000);
    OCR1A = 4000;                                       // 2 მწმ
    _delay_ms(1000);
  }
}
` },
  armtest: { title: 'ძრავის შემოწმება', view: 'none', code: `#include <Servo.h>

Servo dzrava;

void setup() {
  dzrava.attach(8);
}

void loop() {
  dzrava.write(0);
  delay(1000);
  dzrava.write(90);
  delay(1000);
  dzrava.write(180);
  delay(1000);
}
` },
  armbase: { title: 'ფუძის ბრუნვა', view: 'none', code: `#include <Servo.h>

Servo pudze;

void setup() {
  pudze.attach(8);
}

void loop() {
  for (int k = 30; k <= 150; k++) {     // წინ
    pudze.write(k);
    delay(15);
  }
  for (int k = 150; k >= 30; k--) {     // და უკან
    pudze.write(k);
    delay(15);
  }
}
` },
  armlinks: { title: 'მხარი და იდაყვი', view: 'none', code: `#include <Servo.h>

Servo pudze, mxari, idayvi;

// s არის გავლილი გზის ნაწილი: 0 დასაწყისია, 100 კი ბოლო
void poza(int s) {
  mxari.write(map(s, 0, 100, 110, 45));
  idayvi.write(map(s, 0, 100, 60, 125));
  delay(20);
}

void setup() {
  pudze.attach(8);
  mxari.attach(9);
  idayvi.attach(10);
  pudze.write(90);
}

void loop() {
  for (int s = 0; s <= 100; s++) poza(s);
  for (int s = 100; s >= 0; s--) poza(s);
}
` },
  armclaw: { title: 'მარწუხის შემოწმება', view: 'none', code: `#include <Servo.h>

const int GIA = 60, DAXURULI = 84;
Servo pudze, mxari, idayvi, marwuxi;

void setup() {
  pudze.attach(8);
  mxari.attach(9);
  idayvi.attach(10);
  marwuxi.attach(11);
  pudze.write(90);
  mxari.write(80);
  idayvi.write(100);
}

void loop() {
  marwuxi.write(GIA);
  delay(1000);
  marwuxi.write(DAXURULI);
  delay(1000);
}
` },
  arm: { title: 'მექანიკური მკლავი', view: 'none', code: `#include <Servo.h>

const int DZRAVEBI[4] = {8, 9, 10, 11};        // ფუძე, მხარი, იდაყვი, მარწუხი
const int SAXELUREBI[4] = {A3, A2, A1, A0};
const int GILAKI = 2, MAQS = 20;
const unsigned long NABIJI = 12;               // ერთი გრადუსი ამდენ მილიწამში

// კუბი A წერტილიდან B-ში და უკან: ოთხივე ძრავის კუთხე ყოველ პოზაში
byte pozebi[MAQS][4] = {
  {150, 57, 107, 60}, {150, 24, 120, 60}, {150, 24, 120, 84}, {150, 57, 107, 84},
  {30, 57, 107, 84},  {30, 24, 120, 84},  {30, 24, 120, 60},  {30, 57, 107, 60},
  {30, 24, 120, 60},  {30, 24, 120, 84},  {30, 57, 107, 84},  {150, 57, 107, 84},
  {150, 24, 120, 84}, {150, 24, 120, 60}
};
int raodenoba = 14, nomeri = 0;
bool imeorebs = true, axali = false;           // მოძრაობას იმეორებს; ახალი ჩანაწერი იწყება

Servo dzravebi[4];
int saidan[4] = {90, 90, 90, 60}, axla[4] = {90, 90, 90, 60};
int gavlili = 0, gza = 0;                      // რამდენი გრადუსი გავიარეთ და რამდენია სულ
unsigned long bolo = 0, dacheris = 0;
bool dacherili = false, grdzeli = false;

void gaushvi(int i) {                          // მოძრაობა i პოზისკენ
  nomeri = i;
  gavlili = gza = 0;
  for (int k = 0; k < 4; k++) {
    saidan[k] = axla[k];
    gza = max(gza, abs(pozebi[i][k] - axla[k]));
  }
}

void gaimeore() {
  if (gavlili >= gza) {                        // პოზაში მივედით: მცირე პაუზა და შემდეგი
    if (millis() - bolo > 250) gaushvi((nomeri + 1) % raodenoba);
    return;
  }
  if (millis() - bolo < NABIJI) return;
  bolo = millis();
  gavlili++;
  for (int k = 0; k < 4; k++) {                // ოთხივე ძრავა ერთდროულად მიდის
    axla[k] = saidan[k] + (long)(pozebi[nomeri][k] - saidan[k]) * gavlili / gza;
    dzravebi[k].write(axla[k]);
  }
}

void saxelurit() {
  if (millis() - bolo < 20) return;
  bolo = millis();
  for (int k = 0; k < 4; k++) {
    int mizani = k < 3 ? map(analogRead(SAXELUREBI[k]), 0, 1023, 0, 180)
                       : map(analogRead(SAXELUREBI[k]), 0, 1023, 55, 95);
    axla[k] += constrain(mizani - axla[k], -3, 3);   // მკვეთრი ნახტომის გარეშე
    dzravebi[k].write(axla[k]);
  }
}

void mokle() {                                 // პოზის დამახსოვრება
  if (imeorebs) return;
  if (axali) { raodenoba = 0; axali = false; }
  if (raodenoba == MAQS) return;
  for (int k = 0; k < 4; k++) pozebi[raodenoba][k] = axla[k];
  raodenoba++;
  Serial.print("პოზა ");
  Serial.println(raodenoba);
}

void gadartva() {                              // გამეორება ან ხელით მართვა
  imeorebs = !imeorebs;
  axali = !imeorebs;
  digitalWrite(LED_BUILTIN, imeorebs);
  Serial.println(imeorebs ? "ვიმეორებ" : "სახელურებით");
  if (imeorebs) gaushvi(0);
}

void gilaki() {
  bool dachera = digitalRead(GILAKI) == LOW;
  if (dachera && !dacherili) { dacheris = millis(); grdzeli = false; }
  if (dachera && !grdzeli && millis() - dacheris > 800) { grdzeli = true; gadartva(); }
  if (!dachera && dacherili && !grdzeli && millis() - dacheris > 30) mokle();
  dacherili = dachera;
}

void setup() {
  Serial.begin(9600);
  pinMode(GILAKI, INPUT_PULLUP);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, HIGH);
  for (int k = 0; k < 4; k++) {
    dzravebi[k].write(axla[k]);
    dzravebi[k].attach(DZRAVEBI[k]);
  }
  gaushvi(0);
}

void loop() {
  gilaki();
  if (imeorebs) gaimeore();
  else saxelurit();
}
` },
  floatread: { title: 'ავზში წყალია?', view: 'none', code: `const int TIVTIVA = 2, LED = 3;

void setup() {
  pinMode(TIVTIVA, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  bool wyali = digitalRead(TIVTIVA) == LOW;      // კონტაქტი შეკრულია
  digitalWrite(LED, !wyali);                     // შუქდიოდი ცარიელ ავზზე გვაფრთხილებს
}
` },
  floatcalm: { title: 'ტალღა აღარ გვატყუებს', code: `const int TIVTIVA = 2, LED = 3;
const unsigned long LODINI = 1000;      // ამდენ ხანს უნდა გრძელდებოდეს ცვლილება

bool wyali = true;
unsigned long bolo = 0;                 // როდის ემთხვეოდა ბოლოს ჩვენება დამახსოვრებულს

void setup() {
  Serial.begin(9600);
  pinMode(TIVTIVA, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  bool axla = digitalRead(TIVTIVA) == LOW;
  if (axla == wyali) bolo = millis();
  if (millis() - bolo >= LODINI) {
    wyali = axla;
    bolo = millis();
    Serial.println(wyali ? "წყალი საკმარისია" : "ავზი დაცარიელდა");
  }
  digitalWrite(LED, !wyali);
}
` },
  pumptest: { title: 'ტუმბო ირთვება და ითიშება', view: 'none', code: `const int TUMBO = 3;

void setup() {
  pinMode(TUMBO, OUTPUT);
}

void loop() {
  digitalWrite(TUMBO, HIGH);
  delay(3000);
  digitalWrite(TUMBO, LOW);
  delay(2000);
}
` },
  pumpsoft: { title: 'ტუმბო ნელ-ნელა ირთვება', view: 'none', code: `const int TUMBO = 3;

void setup() {
  pinMode(TUMBO, OUTPUT);
}

void loop() {
  for (int i = 80; i <= 255; i += 5) {      // ერთ წამში სრულ ძალამდე
    analogWrite(TUMBO, i);
    delay(30);
  }
  delay(2000);
  digitalWrite(TUMBO, LOW);
  delay(2000);
}
` },
  pumpdose: { title: 'ზუსტად 100 მილილიტრი', code: `const int TUMBO = 3;
const float XARJI = 14.0;      // მილილიტრი წამში, გაზომე შენს ტუმბოზე

void dausxi(int ml) {
  unsigned long dro = ml / XARJI * 1000;      // მილიწამები
  Serial.print(ml);
  Serial.print(" მლ, ");
  Serial.print(dro);
  Serial.println(" მწმ");
  digitalWrite(TUMBO, HIGH);
  delay(dro);
  digitalWrite(TUMBO, LOW);
}

void setup() {
  Serial.begin(9600);
  pinMode(TUMBO, OUTPUT);
  dausxi(30);
  delay(1000);
  dausxi(60);
}

void loop() {
}
` },
  oledhello: { title: 'პირველი ტექსტი ეკრანზე', view: 'none', code: `#include "Ekrani.h"

Ekrani ekrani;

void setup() {
  ekrani.begin();
  ekrani.println("გამარჯობა!");
  ekrani.setTextSize(2);
  ekrani.print("გონიერი");
  ekrani.display();
}

void loop() {
}
` },
  oledshapes: { title: 'წერტილი, ხაზი, წრე და მართკუთხედი', view: 'none', code: `#include "Ekrani.h"

Ekrani ekrani;

void setup() {
  ekrani.begin();
  ekrani.drawRect(0, 0, 128, 64);            // ჩარჩო
  ekrani.drawLine(0, 63, 40, 20);
  ekrani.drawLine(40, 20, 80, 63);           // სახურავი
  ekrani.fillCircle(104, 16, 9);             // მზე
  ekrani.fillRect(32, 44, 16, 19);           // კარი
  for (int x = 0; x < 128; x += 4) ekrani.drawPixel(x, 58);
  ekrani.display();
}

void loop() {
}
` },
  oledlive: { title: 'წამზომი და ავზის დონე', view: 'none', code: `#include "Ekrani.h"

Ekrani ekrani;

void setup() {
  ekrani.begin();
}

void loop() {
  int wami = millis() / 1000;
  int done = 50 + 45 * sin(millis() / 2000.0);      // ავზის დონე, %

  ekrani.clearDisplay();
  ekrani.print("დრო: ");
  ekrani.print(wami);
  ekrani.println(" წამი");
  ekrani.print("წყალი: ");
  ekrani.print(done);
  ekrani.print(" %");
  ekrani.drawRect(0, 40, 128, 20);
  ekrani.fillRect(2, 42, done * 124 / 100, 16);
  ekrani.display();
}
` },
  irscreen: { title: 'ნაბიჯი 1: ეკრანი', view: 'none', code: `#include "Ekrani.h"

Ekrani ekrani;

void setup() {
  ekrani.begin();
  ekrani.println("სარწყავი");
  ekrani.println("სისტემა მზადაა");
  ekrani.display();
}

void loop() {
}
` },
  irsoil: { title: 'ნაბიჯი 2: სენსორი', code: `#include "Ekrani.h"

const int SENSORI = A0;
const int MSHRALI = 573;      // ჩვენება მშრალ მიწაში
const int SVELI = 245;        // ჩვენება სველ მიწაში

Ekrani ekrani;

int tenianoba() {
  long jami = 0;
  for (int i = 0; i < 10; i++) jami += analogRead(SENSORI);
  return constrain(map(jami / 10, MSHRALI, SVELI, 0, 100), 0, 100);
}

void setup() {
  Serial.begin(9600);
  ekrani.begin();
}

void loop() {
  int t = tenianoba();
  Serial.println(t);
  ekrani.clearDisplay();
  ekrani.print("მიწა: ");
  ekrani.print(t);
  ekrani.print(" %");
  ekrani.display();
  delay(300);
}
` },
  irfloat: { title: 'ნაბიჯი 3: ტივტივა', view: 'none', code: `#include "Ekrani.h"

const int TIVTIVA = 2;

Ekrani ekrani;

void setup() {
  pinMode(TIVTIVA, INPUT_PULLUP);
  ekrani.begin();
}

void loop() {
  bool wyali = digitalRead(TIVTIVA) == LOW;
  ekrani.clearDisplay();
  ekrani.println(wyali ? "წყალი არის" : "ავზი შეავსე");
  ekrani.display();
  delay(200);
}
` },
  irpump: { title: 'ნაბიჯი 4: ტუმბო', view: 'none', code: `const int TUMBO = 3;

void setup() {
  pinMode(TUMBO, OUTPUT);
}

void loop() {
  digitalWrite(TUMBO, HIGH);
  delay(1000);
  digitalWrite(TUMBO, LOW);
  delay(3000);
}
` },
  irrigation: { title: 'სარწყავი სისტემა', view: 'plot', code: `#include "Ekrani.h"

const int SENSORI = A0, TIVTIVA = 2, TUMBO = 3;
const int MSHRALI = 573, SVELI = 245;      // შენი სენსორის ორი რიცხვი
const int DABALI = 35, MAGALI = 60;        // მორწყვის ზღვრები, %
const unsigned long MORWYVA = 3000;        // ერთი დოზა, მწმ
const unsigned long SHEWOVA = 6000;        // რამდენ ხანს ველოდებით შეწოვას, მწმ
const int MAQS = 8;                        // დოზების უდიდესი რაოდენობა

enum Mdgomareoba { LODINI, RWYAVS, SHEIWOVS, CARIELI, SHECDOMA };
const char *SAXELI[] = {"ველოდები", "ვრწყავ", "იწოვება", "ავზი შეავსე", "ნახე სენსორი"};

Ekrani ekrani;
Mdgomareoba axla = LODINI;
unsigned long dawyeba = 0, bolo = 0;       // მდგომარეობის დასაწყისი და ეკრანის ბოლო განახლება
int doza = 0;

int tenianoba() {
  long jami = 0;
  for (int i = 0; i < 10; i++) jami += analogRead(SENSORI);
  return constrain(map(jami / 10, MSHRALI, SVELI, 0, 100), 0, 100);
}

void gadadi(Mdgomareoba shemdegi) {
  axla = shemdegi;
  dawyeba = millis();
  digitalWrite(TUMBO, axla == RWYAVS);     // ტუმბო მხოლოდ ერთ მდგომარეობაში მუშაობს
}

void achvene(int t) {
  ekrani.clearDisplay();
  ekrani.print("მიწა: ");
  ekrani.print(t);
  ekrani.println(" %");
  ekrani.drawRect(0, 20, 128, 12);
  ekrani.fillRect(2, 22, t * 124L / 100, 8);
  ekrani.setCursor(0, 40);
  ekrani.print(SAXELI[axla]);
  ekrani.display();
  Serial.print("ტენიანობა:");
  Serial.print(t);
  Serial.print(",ტუმბო:");
  Serial.println(axla == RWYAVS ? 20 : 0);
}

void setup() {
  pinMode(TUMBO, OUTPUT);
  pinMode(TIVTIVA, INPUT_PULLUP);
  Serial.begin(9600);
  ekrani.begin();
}

void loop() {
  int t = tenianoba();
  bool wyali = digitalRead(TIVTIVA) == LOW;
  unsigned long gavida = millis() - dawyeba;

  if (!wyali && axla != CARIELI) gadadi(CARIELI);
  switch (axla) {
    case LODINI:
      if (t < DABALI) { doza = 1; gadadi(RWYAVS); }
      break;
    case RWYAVS:
      if (gavida >= MORWYVA) gadadi(SHEIWOVS);
      break;
    case SHEIWOVS:
      if (gavida < SHEWOVA) break;
      if (t >= MAGALI) gadadi(LODINI);
      else if (doza >= MAQS) gadadi(SHECDOMA);
      else { doza++; gadadi(RWYAVS); }
      break;
    case CARIELI:
      if (!wyali) dawyeba = millis();      // სამი წამი ითვლება მხოლოდ მაშინ, როცა წყალი არის
      else if (gavida >= 3000) gadadi(LODINI);
      break;
    case SHECDOMA:                         // მხოლოდ გადატვირთვა აბრუნებს სამუშაო რეჟიმში
      break;
  }

  if (millis() - bolo >= 500) {
    bolo = millis();
    achvene(t);
  }
}
` },
  twscreen: { title: 'ნაბიჯი 1: ეკრანი', view: 'none', code: `#include "Ekrani.h"

Ekrani ekrani;

void setup() {
  ekrani.begin();
  ekrani.println("წყალსადენი");
  ekrani.println("კოშკი მზადაა");
  ekrani.display();
}

void loop() {
}
` },
  twlevel: { title: 'ნაბიჯი 2: წყლის დონე', code: `#include "Ekrani.h"

const int TRIG = 7, ECHO = 8;
const float SIMAGLE = 13.6;      // სენსორიდან ავზის ფსკერამდე, სმ

Ekrani ekrani;

float mandzili() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH, 25000) * 0.0343 / 2;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
  ekrani.begin();
}

void loop() {
  float d = mandzili();
  float done = SIMAGLE - d;
  Serial.println(done, 1);
  ekrani.clearDisplay();
  ekrani.print("წყლამდე: ");
  ekrani.println(d, 1);
  ekrani.print("დონე: ");
  ekrani.print(done, 1);
  ekrani.display();
  delay(300);
}
` },
  twfloat: { title: 'ნაბიჯი 3: ტივტივა', view: 'none', code: `#include "Ekrani.h"

const int TIVTIVA = 2;

Ekrani ekrani;

void setup() {
  pinMode(TIVTIVA, INPUT_PULLUP);
  ekrani.begin();
}

void loop() {
  bool wyali = digitalRead(TIVTIVA) == LOW;
  ekrani.clearDisplay();
  ekrani.println(wyali ? "ჭაში წყალია" : "ჭა ცარიელია");
  ekrani.display();
  delay(200);
}
` },
  twpump: { title: 'ნაბიჯი 4: ტუმბო', view: 'none', code: `const int TUMBO = 9;

void setup() {
  pinMode(TUMBO, OUTPUT);
}

void loop() {
  digitalWrite(TUMBO, HIGH);
  delay(3000);
  digitalWrite(TUMBO, LOW);
  delay(4000);
}
` },
  tower: { title: 'წყალსადენი კოშკი', view: 'plot', code: `#include "Ekrani.h"

const int TIVTIVA = 2, TRIG = 7, ECHO = 8, TUMBO = 9, SIGNALI = 10;
const float SIMAGLE = 13.6;                // სენსორიდან ავზის ფსკერამდე, სმ
const float DABALI = 4, MAGALI = 8;        // ტუმბოს ჩართვისა და გათიშვის დონე, სმ
const unsigned long LODINI = 10000;        // ამ დროში დონე უნდა გაიზარდოს, მწმ
const float ZRDA = 0.2;                    // უმცირესი ზრდა ამ დროში, სმ

enum Mdgomareoba { SAVSEA, IVSEBA, CARIELIA, XARVEZI };
const char *SAXELI[] = {"წყალი საკმარისია", "ავზი ივსება", "ჭა ცარიელია", "ხარვეზი!"};

Ekrani ekrani;
Mdgomareoba axla = SAVSEA;
float done = 0, sawyisi = 0;               // დონე ახლა და შემოწმების დასაწყისში
unsigned long dawyeba = 0, bolo = 0, naxva = 0;

float mandzili() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH, 25000) * 0.0343 / 2;
}

float shua() {                             // ბოლო სამი გაზომვის მედიანა
  static float d[3];
  static byte i = 0;
  d[i] = mandzili();
  i = (i + 1) % 3;
  return max(min(d[0], d[1]), min(max(d[0], d[1]), d[2]));
}

void gadadi(Mdgomareoba shemdegi) {
  axla = shemdegi;
  dawyeba = millis();
  sawyisi = done;
  digitalWrite(TUMBO, axla == IVSEBA);     // ტუმბო მხოლოდ ერთ მდგომარეობაში მუშაობს
}

void achvene() {
  ekrani.clearDisplay();
  ekrani.print("დონე: ");
  ekrani.print(done, 1);
  ekrani.println(" სმ");
  ekrani.drawRect(0, 20, 128, 12);
  ekrani.fillRect(2, 22, constrain(done, 0, 10) * 12.4, 8);
  ekrani.setCursor(0, 40);
  ekrani.print(SAXELI[axla]);
  ekrani.display();
  Serial.print("დონე:");
  Serial.print(done, 1);
  Serial.print(",ტუმბო:");
  Serial.println(axla == IVSEBA ? 2 : 0);
}

void setup() {
  pinMode(TIVTIVA, INPUT_PULLUP);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(TUMBO, OUTPUT);
  pinMode(SIGNALI, OUTPUT);
  Serial.begin(9600);
  ekrani.begin();
  for (int i = 0; i < 3; i++) { shua(); delay(60); }
}

void loop() {
  if (millis() - bolo < 100) return;       // წამში ათი გაზომვა
  bolo = millis();
  done = SIMAGLE - shua();
  bool wyali = digitalRead(TIVTIVA) == LOW;
  unsigned long gavida = millis() - dawyeba;

  if (axla != XARVEZI && (done < -1 || done > 12)) gadadi(XARVEZI);
  switch (axla) {
    case SAVSEA:
      if (done < DABALI) gadadi(wyali ? IVSEBA : CARIELIA);
      break;
    case IVSEBA:
      if (!wyali) gadadi(CARIELIA);
      else if (done >= MAGALI) gadadi(SAVSEA);
      else if (gavida >= LODINI) gadadi(done - sawyisi < ZRDA ? XARVEZI : IVSEBA);
      break;
    case CARIELIA:
      if (!wyali) dawyeba = millis();      // სამი წამი ითვლება მხოლოდ მაშინ, როცა წყალი არის
      else if (gavida >= 3000) gadadi(SAVSEA);
      break;
    case XARVEZI:                          // მხოლოდ გადატვირთვა აბრუნებს სამუშაო რეჟიმში
      if (gavida % 1000 < 100) tone(SIGNALI, 2000, 300);
      break;
  }

  if (millis() - naxva >= 500) {
    naxva = millis();
    achvene();
  }
}
` },
  oledball: { title: 'ბურთი ეკრანზე', code: `#include "Ekrani.h"

Ekrani ekrani;
int x = 20, y = 20, dx = 3, dy = 2;
unsigned long bolo = 0;

void setup() {
  Serial.begin(9600);
  ekrani.begin();
}

void loop() {
  x += dx;
  y += dy;
  if (x < 6 || x > 121) dx = -dx;      // კედელთან მიმართულება იცვლება
  if (y < 6 || y > 57) dy = -dy;

  ekrani.clearDisplay();
  ekrani.drawRect(0, 0, 128, 64);
  ekrani.fillCircle(x, y, 5);
  ekrani.display();

  Serial.println(millis() - bolo);     // რამდენი მილიწამი დასჭირდა კადრს
  bolo = millis();
}
` },
};
