import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, type CompletionContext } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, type DecorationSet } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import type { Problem } from '../code/explain';
import { commands } from '../code/words';
import type { Lang } from '../model/types';
import type { Lines } from '../blocks/mount';

const colors = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.modifier, t.definitionKeyword], color: '#7a1f7e', fontWeight: '600' }, { tag: [t.typeName, t.standard(t.typeName)], color: '#0b5c8a' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#0b6b4f', fontWeight: '600' }, { tag: [t.number, t.bool], color: '#a34400' }, { tag: [t.string, t.character], color: '#a3231f' },
  { tag: [t.lineComment, t.blockComment], color: '#5c6b65' }, { tag: [t.processingInstruction, t.meta], color: '#6b4d00' },
]);
/** რედაქტორის მდგომარეობა პანელის ფანჯარაში გატანისას: „უკან“ ისტორია და კურსორი არ იკარგება. */
const kept = new Map<string, EditorState>();
const setBad = StateEffect.define<Problem[]>();
/** შეცდომიანი ხაზი და ადგილი; კოდის შეცვლისას ნიშანი თავის ხაზს მიჰყვება. */
const bad = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    d = d.map(tr.changes);
    for (const e of tr.effects) if (e.is(setBad)) d = Decoration.set(e.value.flatMap((p) => {
      if (!p.line || p.line > tr.state.doc.lines) return []; const l = tr.state.doc.line(p.line), a = Math.min(l.to, l.from + Math.max(0, (p.col ?? 1) - 1)), word = /^\w+|^./.exec(l.text.slice(a - l.from))?.[0].length ?? 0, from = word ? a : Math.max(l.from, a - 1), to = word ? a + word : a;
      return [Decoration.line({ class: 'cm-badline' }).range(l.from), ...(to > from ? [Decoration.mark({ class: 'cm-badspot' }).range(from, to)] : [])];
    }), true);
    return d;
  },
  provide: (f) => EditorView.decorations.from(f),
});
const setLit = StateEffect.define<Lines>();
/** მონიშნული ბლოკის შესაბამისი ხაზები. */
const lit = StateField.define<DecorationSet>({ create: () => Decoration.none, update(d, tr) { d = d.map(tr.changes); for (const e of tr.effects) if (e.is(setLit)) { const v = e.value; d = !v || v[0] > tr.state.doc.lines ? Decoration.none : Decoration.set(Array.from({ length: Math.min(v[1], tr.state.doc.lines) - v[0] + 1 }, (_, i) => Decoration.line({ class: 'cm-lit' }).range(tr.state.doc.line(v[0] + i).from))); } return d; }, provide: (f) => EditorView.decorations.from(f) });
const offer = (c: CompletionContext) => { const w = c.matchBefore(/[A-Za-z_][\w.]*/); if (!w || (w.from === w.to && !c.explicit)) return null; return { from: w.from, options: commands.map(([label, form, about]) => ({ label, detail: form === label ? '' : form.slice(label.length), info: about, type: /^[A-Z_]+$/.test(label) ? 'constant' : 'function' })), validFor: /^[\w.]*$/ }; };

/** მდგომარეობასთან ერთად მისი მსმენელებიც გადადის, ამიტომ ისინი ყოველთვის ბოლო რედაქტორს მიმართავენ. */
const feeds = new Map<string, (code: string) => void>(), uploads = new Map<string, () => void>();
/** კოდის რედაქტორი. go ცვლის ადგილს, სადაც კურსორი უნდა დადგეს. */
export function CodeEditor({ id, lang, code, problems, onChange, onUpload, go, fixed, lines }: { id: string; lang: Lang; code: string; problems: Problem[]; onChange(code: string): void; onUpload(): void; go?: { line: number; col: number }; /** კოდი მხოლოდ იკითხება: მას ბლოკები წერს. */ fixed?: boolean; lines?: Lines }) {
  const host = useRef<HTMLDivElement>(null), view = useRef<EditorView>(undefined), live = useRef({ onChange, onUpload }); live.current = { onChange, onUpload };
  useEffect(() => {
    const key = `${id}${lang}${fixed ? 'x' : ''}`, was = kept.get(key), state = was && was.doc.toString() === code ? was : undefined;
    const v = new EditorView({ parent: host.current!, root: host.current!.ownerDocument, state: state ?? EditorState.create({ doc: code, extensions: [
      ...(fixed ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : []), lineNumbers(), ...(fixed ? [] : [highlightActiveLineGutter(), highlightActiveLine()]), history(), drawSelection(), indentUnit.of('  '), indentOnInput(), bracketMatching(), closeBrackets(), cpp(), syntaxHighlighting(colors), bad, lit,
      (lang === 'ino' ? autocompletion({ override: [offer], icons: false }) : []),
      keymap.of([{ key: 'Ctrl-Enter', mac: 'Cmd-Enter', run: () => { uploads.get(key)?.(); return true; } }, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
      EditorView.contentAttributes.of({ 'aria-label': 'პროგრამის კოდი', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
      EditorView.updateListener.of((u) => { if (u.docChanged) feeds.get(key)?.(u.state.doc.toString()); }),
    ] }) });
    feeds.set(key, (x) => { if (!fixed) live.current.onChange(x); }); uploads.set(key, () => live.current.onUpload());
    view.current = v; return () => { kept.set(key, v.state); v.destroy(); view.current = undefined; };
    // სხვა დაფაზე ან ენაზე გადასვლისას რედაქტორი თავიდან იქმნება
  }, [id, lang, fixed]);
  useEffect(() => { const v = view.current; if (v && v.state.doc.toString() !== code) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: code } }); }, [code]);
  useEffect(() => { const v = view.current; if (!v || !fixed) return; const at = lines && lines[0] <= v.state.doc.lines ? v.state.doc.line(lines[0]).from : undefined; v.dispatch({ effects: [setLit.of(lines), ...(at === undefined ? [] : [EditorView.scrollIntoView(at, { y: 'center' })])] }); }, [lines, code, fixed]);
  useEffect(() => { view.current?.dispatch({ effects: setBad.of(problems) }); }, [problems, id, lang]);
  useEffect(() => { const v = view.current; if (!v || !go || go.line > v.state.doc.lines) return; const l = v.state.doc.line(go.line), at = Math.min(l.to, l.from + go.col - 1); v.dispatch({ selection: { anchor: at }, effects: EditorView.scrollIntoView(at, { y: 'center' }) }); v.focus(); }, [go]);
  return <div className="codebox" ref={host} />;
}
