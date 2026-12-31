import type { Lang } from '../model/types';

/** კომპილატორის ერთი შეცდომა: რა მოხდა, როგორ გასწორდება და რა დაწერა თავად კომპილატორმა. */
export interface Problem { line?: number; col?: number; text: string; hint?: string; /** იგივე ახსნა ინგლისურად. */ en: { text: string; hint?: string }; raw: string }
interface Entry { line?: number; col?: number; msg: string; near?: string }

/** სახელები, რომლებსაც დამწყები ყველაზე ხშირად სხვა რეგისტრით წერს. */
const KNOWN = 'setup loop pinMode digitalWrite digitalRead analogRead analogWrite analogReference delay delayMicroseconds millis micros tone noTone pulseIn shiftOut shiftIn map constrain random randomSeed attachInterrupt detachInterrupt digitalPinToInterrupt interrupts noInterrupts bitRead bitWrite bitSet bitClear HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN RISING FALLING CHANGE Serial Servo Wire SPI EEPROM String begin print println available read write true false if else for while switch case break continue return void int long float double char byte bool boolean unsigned const'.split(' ');
const right = new Map(KNOWN.map((w) => [w.toLowerCase(), w]));
/** რამდენი ასოს შეცვლით მიიღება ერთი სიტყვისგან მეორე. */
export function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
/** სწორი სახელი, თუ დაწერილი მასთან ძალიან ახლოსაა. */
function guess(name: string, code: string): string | undefined {
  const same = right.get(name.toLowerCase()); if (same && same !== name) return same;
  const own = [...new Set(code.replace(/\/\/.*|\/\*[^]*?\*\/|"[^"\n]*"/g, ' ').match(/[A-Za-z_]\w{2,}/g) ?? [])].filter((w) => w !== name && (code.match(new RegExp(`\\b${w}\\b`, 'g'))?.length ?? 0) > 1);
  const most = name.length > 5 ? 2 : 1; let best: string | undefined, d = most + 1;
  for (const w of [...own, ...KNOWN]) { const k = apart(name.toLowerCase(), w.toLowerCase()); if (k < d && w !== name) { d = k; best = w; } }
  return name.length > 2 ? best : undefined;
}
const HEADERS: Record<string, string> = { 'Servo.h': 'Servo', 'Wire.h': 'Wire', 'SPI.h': 'SPI', 'EEPROM.h': 'EEPROM', 'SoftwareSerial.h': 'SoftwareSerial' };
/** ხაზის ნომერი რიგობით რიცხვად: პირველ, მე-5, 21-ე. */
const nth = (n: number) => (n === 1 ? 'პირველ' : n <= 20 || (n < 100 && n % 20 === 0) || n % 100 === 0 ? `მე-${n}` : `${n}-ე`);
const BRACE = 'ყოველ გახსნილ { ფრჩხილს თავისი } ფრჩხილი სჭირდება.';
const BRACE_EN = 'Every opening brace { needs its own closing brace }.', CASE = 'დიდი და პატარა ასოები აქ სხვადასხვა ასოდ ითვლება.', CASE_EN = 'Capital and small letters are different letters here.';
const TOKEN: Record<string, string> = { ')': 'მრგვალი ფრჩხილი )', ']': 'კვადრატული ფრჩხილი ]', '}': 'ფიგურული ფრჩხილი }', '(': 'მრგვალი ფრჩხილი (', '{': 'ფიგურული ფრჩხილი {' };
/** ფუნქციის სახელი კომპილატორის აღწერიდან: 'void digitalWrite(uint8_t, uint8_t)' → digitalWrite და 2. */
const callee = (s: string): [string, number | undefined] => { const m = /([\w~]+)\s*\(([^)]*)\)/.exec(s); return m ? [m[1], /^\s*(void)?\s*$/.test(m[2]) ? 0 : m[2].split(',').length] : [s, undefined]; };
const takes = (n?: number) => (n === undefined ? '' : n === 0 ? ' მას ფრჩხილებში არაფერი სჭირდება.' : ` მას ${n} მნიშვნელობა სჭირდება.`);

type Said = Omit<Problem, 'raw'>;
/** კომპილატორის სტრიქონი → ახსნა ორ ენაზე. ის წესები მოდის ჯერ, რომლებიც უფრო კონკრეტულია. */
function say(e: Entry, code: string, lang: Lang): Said {
  const at = { line: e.line, col: e.col }, lines = code.split('\n'), m = e.msg; let q: RegExpExecArray | null;
  const own = e.line ? lines[e.line - 1] ?? '' : '', starts = e.col !== undefined && !own.slice(0, e.col - 1).trim();
  const is = (text: string, hint: string | undefined, en: string, enHint?: string, where: { line?: number; col?: number } = at): Said => ({ ...where, text, hint, en: { text: en, hint: enHint } });
  const maybe = (w?: string) => [w ? `შესაძლოა, ${w} უნდა ეწეროს.` : undefined, w ? `Did you mean ${w}?` : undefined] as const;
  /** წერტილმძიმე წინა ხაზს აკლია, თუ კომპილატორი ახალი ხაზის დასაწყისზე გაჩერდა. */
  const before = () => { let k = (e.line ?? 1) - 1; while (k > 0 && !lines[k - 1].replace(/\/\/.*/, '').trim()) k--; return starts && k > 0 ? { line: k, col: lines[k - 1].replace(/\s*(\/\/.*)?$/, '').length + 1 } : at; };

  if (/^stray '\\\d+' in program/.test(m)) {
    const c = [...own].find((x) => x.charCodeAt(0) > 127) ?? '';
    if (/[“”„‘’«»]/.test(own)) return is('ბრჭყალები სხვა ფორმისაა.', 'კოდში მხოლოდ სწორი ბრჭყალები " " გამოიყენება. ასეთი ბრჭყალი ხშირად სხვა პროგრამიდან გადმოკოპირებულ ტექსტს მოჰყვება.', 'These are typographic quotes.', 'Code needs straight quotes " ". Curly quotes usually come from text copied from another program.');
    const ka = /[ა-ჰ]/.test(c); return is(ka ? 'კოდში ქართული ასოა.' : `კოდში ზედმეტი სიმბოლოა${c.trim() ? `: ${c}` : ', რომელიც თვალით არ ჩანს'}.`, 'სახელებში მხოლოდ ლათინური ასოები, ციფრები და _ დაიშვება. ქართული ტექსტი მხოლოდ კომენტარსა და ბრჭყალებში შეგიძლიათ დაწეროთ.', ka ? 'There is a Georgian letter in the code.' : 'There is a character here that C++ does not allow.', 'Names may contain only Latin letters, digits and _. Other letters are fine inside comments and quotes.');
  }
  if ((q = /^missing terminating (.) character/.exec(m))) return is(`ტექსტი არ დამთავრდა: დამხურავი ${q[1]} აკლია.`, q[1] === "'" ? "ერთმაგ ბრჭყალებში მხოლოდ ერთი სიმბოლო იწერება, მაგალითად 'A'. ტექსტს ორმაგი ბრჭყალები სჭირდება." : 'ტექსტი ერთ ხაზზე უნდა დაიწყოს და დამთავრდეს.', `The text is not closed: the final ${q[1]} is missing.`, q[1] === "'" ? "Single quotes hold one character, such as 'A'. Text needs double quotes." : 'A text must start and end on the same line.');
  if (/^expected '}' at end of input|^expected declaration or statement at end of input/.test(m)) return is('ფიგურული ფრჩხილი } აკლია.', BRACE, 'A closing brace } is missing.', BRACE_EN);
  if (/^expected declaration before '}' token/.test(m)) return is('აქ ზედმეტი ფრჩხილია: }.', `ის წაშალეთ ან ნახეთ, ზემოთ რომელი ბლოკი დაიხურა ნაადრევად. ${BRACE}`, 'There is an extra closing brace } here.', `Delete it, or check which block above was closed too early. ${BRACE_EN}`);
  if (/^a function-definition is not allowed here/.test(m)) { let k = (e.line ?? 1) - 1; while (k > 0 && !lines[k - 1].trim()) k--; return is('ერთი ფუნქცია მეორის შიგნით აღმოჩნდა.', `წინა ფუნქციის ბოლოს დამხურავი } აკლია: ის ${nth(k)} ხაზის შემდეგ უნდა ეწეროს.`, 'One function starts inside another.', `The previous function has no closing brace }. It belongs after line ${k}.`, { line: e.line, col: 1 }); }
  if (/^expected (',' or )?';' before/.test(m) || /^expected ('[^']+'(, | or ))*';'/.test(m)) { if (/\bfor\s*\(/.test(own) && !starts) return is('for ციკლის ნაწილები წერტილმძიმით უნდა გამოიყოს.', 'სწორი ჩანაწერი ასეთია: for (int i = 0; i < 5; i++).', 'The three parts of a for loop are separated by semicolons.', 'The correct form is for (int i = 0; i < 5; i++).'); return is('ბრძანების ბოლოს წერტილმძიმე ; აკლია.', 'ყოველი ბრძანება და ცვლადის გამოცხადება წერტილმძიმით მთავრდება.', 'A semicolon ; is missing at the end of the statement.', 'Every statement and every variable declaration ends with a semicolon.', before()); }
  if ((q = /^expected '([)\]({}])' before (.*)/.exec(m))) {
    const def = /^\s*#\s*define\s+(\w+).*;\s*(\/\/.*)?$/.exec(own); if (def) return is(`#define ${def[1]} ხაზის ბოლოს წერტილმძიმე ზედმეტია.`, '#define ბრძანება არ არის და წერტილმძიმით არ მთავრდება.', `The semicolon after #define ${def[1]} should not be there.`, '#define is not a statement and does not end with a semicolon.');
    if (q[1] === ')' && /numeric constant|before '?[\w"]/.test(m) && /\w\s+\w/.test(own.slice(own.indexOf('(')))) return is('მნიშვნელობებს შორის მძიმე აკლია.', 'ფრჩხილებში ჩაწერილი მნიშვნელობები ერთმანეთისგან მძიმით გამოიყოფა, მაგალითად digitalWrite(13, HIGH).', 'A comma is missing between the values.', 'Values inside the parentheses are separated by commas, as in digitalWrite(13, HIGH).');
    return is(`${TOKEN[q[1]]} აკლია.`, q[1] === ')' ? 'დათვალეთ: გახსნილი და დახურული ფრჩხილების რაოდენობა ერთნაირი უნდა იყოს.' : undefined, `A ${q[1]} is missing.`, q[1] === ')' ? 'Count the parentheses: every ( needs its own ).' : undefined);
  }
  if ((q = /^'([^']+)' was not declared in this scope/.exec(m) ?? /^'([^']+)' undeclared/.exec(m))) {
    const name = q[1], alt = guess(name, code);
    if (lang === 'c' && /^(DDR|PORT|PIN)[BCD]\d?$|^(TCCR|OCR|ADMUX|ADCSR|UBRR|UCSR|UDR|TIMSK|EIMSK)/.test(name)) return is(`რეგისტრი ${name} უცნობია.`, 'კოდის დასაწყისში ჩაწერეთ: #include <avr/io.h>.', `The register ${name} is unknown.`, 'Write #include <avr/io.h> at the top of the code.');
    if (alt && alt.toLowerCase() === name.toLowerCase()) return is(`სახელი ${name} სხვანაირად იწერება: ${alt}.`, CASE, `${name} is spelled differently: ${alt}.`, CASE_EN);
    const call = new RegExp(`\\b${name.replace(/\W/g, '')}\\s*\\(`).test(own);
    return is(`${call ? 'ფუნქცია' : 'სახელი'} ${name} პროგრამაში არსად არის გამოცხადებული.`, maybe(alt)[0] ?? (call ? 'სახელი შეამოწმეთ ან ეს ფუნქცია თავად დაწერეთ.' : `თუ ეს ცვლადია, პროგრამის დასაწყისში გამოაცხადეთ, მაგალითად: int ${name} = 0;`), `The ${call ? 'function' : 'name'} ${name} is not declared anywhere in the program.`, maybe(alt)[1] ?? (call ? 'Check the spelling, or write this function yourself.' : `If it is a variable, declare it at the top of the program, for example: int ${name} = 0;`));
  }
  if ((q = /^'([^']+)' does not name a type/.exec(m))) {
    const alt = guess(q[1], code); if (alt && alt.toLowerCase() === q[1].toLowerCase()) return is(`ტიპი ${q[1]} სხვანაირად იწერება: ${alt}.`, CASE, `The type ${q[1]} is spelled differently: ${alt}.`, CASE_EN);
    if (new RegExp(`^\\s*${q[1]}\\s*(=|\\.|\\[|\\+|-)`).test(own)) return is('ბრძანება ფუნქციის გარეთ წერია.', 'ფუნქციების გარეთ ცვლადის მხოლოდ გამოცხადებაა შესაძლებელი. ბრძანება setup ან loop ფუნქციაში გადაიტანეთ.', 'This statement is outside any function.', 'Outside functions you can only declare variables. Move the statement into setup or loop.');
    return is(`${q[1]} ცნობილი ტიპი არ არის.`, maybe(alt)[0] ?? 'თუ ეს ბიბლიოთეკის ტიპია, მისი #include კოდის დასაწყისში უნდა ეწეროს.', `${q[1]} is not a known type.`, maybe(alt)[1] ?? 'If the type comes from a library, its #include must be at the top of the code.');
  }
  if (/^expected constructor, destructor, or type conversion|^expected unqualified-id/.test(m)) return is('ბრძანება ფუნქციის გარეთ წერია.', 'ბრძანებები setup ან loop ფუნქციის ფიგურულ ფრჩხილებში უნდა იყოს. შესაძლოა, ზემოთ ერთი } ზედმეტია.', 'This statement is outside any function.', 'Statements belong inside the braces of setup or loop. There may be an extra } above.');
  if ((q = /has no member named '([^']+)'/.exec(m))) { const cls = /'(?:class |struct )?(\w+)' has no/.exec(m)?.[1], name = cls === 'HardwareSerial' ? 'Serial' : cls, alt = guess(q[1], code) ?? /did you mean '([^']+)'/.exec(m)?.[1]; return is(`${name}-ს ბრძანება ${q[1]} არ აქვს.`, maybe(alt)[0], `${name} has no command called ${q[1]}.`, maybe(alt)[1]); }
  if ((q = /^too (few|many) arguments to function '([^']+)'/.exec(m))) { let [name, n] = callee(q[2]); if (n === undefined) { const d = new RegExp(`\\b${name}\\s*\\(([^)]*)\\)\\s*\\{`).exec(code); if (d) n = callee(`${name}(${d[1]})`)[1]; } const few = q[1] === 'few', two = name === 'digitalWrite' ? ['ჯერ ფეხის ნომერი იწერება, შემდეგ კი HIGH ან LOW.', 'The pin number comes first, then HIGH or LOW.'] : name === 'pinMode' ? ['ჯერ ფეხის ნომერი იწერება, შემდეგ კი OUTPUT, INPUT ან INPUT_PULLUP.', 'The pin number comes first, then OUTPUT, INPUT or INPUT_PULLUP.'] : [undefined, undefined]; return is(`${name} ფუნქციას ${few ? 'ნაკლები' : 'ზედმეტი'} მნიშვნელობა მიეცა.${takes(n)}`, two[0], `${name} was given too ${few ? 'few' : 'many'} values.${n === undefined ? '' : ` It takes ${n || 'none'}.`}`, two[1]); }
  if ((q = /^redefinition of '([^']+)'/.exec(m) ?? /^conflicting declaration '([^']+)'/.exec(m))) { const f = /\(/.test(q[1]), name = f ? callee(q[1])[0] : q[1].split(/\s+/).pop()!.replace(/\W/g, ''), first = e.near; return is(`${f ? 'ფუნქცია' : 'ცვლადი'} ${name} მეორედ არის გამოცხადებული.${first ? ` პირველად ის ${nth(+first)} ხაზზე წერია.` : ''}`, f ? 'ერთ პროგრამაში setup და loop მხოლოდ თითო-თითო შეიძლება იყოს. ორივეს შიგთავსი ერთში გააერთიანეთ.' : 'ტიპი მხოლოდ პირველ ჯერზე იწერება. შემდეგ ცვლადს მხოლოდ სახელით მიმართავენ.', `The ${f ? 'function' : 'variable'} ${name} is declared twice.${first ? ` The first one is on line ${first}.` : ''}`, f ? 'A program can have only one setup and one loop. Join the two bodies into one.' : 'Write the type only the first time. After that, use the variable by its name alone.'); }
  if (/^'else' without a previous 'if'/.test(m)) return is('else ბრძანებას თავისი if არ აქვს.', 'შეამოწმეთ, if პირობის ფრჩხილის შემდეგ წერტილმძიმე ხომ არ წერია და ფიგურული ფრჩხილები სწორად არის თუ არა დახურული.', 'This else has no matching if.', 'Check for a semicolon right after the if condition, and check that the braces are closed correctly.');
  if (/^lvalue required as left operand of assignment/.test(m)) return is('ტოლობის ერთ ნიშანს მინიჭება აღნიშნავს და არა შედარება.', 'შესადარებლად ორი ნიშანი დაწერეთ: if (digitalRead(2) == HIGH).', 'A single = assigns a value, it does not compare.', 'To compare, write two signs: if (digitalRead(2) == HIGH).');
  if ((q = /^assignment of read-only variable '([^']+)'/.exec(m))) return is(`${q[1]} მუდმივაა და მისი შეცვლა არ შეიძლება.`, 'თუ მნიშვნელობა უნდა იცვლებოდეს, გამოცხადებაში სიტყვა const წაშალეთ.', `${q[1]} is a constant and cannot be changed.`, 'If the value has to change, remove the word const from the declaration.');
  if (/^void value not ignored/.test(m)) return is('ეს ფუნქცია მნიშვნელობას არ აბრუნებს.', 'მისი შედეგი ცვლადში ვერ ჩაიწერება. ფუნქცია ცალკე ბრძანებად გამოიძახეთ.', 'This function does not return a value.', 'Its result cannot be stored in a variable. Call it as a separate statement.');
  if ((q = /^too many initializers for '\w+ \[(\d+)\]'/.exec(m))) return is(`მასივში ${q[1]} ადგილია, მნიშვნელობა კი მეტი წერია.`, 'ფრჩხილებში ჩაწერილი რიცხვი გაზარდეთ ან ზედმეტი მნიშვნელობები წაშალეთ.', `The array has room for ${q[1]} values, but more are listed.`, 'Increase the number in the brackets or remove the extra values.');
  if ((q = /^(break|continue) statement not within/.exec(m))) return is(`${q[1]} მხოლოდ ${q[1] === 'break' ? 'ციკლსა და switch ბლოკში' : 'ციკლში'} მუშაობს.`, undefined, `${q[1]} works only inside a loop${q[1] === 'break' ? ' or a switch' : ''}.`);
  if ((q = /^'([^']+)' cannot be used as a function/.exec(m))) return is(`${q[1]} ცვლადია და არა ფუნქცია.`, 'მის შემდეგ მრგვალი ფრჩხილი არ უნდა ეწეროს. თუ გამრავლება გინდოდათ, ნიშანი * ჩაწერეთ.', `${q[1]} is a variable, not a function.`, 'It should not be followed by parentheses. To multiply, write the * sign.');
  if ((q = /^invalid conversion from '([^']+)' to '([^']+)'/.exec(m) ?? /^cannot convert '([^']+)' to '([^']+)'/.exec(m) ?? /^conversion from '([^']+)' to '([^']+)'/.exec(m))) { const s = /String/.test(q[2]); return is(`${q[1]} ტიპის მნიშვნელობა ${q[2]} ტიპად ვერ გარდაიქმნება.`, s ? 'რიცხვიდან ტექსტის მისაღებად String(x) დაწერეთ.' : undefined, `A value of type ${q[1]} cannot be turned into ${q[2]}.`, s ? 'To get text from a number, write String(x).' : undefined); }
  if ((q = /^([\w./]+): No such file or directory/.exec(m))) { const name = q[1], list = lang === 'c' ? ['avr/io.h', 'util/delay.h', 'avr/interrupt.h', 'stdint.h', 'stdlib.h', 'string.h', 'math.h', 'stdio.h', 'avr/pgmspace.h', 'avr/sleep.h', 'avr/wdt.h'] : Object.keys(HEADERS), alt = list.find((h) => apart(h.toLowerCase(), name.toLowerCase()) < 3), all = Object.values(HEADERS).join(', '); return is(`${lang === 'c' ? 'ფაილი' : 'ბიბლიოთეკა'} ${name} ვერ მოიძებნა.`, maybe(alt)[0] ?? (lang === 'c' ? 'ფაილის სახელი შეამოწმეთ, მაგალითად avr/io.h ან util/delay.h.' : `აქ ჯერ მხოლოდ ეს ბიბლიოთეკებია: ${all}.`), `The ${lang === 'c' ? 'file' : 'library'} ${name} was not found.`, maybe(alt)[1] ?? (lang === 'c' ? 'Check the file name, for example avr/io.h or util/delay.h.' : `Only these libraries are available here so far: ${all}.`)); }
  if ((q = /^invalid preprocessing directive #(\w+)/.exec(m))) { const near = ['include', 'define', 'ifdef', 'ifndef', 'endif'].find((w) => apart(w, q![1]) < 3), alt = near && `#${near}`; return is(`ბრძანება #${q[1]} არ არსებობს.`, maybe(alt)[0], `There is no directive called #${q[1]}.`, maybe(alt)[1]); }
  if ((q = /undefined reference to [`']([^']+)'/.exec(m))) {
    if (q[1] === 'loop' || q[1] === 'setup') return lang === 'c' ? is('პროგრამას main ფუნქცია აკლია.', 'სუფთა C-ზე პროგრამა იქიდან იწყება: int main(void) { … }.', 'The program has no main function.', 'A plain C program starts there: int main(void) { … }.', {}) : is(`პროგრამას ${q[1]} ფუნქცია აკლია.`, `ის ცარიელიც შეიძლება იყოს: void ${q[1]}() { }.`, `The program has no ${q[1]} function.`, `It may be empty: void ${q[1]}() { }.`, {});
    if (/^_delay_/.test(q[1])) return is(`ფუნქცია ${q[1]} უცნობია.`, 'კოდის დასაწყისში ჩაწერეთ: #include <util/delay.h>.', `The function ${q[1]} is unknown.`, 'Write #include <util/delay.h> at the top of the code.');
    return is(`ფუნქცია ${q[1]} გამოიძახეთ, მაგრამ ის არსად წერია.`, maybe(guess(q[1], code))[0], `The function ${q[1]} is called but not written anywhere.`, maybe(guess(q[1], code))[1]);
  }
  if ((q = /^expected primary-expression before (?:'(.+?)'|(\w+))/.exec(m))) return is(`${q[1] ? `${q[1]} ნიშნის წინ` : 'აქ'} მნიშვნელობა აკლია.`, 'შეამოწმეთ, მოქმედების ნიშნის ან მძიმის შემდეგ რიცხვი ან ცვლადი ხომ არ გამოგრჩათ.', `A value is missing ${q[1] ? `before ${q[1]}` : 'here'}.`, 'Check that a number or a variable follows every operator and comma.');
  return is('კომპილატორმა ეს ადგილი ვერ გაიგო.', 'ზუსტი მიზეზი ინგლისურ ტექსტშია.', 'The compiler could not understand this part.', 'The exact reason is in the message above.');
}

/** კომპილატორის ჟურნალი → შეცდომების სია ხაზების რიგით. ერთი შეცდომის გამოძახილები აღარ მეორდება. */
export function explain(log: string, code: string, lang: Lang): Problem[] {
  const file = lang === 'c' ? 'main\\.c' : 'sketch\\.ino', out: Entry[] = [], all = log.split('\n');
  all.forEach((l, i) => {
    const own = new RegExp(`${file}:(\\d+):(\\d+): (?:fatal )?error: (.*)`).exec(l), core = !own && /^\/\S+:\d+:\d+: (?:fatal )?error: (.*)/.exec(l), link = !own && !core && /undefined reference to .*/.exec(l), next = all.slice(i + 1, i + 14), stop = next.findIndex((x) => / error: /.test(x)), notes = stop < 0 ? next : next.slice(0, stop);
    if (own) { const prev = notes.map((n) => /:(\d+):\d+: note: .*previous/.exec(n)?.[1]).find(Boolean); out.push({ line: +own[1], col: +own[2], msg: own[3], near: prev }); }
    // შეცდომა Arduino-ს ფაილში ჩანს, მაგრამ მიზეზი ის ადგილია, სადაც მოსწავლემ ეს სახელი გამოიყენა
    else if (core) { const spot = notes.map((n) => new RegExp(`${file}:(\\d+):(\\d+): note: in expansion`).exec(n)).find(Boolean); out.push({ ...(spot ? { line: +spot[1], col: +spot[2] } : {}), msg: core[1] }); }
    else if (link) { const line = new RegExp(`${file}:(\\d+)`).exec(l); out.push({ ...(line ? { line: +line[1] } : {}), msg: link[0] }); }
  });
  const kept: (Problem & { kind: string })[] = [];
  for (const e of out) {
    const kind = /^stray/.test(e.msg) ? 'stray' : e.msg, p = { ...say(e, code, lang), raw: `${e.line ? `${lang === 'c' ? 'main.c' : 'sketch.ino'}:${e.line}:${e.col ? `${e.col}:` : ''} ` : ''}${/^undefined/.test(e.msg) ? '' : 'error: '}${e.msg}`, kind };
    // ერთი და იმავე ხაზის მეორე შეცდომა თითქმის ყოველთვის პირველის გამოძახილია
    if (kept.some((q) => q.text === p.text && q.line === p.line || q.line !== undefined && q.line === p.line)) continue;
    if (/^expected primary-expression/.test(e.msg) && kept.length || /at end of input/.test(e.msg) && kept.some((q) => /function-definition/.test(q.kind)) || /undefined reference to `loop'/.test(e.msg) && lang === 'c' && kept.length) continue;
    kept.push(p);
  }
  return kept.length ? kept.slice(0, 6).map(({ kind: _, ...p }) => p) : [{ text: 'პროგრამა ვერ ითარგმნა.', en: { text: 'The program could not be compiled.' }, raw: log.trim().slice(0, 600) }];
}
