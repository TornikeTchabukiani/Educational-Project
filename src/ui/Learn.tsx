/** სტატიაში გადასვლისას ვიმახსოვრებთ, რა იყო სახელოსნოში გახსნილი, რომ დაბრუნებისას იგივე დაგვხვდეს. */
export interface Visit { chosen: string[]; spice: boolean; checking: boolean }
export const visit: { now: Visit; back?: Visit } = { now: { chosen: [], spice: false, checking: false } };

/** ღილაკი, რომელიც კომპონენტის ან ხელსაწყოს სტატიას ხსნის. ხელსაწყო ცალკე ფანჯარაშიც შეიძლება იყოს, ამიტომ მისამართი მთავარ ფანჯარაში იცვლება. */
export function Learn({ id, text = 'მუშაობის პრინციპი' }: { id: string; text?: string }) {
  return <a className="button learn" href={`#reference/${id}`} onClick={(e) => { e.preventDefault(); visit.back = visit.now; location.hash = `reference/${id}`; }}>{text}</a>;
}
