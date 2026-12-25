/** ngspice ცალკე ფაილია (ngspice.js) და მხოლოდ პირველი გამოთვლისას იტვირთება. */
interface Cell { name: string; values: (number | { real: number; img: number })[] }
export interface RawResult { header: string; dataType: 'real' | 'complex'; data: Cell[] }
export interface Reply { result: RawResult; info: string; errors: string[] }
export interface NgSimulation { start(): Promise<void>; setNetList(s: string): void; runSim(): Promise<unknown>; getInfo(): string; getError(): string[] }

export interface Run {
  /** დრო, სიხშირე ან ცვლადი წყაროს ძაბვა; მუდმივ რეჟიმში ცარიელია. */
  x?: number[]; xKind: 'time' | 'frequency' | 'sweep' | 'none';
  re: Map<string, number[]>; im?: Map<string, number[]>; log: string;
  /** გამოთვლა შუა გზაზე შეწყდა; მიზეზი. */
  cut?: string;
}
export class SpiceError extends Error { constructor(message: string, readonly log: string) { super(message); } }

/** ყველაზე ხშირი შეცდომები გასაგებ ენაზე. */
function explain(errors: string[], info: string): string {
  const all = `${errors.join('\n')}\n${info}`;
  if (/singular matrix/i.test(all)) return 'წრედს ცალსახა ამონახსნი არ აქვს (singular matrix). შეამოწმეთ, წყაროები ერთმანეთს ხომ არ ეწინააღმდეგება და ყველა ნაწილი მიწასთან არის თუ არა დაკავშირებული. თუ გამოთვლა დაუმუხტავი კონდენსატორებით იწყება, ეს პარამეტრიც გამორთეთ.';
  if (/timestep too small/i.test(all)) return 'დროის ბიჯი ძალიან შემცირდა (timestep too small). მაქსიმალური ბიჯი შეამცირეთ ან წრედის იმ ნაწილებს, სადაც ძაბვა მკვეთრად იცვლება, მცირე ტევადობა დაუმატეთ.';
  const line = errors.find((l) => /unknown|error|can't|undefined|not found/i.test(l) && l.trim())?.trim();
  return line ? `ngspice: ${line}` : 'ngspice-მა წრედი ვერ გამოთვალა. დეტალები ჟურნალშია.';
}
export function digest({ result, info, errors }: Reply): Run {
  // ჩავარდნისას ngspice ახალ შედეგს არ წერს და წინა გამოთვლის ფაილი რჩება
  if (!result?.data?.length || /Plotname:\s*constants/i.test(result.header) || /no writable vector|circuit not parsed/i.test(`${errors.join('\n')}${info}`)) throw new SpiceError(explain(errors, info), [...errors, info].join('\n'));
  const re = new Map<string, number[]>(), im = new Map<string, number[]>(), first = result.data[0], cx = result.dataType === 'complex';
  for (const c of result.data) { const n = c.name.toLowerCase(); re.set(n, c.values.map((v) => (typeof v === 'number' ? v : v.real))); if (cx) im.set(n, c.values.map((v) => (typeof v === 'number' ? 0 : v.img))); }
  const name = first.name.toLowerCase(), xKind = name === 'time' ? 'time' : name === 'frequency' ? 'frequency' : /sweep/.test(name) ? 'sweep' : 'none';
  return { xKind, ...(xKind === 'none' ? {} : { x: re.get(name) }), re, ...(cx ? { im } : {}), log: [...errors, info].join('\n').trim(), ...(/run simulation\(s\) aborted|timestep too small/i.test(`${errors.join('\n')}${info}`) ? { cut: explain(errors, info) } : {}) };
}

const FILE = 'ngspice.js', KEY = 'EEcircuit-engine';
type Runner = { run(text: string): Promise<Reply>; stop?(): void };
let ready: Promise<Runner> | undefined;

/** საიტზე გამოთვლა ცალკე ნაკადში მიდის და შეწყვეტა შეიძლება. დისკიდან გახსნილ ფაილს ბრაუზერი ამის უფლებას არ აძლევს. */
function worker(url: string): Promise<Runner> {
  const code = `importScripts(${JSON.stringify(url)});const s=new self[${JSON.stringify(KEY)}].Simulation();const up=s.start();up.then(()=>postMessage('ready'));onmessage=async(e)=>{await up;s.setNetList(e.data);const result=await s.runSim();postMessage({result,info:s.getInfo(),errors:s.getError()})};`;
  const w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  return new Promise((done, fail) => {
    w.onerror = () => { ready = undefined; fail(new Error(`ფაილი ${FILE} ვერ ჩაიტვირთა. ინტერნეტთან კავშირი შეამოწმეთ და თავიდან სცადეთ.`)); };
    w.onmessage = () => done({
      run: (text) => new Promise((ok, no) => { w.onmessage = (e) => ok(e.data as Reply); w.onerror = () => { ready = undefined; no(new Error('ngspice მოულოდნელად გაჩერდა. თავიდან სცადეთ.')); }; abort = () => { w.terminate(); ready = undefined; no(new Error('გამოთვლა შეწყდა.')); }; w.postMessage(text); }),
      stop: () => abort?.(),
    });
    let abort: (() => void) | undefined;
  });
}
function script(url: string): Promise<Runner> {
  return new Promise((done, fail) => {
    const s = document.createElement('script'); s.src = url;
    s.onerror = () => { ready = undefined; s.remove(); fail(new Error(`ფაილი ${FILE} ვერ მოიძებნა. ის simulator.html-ის გვერდით, იმავე საქაღალდეში უნდა იყოს მოთავსებული.`)); };
    s.onload = async () => { const sim = new (window as unknown as Record<string, { Simulation: new () => NgSimulation }>)[KEY].Simulation(); await sim.start(); done({ run: (text) => runOn(sim, text) }); };
    document.head.append(s);
  });
}
export async function runOn(sim: NgSimulation, text: string): Promise<Reply> { sim.setNetList(text); const result = (await sim.runSim()) as RawResult; return { result, info: sim.getInfo(), errors: sim.getError() }; }

let current: Runner | undefined;
export async function simulate(text: string): Promise<Run> {
  const url = new URL(FILE, document.baseURI).href;
  ready ??= location.protocol.startsWith('http') ? worker(url) : script(url);
  current = await ready; return digest(await current.run(text));
}
export const canStop = () => !!current?.stop;
export const stop = () => current?.stop?.();
