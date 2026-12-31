import * as Blockly from 'blockly/core';
import { clashes, type Clash } from './clash';
import { prepare, theme, toolbox, variables } from './define';
import { arduino } from './generate';

/** კოდის ხაზები, რომლებიც მონიშნული ბლოკისგან დაიწერა. */
export type Lines = [from: number, to: number] | undefined;
export interface Hooks { /** first: ბლოკები ახლახან გაიხსნა და მოსწავლეს ჯერ არაფერი შეუცვლია. */ onChange(blocks: object, code: string, first: boolean): void; onPick(lines: Lines): void; onClash(list: Clash[]): void }
export interface Mounted { /** სხვა პროგრამის ჩატვირთვა ამავე სამუშაო არეში: „უკან“ წინას აბრუნებს. */ load(blocks: object): void; show(id: string): void; undo(redo: boolean): void; zoom(d: number): void; dispose(): void }

/** ბლოკების რედაქტორს host ელემენტში ხსნის. ყოველი ცვლილების შემდეგ კოდი თავიდან იწერება. */
export function mount(host: HTMLElement, blocks: object, { onChange, onPick, onClash }: Hooks): Mounted {
  prepare(); let over = false;
  const ws = Blockly.inject(host, { toolbox: toolbox as Blockly.utils.toolbox.ToolboxDefinition, theme, renderer: 'zelos', sounds: false, trashcan: false, zoom: { controls: false, wheel: true, pinch: true, startScale: 0.75, minScale: 0.4, maxScale: 1.6 }, move: { scrollbars: true, drag: true, wheel: true }, grid: { spacing: 24, length: 2, colour: '#d5deda', snap: false } });
  ws.registerToolboxCategoryCallback('GVARS', variables); ws.registerButtonCallback('NEW', () => Blockly.Variables.createVariableButtonHandler(ws));
  Blockly.serialization.workspaces.load(blocks, ws); ws.clearUndo();
  // ზედა ბლოკების გარეთ დარჩენილი ბლოკი პროგრამაში არ შედის და გაცრეცილი ჩანს
  ws.addChangeListener(Blockly.Events.disableOrphans);
  // პირველი ჯგუფის გაზრდისას მეორე ქვემოთ იწევს, ამიტომ ისინი ერთმანეთს არ ეფარება
  const apart = () => { const [a, b] = ['on_start', 'on_loop'].map((t) => ws.getBlocksByType(t, false)[0] as Blockly.BlockSvg | undefined); if (!a || !b) return; const p = a.getBoundingRectangle(), q = b.getBoundingRectangle(); if (q.left < p.right && q.right > p.left && q.top < p.bottom + 24 && q.top >= p.top) { Blockly.Events.setRecordUndo(false); b.moveBy(0, p.bottom + 28 - q.top); Blockly.Events.setRecordUndo(true); } };
  const pick = () => { const s = Blockly.common.getSelected(), b = s && ws.getBlockById(s.id); let q = b; while (q?.outputConnection) q = q.getParent() as Blockly.BlockSvg | null; onPick(q ? arduino.lines.get(q.id) : undefined); };
  let warned = new Set<string>();
  const warn = () => { const list = clashes(ws), now = new Set(list.map((c) => c.id)); for (const id of warned) if (!now.has(id)) ws.getBlockById(id)?.setWarningText(null); for (const c of list) ws.getBlockById(c.id)?.setWarningText(c.text.replace(/(.{24,40}) /g, '$1\n')); warned = now; onClash(list); };
  const tell = (first = false) => { if (over) return; apart(); onChange(Blockly.serialization.workspaces.save(ws), arduino.program(ws), first); warn(); pick(); };
  setTimeout(() => { if (!over) { apart(); ws.scroll(12, 12); } }, 60); tell(true);
  // ერთი მოქმედება რამდენიმე ცვლილებას იწვევს, კოდი კი მათ შემდეგ ერთხელ იწერება
  let due = false; const later = () => { if (due) return; due = true; queueMicrotask(() => { due = false; tell(); }); };
  ws.addChangeListener((e) => { if (over) return; if (e.type === Blockly.Events.SELECTED) pick(); else if (!e.isUiEvent && !ws.isDragging()) later(); });
  const size = new ResizeObserver(() => Blockly.svgResize(ws)); size.observe(host);
  return {
    load(b) { Blockly.Events.setGroup(true); try { ws.clear(); Blockly.serialization.workspaces.load(b, ws, { recordUndo: true }); } finally { Blockly.Events.setGroup(false); } setTimeout(() => { if (!over) { apart(); ws.scroll(12, 12); } }, 60); },
    show(id) { const b = ws.getBlockById(id); if (b) { ws.centerOnBlock(id); Blockly.common.setSelected(b); } },
    undo: (redo) => ws.undo(redo), zoom: (d) => ws.zoomCenter(d), dispose() { over = true; size.disconnect(); ws.dispose(); } };
}
