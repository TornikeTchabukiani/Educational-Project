import type { Connections } from '../model/connect';
import type { Project } from '../model/types';
import { nodeName, wiring } from './build';
import { Engine, type Frame, type Order, type Strip } from './host';
import { MEMORY, type Trace } from './simulation';
import SimWorker from './worker?worker&inline';

/** დაფების EEPROM მეხსიერება: წრედის გაჩერების და ახალი პროგრამის ჩაწერის შემდეგაც რჩება, სანამ გვერდი ღიაა. */
const roms = new Map<string, Uint8Array>();
/** გაშვებული სიმულაცია გვერდის მხრიდან. თავად გამოთვლა ცალკე ნაკადშია, აქ კი მისი ბოლო შედეგია. */
export class Runner {
  readonly trace: { now: Trace } = { now: { t: [], y: new Map() } };
  private worker?: Worker; private local?: Engine; private busy = false; private over = false;
  private con?: Connections; private volts = new Map<string, number>(); private relays = new Map<string, number>();

  constructor(private project: Project, private show: (f: Frame) => void) {
    try {
      this.worker = new SimWorker(); this.worker.onmessage = (e: MessageEvent<Frame>) => { this.busy = false; this.take(e.data); };
      // ნაკადი ვერ ჩაიტვირთა: გამოთვლა გვერდზე გრძელდება
      this.worker.onerror = (e) => { if (this.over) return; console.error(e.message); this.worker?.terminate(); this.worker = undefined; this.busy = false; this.local = new Engine(); this.local.take({ k: 'start', project: this.project, rom: roms }); };
    } catch { this.local = new Engine(); }
    this.post({ k: 'start', project, rom: roms });
  }
  private post(o: Order) { if (this.worker) this.worker.postMessage(o); else { const f = this.local?.take(o); if (f) this.take(f); } }
  update(project: Project) { this.project = project; this.con = undefined; this.post({ k: 'project', project }); }
  send(uuid: string, text: string) { this.post({ k: 'send', uuid, bytes: new TextEncoder().encode(text) }); }
  reset(uuid: string) { this.post({ k: 'reset', uuid }); }
  /** შემდეგ კადრს ითხოვს. თუ წინა ჯერ არ დასრულებულა, მოთხოვნები რიგში არ გროვდება. */
  tick(speed: number, focus?: string) { if (this.busy || this.over) return; this.busy = !!this.worker; this.post({ k: 'tick', speed, focus }); }
  stop() { this.over = true; this.worker?.terminate(); }

  private take(f: Frame) {
    if (this.over) return;
    this.relays = new Map(f.relays); if (f.report) { for (const [id, b] of f.report.rom) roms.set(id, b); this.volts = f.report.volts; this.glue(f.report.strip); }
    this.show(f);
  }
  private glue(s: Strip) {
    if (s.fresh) this.trace.now = { t: [], y: new Map(s.y.map(([id]) => [id, []])) };
    const { t, y } = this.trace.now; for (const x of s.t) t.push(x); for (const [id, v] of s.y) { const a = y.get(id); if (a) for (const x of v) a.push(x); }
    if (t.length > MEMORY * 1.2) { t.splice(0, t.length - MEMORY); for (const a of y.values()) a.splice(0, a.length - MEMORY); }
  }
  holeVoltage(hole: string): number { this.con ??= wiring(this.project); return this.volts.get(nodeName(this.con.netOfHole(hole))) ?? 0; }
  relay(uuid: string) { return this.relays.get(uuid) ?? 0; }
}
