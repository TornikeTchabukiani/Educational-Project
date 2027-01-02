import { nanoPins, roleOf, silk } from '../model/mcu';
import { useState, type ReactNode } from 'react';
import { wireColors } from '../model/board';
import { defOf, eng, isSource, polesOf, trustLabel, visibleAt } from '../model/library';
import type { Jumper, Level, Params, Part, Reading } from '../model/types';
import type { Detail } from '../engine/simulation';
import { colorCode } from '../three/parts';
import { modelPins } from '../spice/netlist';
import { guides } from '../content/guides';
import { Learn } from './Learn';
import { pinText } from './Symbols';
import { ParamField } from './Num';

interface Props {
  part?: Part; jumper?: Jumper; reading?: Reading; detail?: Detail; charge?: number; /** ტოლერანსით შეცვლილი ნამდვილი პარამეტრები. */ actual?: Params; running: boolean; broken: boolean; level: Level; empty: boolean; /** პანელი აქტიურ სქემას ეხება და არა დაფას. */ sheet?: boolean; /** სქემის სადენის, მიწის, სახელის ან ხელსაწყოს პანელი. */ extra?: ReactNode;
  /** დაფაზე მდგომი კომპონენტის სქემასთან დაკავშირება. */ linker?: ReactNode; onCopy(): void; /** მიკროკონტროლერის გადატვირთვა. */ onReset?(): void; onMirror?(): void; onModel?(name: string): void;
  onParams(p: Params): void; onControl(v: number): void; onRotate(): void; onRemove(): void; onStraighten(): void; onColor(c: string): void;
}

/** საათები ადამიანისთვის გასაგებ ერთეულში. */
const lasts = (h: number) => (h > 24 * 365 ? 'წელზე მეტი' : h >= 48 ? `${Math.round(h / 24)} დღე` : h >= 1 ? `${h.toFixed(1)} სთ` : `${Math.max(1, Math.round(h * 60))} წთ`);

export function Control({ part, set, named }: { /** წრედში რამდენიმე ასეთი კომპონენტია, ამიტომ სახელიც უნდა ეწეროს. */ named?: boolean; part: Part; set: (v: number) => void }) {
  const c = defOf(part.def).control;
  if (!c) return null;
  const v = part.control ?? c.default;
  if (c.kind === 'slider') return <label className="field range"><span>{c.label} <b>{c.text(v)}</b></span><input type="range" min={c.min} max={c.max} step={(c.max - c.min) / 200} value={v} onChange={(e) => set(+e.target.value)} /></label>;
  if (c.kind === 'toggle') return <button className="wide" aria-pressed={!!v} onClick={() => set(v ? 0 : 1)}>{part.def === 'nano' ? `${named ? `${part.ref}, ` : ''}${c.label}` : part.ref}: {c.text(v)}</button>;
  return <button className="wide" aria-pressed={!!v} onPointerDown={() => set(1)} onPointerUp={() => set(0)} onPointerLeave={() => v && set(0)} onKeyDown={(e) => { if (e.code === 'Space' && !e.repeat) set(1); }} onKeyUp={() => set(0)}>{part.ref}: დააჭირეთ და გეჭიროთ</button>;
}

/** მწარმოებლის მოდელი SPICE-ის გამოთვლისთვის. */
function ModelField({ value, set }: { value: string; set(v: string): void }) {
  const [text, setText] = useState(value), ok = /^([A-Za-z][\w-]{0,40})?$/.test(text);
  return <label className="field"><span>SPICE-ის მოდელი</span><input value={text} placeholder="მაგ. BC547" aria-invalid={!ok} onChange={(e) => setText(e.target.value.trim())} onBlur={() => ok && text !== value && set(text)} onKeyDown={(e) => { if (e.key === 'Enter' && ok) set(text); }} /><small className="fine">მოდელი მხოლოდ SPICE-ის გამოთვლაში გამოიყენება. .model სტრიქონი დირექტივების ველში ჩასვით.</small></label>;
}

/** დაფის ფეხები ისე, როგორც დაფაზე დგას: USB ზემოთაა. */
function Pinout({ reading }: { reading?: Reading }) {
  // ჩართულ წრედში ფეხის შესაძლებლობების ნაცვლად მისი ძაბვა იწერება
  const level = (id: string) => (reading ? reading.v[id] - reading.v.GND : 0), tags = (id: string) => (reading ? <em className={level(id) > 0.6 * level('5V') && level('5V') > 1 ? 'high' : ''}>{level(id).toFixed(2)} V</em> : roleOf[id].map(([t, k]) => <i key={t} className={k}>{t}</i>)), kind = (id: string) => (/^GND/.test(id) ? 'gnd' : /^(5V|3V3|VIN)$/.test(id) ? 'pow' : '');
  return <div className="pinout"><h3>Nano-ს ფეხები</h3><div className="usb">USB</div>
    {nanoPins.slice(0, 15).map((_, k) => { const a = nanoPins[15 + k], b = nanoPins[14 - k]; return <div key={a}><span>{tags(a)}</span><b className={kind(a)}>{silk(a)}</b><b className={kind(b)}>{silk(b)}</b><span>{tags(b)}</span></div>; })}
    {reading ? <p className="fine">მწვანე ფონი ლოგიკურ ერთიანს აღნიშნავს.</p> : <p className="fine"><i className="pwm">PWM</i> სიკაშკაშისა და სიჩქარის სამართავად, <i className="adc">ADC</i> ძაბვის გასაზომად, <i className="uart">D0</i> <i className="uart">D1</i> კომპიუტერთან სასაუბროდ, <i className="i2c">SDA</i> და <i className="spi">SCK</i> მოდულების მისაერთებლად.</p>}</div>;
}
export function Inspector(p: Props) {
  if (p.jumper) return (
    <section className="panel"><h2>სადენი</h2><p>აკავშირებს ხვრელებს <b>{p.jumper.from}</b> და <b>{p.jumper.to}</b>. ბოლოები ცალ-ცალკე გადააქვთ. შუაში მოჰკიდეთ და გასწიეთ: სადენი იქ მოიღუნება. მოღუნვის წერტილს ორმაგი დაჭერა შლის.</p>
      <p><Learn id={guides.wire} /></p>
      {!p.running && <><div className="colors" role="group" aria-label="ფერი">{wireColors.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={p.jumper!.color === c} style={{ background: c }} onClick={() => p.onColor(c)} />)}</div><div className="row">{p.jumper.via?.length ? <button onClick={p.onStraighten}>გასწორება</button> : null}<button onClick={p.onRemove}>წაშლა</button></div></>}
    </section>
  );
  if (p.extra) return p.extra;
  if (!p.part) return p.sheet ? (
    <section className="panel"><h2>როგორ დავხატოთ</h2>
      <ol><li>კომპონენტი მარცხენა პანელში აირჩიეთ და შემდეგ სქემაზე დააჭირეთ.</li><li>სადენი ერთი ფეხიდან მეორემდე გასწიეთ ან ღილაკი „სადენი“ გამოიყენეთ.</li><li>ბოლოს ღილაკს „ჩართვა“ დააჭირეთ.</li></ol>
      <p>წითელი კვადრატი მიუერთებელ ფეხს აღნიშნავს. R კომპონენტს აბრუნებს, M სარკისებურად აბრუნებს, Delete კი შლის. ცარიელი ადგილის გაწევით ფურცელი გადაადგილდება, მაუსის ბორბლით კი მასშტაბი იცვლება. Shift-ით გაწევისას რამდენიმე ელემენტი ერთდროულად მოინიშნება.</p>
      <p><Learn id={guides.workshop} text="სახელმძღვანელო" /></p>
    </section>
  ) : (
    <section className="panel"><h2>როგორ ავაწყოთ</h2>
      <ol><li>მარცხენა პანელში ჯგუფი გახსენით და კომპონენტი დაფაზე გადმოიტანეთ.</li><li>ღილაკს „სადენი“ დააჭირეთ და ორი ხვრელი ერთმანეთთან შეაერთეთ.</li><li>ბოლოს ღილაკს „ჩართვა“ დააჭირეთ.</li></ol>
      <p>ხვრელს კურსორი მიუახლოვეთ. მწვანედ ის ხვრელები მოინიშნება, რომლებიც დაფის შიგნით ერთმანეთთან არის შეერთებული.</p>
      <p className="row"><Learn id={guides.workshop} text="სახელოსნოს სახელმძღვანელო" /><Learn id={guides.board} text="როგორ მუშაობს დაფა" /></p>
    </section>
  );
  const { part, level } = p, reading = p.detail?.reading ?? p.reading, D = p.detail, /* გამოთვლის ცდომილება ნანოვოლტზე ნაკლებია და ნულად იწერება */ volts = (v: number) => eng(Math.abs(v) < 1e-9 ? 0 : v, 'V'), ac = (x?: number, dc = 0) => x !== undefined && x > 1e-6 && x > Math.abs(dc) * (p.part!.def === 'microphone' ? 0 : 0.02), d = defOf(part.def), pins = d.pins;
  const params = d.params.filter((q) => visibleAt(q.level, level));
  return (
    <section className="panel">
      <h2>{d.name} <small>{part.ref}</small></h2>
      {p.broken && <p className="warn">კომპონენტი დაზიანებულია. სიმულაციის გაჩერების შემდეგ ის ახლით შეიცვლება.</p>}
      <p>{d.description[level]}</p>
      <p><Learn id={d.article} /></p>
      {!p.running && p.linker}
      {part.def === 'nano' && <p>Nano-ში ქარხნული პროგრამა წერია, რომელიც L შუქდიოდსა და D13 ფეხს ერთი წამით რთავს, შემდეგ კი ერთი წამით თიშავს.</p>}
      <Control part={part} set={p.onControl} />
      {part.def === 'nano' && p.running && !p.broken && <button className="wide" onClick={p.onReset}>პროგრამის თავიდან დაწყება (RST)</button>}
      {p.running && reading && <dl>
        {pins.length === 2 && <div><dt>ძაბვა</dt><dd>{volts(reading.v[pins[0].id] - reading.v[pins[1].id])}</dd></div>}
        {pins.length === 2 && ac(D?.uac, reading.v[pins[0].id] - reading.v[pins[1].id]) && <div><dt>ცვლადი ძაბვა (RMS)</dt><dd>{eng(D!.uac, 'V')}</dd></div>}
        {pins.length === 2 ? <div><dt>დენი</dt><dd>{eng(Math.abs(reading.i[pins[0].id]), 'A')}</dd></div> : part.def === 'nano' ? null : d.box ? <div className="pintable">{pins.map((q) => <span key={q.id} className={reading.v[q.id] - reading.v.GND > (reading.v.VCC - reading.v.GND) / 2 && reading.v.VCC - reading.v.GND > 1 ? 'high' : ''}><i>{q.number}</i><b>{pinText(q.id).t}{pinText(q.id).bar && '̅'}</b>{volts(reading.v[q.id])}{Math.abs(reading.i[q.id]) > 1e-6 && ` · ${eng(reading.i[q.id], 'A')}`}</span>)}</div> : pins.map((q) => <div key={q.id}><dt>{q.label}{pins.some((o) => o !== q && o.label === q.label) && ` ${q.id}`}</dt><dd>{volts(reading.v[q.id])} · {eng(reading.i[q.id], 'A')}</dd></div>)}
        {pins.length === 2 && ac(D?.iac, reading.i[pins[0].id]) && <div><dt>ცვლადი დენი (RMS)</dt><dd>{eng(D!.iac, 'A')}</dd></div>}
        {p.charge !== undefined && <div><dt>დარჩენილი მუხტი</dt><dd>{p.charge.toFixed(1)}%</dd></div>}
        {part.params.capacity !== undefined && -reading.i['+'] > 1e-6 && <div><dt>მუშაობის დრო დაახლოებით</dt><dd>{lasts((part.params.capacity * (p.charge ?? part.params.soc ?? 100)) / 100 / -reading.i['+'])}</dd></div>}
        {part.def !== 'nano' && <div><dt>{polesOf(part) && reading.power < 0 ? 'გასცემს' : 'მოიხმარს'}</dt><dd>{eng(Math.abs(reading.power), 'W')}</dd></div>}
        {level !== 'child' && d.limits.map((l) => { const v = l.value(reading, part.params), m = l.max(part.params); return v < m * 0.005 || (part.def === 'nano' && l.unit === 'V' && v < m) ? null : <div key={l.label} className={v > m * 1.02 ? 'over' : ''}><dt>დატვირთვა ({/[A-Z]/.test(l.label) ? l.label : l.label.toLowerCase()})</dt><dd>{Math.round((v / m) * 100)}%</dd></div>; })}
      </dl>}
      {params.map((q) => <ParamField key={part.uuid + q.key} def={q} value={part.params[q.key]} presets={q.level === 'child'} slider={part.def === 'supply' || part.def === 'generator'} set={(v) => p.onParams({ ...part.params, [q.key]: v })} />)}
      {level === 'pro' && p.actual && d.params.filter((q) => q.spread !== undefined).map((q) => <p key={q.key} className="fine">ნამდვილი მნიშვნელობა ({q.label}): {eng(p.actual![q.key], q.unit)}</p>)}
      {part.def === 'resistor' && <p className="bands" aria-hidden="true">{colorCode(part.params.resistance, part.params.tol).map((c, i) => <i key={i} style={{ background: c }} />)}</p>}
      {part.def === 'nano' && <Pinout reading={p.running ? reading : undefined} />}
      {level !== 'child' && part.def !== 'nano' && <p className="fine">{d.box ? <>ფეხები: {pins.map((q) => `${q.number} ${pinText(q.id).t}${pinText(q.id).bar ? '̅' : ''}${q.label ? ` – ${q.label}` : ''}${part.board[q.id] && !p.sheet ? ` (${part.board[q.id][0]})` : ''}`).join(', ')}.</> : pins.some((q) => q.label) && <>ფეხები: {pins.map((q) => `${q.id} – ${q.label ?? q.id}${part.board[q.id] && !p.sheet ? ` (${part.board[q.id][0]})` : ''}`).join(', ')}.</>}{level === 'pro' && <><br />მოდელი: {trustLabel[d.trust]}. {d.source}.</>}</p>}
      {p.onModel && modelPins[part.def] && <ModelField key={part.uuid} value={part.model ?? ''} set={p.onModel} />}
      {!p.running && !p.sheet && isSource(part.def) && <p className="fine">მოწყობილობა მაუსით გადაადგილდება. სადენის მოსაღუნად მას შუაში მოჰკიდეთ და გასწიეთ.</p>}
      {!p.running && !p.sheet && d.remote && <p className="fine">{part.def === 'soil' ? 'ქოთანი' : part.def === 'sonar' ? 'სენსორი სახაზავთან ერთად' : part.def === 'servo' ? 'სერვოძრავის სადგამი' : 'წყლიანი ჭიქა'} მაუსით გადაადგილდება, სადენების ბუდე კი დაფაზე ცალკე გადაიტანება.</p>}
      {!p.running && <div className="row">{part.via && !p.sheet && <button onClick={p.onStraighten}>სადენების გასწორება</button>}{(p.sheet || d.place.kind !== 'leads') && <button onClick={p.onRotate} title="R">შემობრუნება</button>}{p.sheet && <button onClick={p.onMirror} title="M">სარკე</button>}<button onClick={p.onCopy} title="Ctrl+C, Ctrl+V">ასლი</button><button onClick={p.onRemove} title="Delete">წაშლა</button></div>}
    </section>
  );
}
