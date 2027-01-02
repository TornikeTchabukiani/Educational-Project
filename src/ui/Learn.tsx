/** სტატიაში გადასვლისას ვიმახსოვრებთ, რა იყო სახელოსნოში გახსნილი, რომ დაბრუნებისას იგივე დაგვხვდეს. */
export interface Visit { chosen: string[]; spice: boolean; checking: boolean }
export const visit: { now: Visit; back?: Visit; /** რომელი გვერდიდან გაიხსნა სტატია. */ from?: 'workshop' | 'lab' | 'projects' | 'robotics'; /** სექცია, რომელიც სტატიის გახსნისას ეკრანზე უნდა გამოჩნდეს. */ head?: string; /** ძებნიდან არჩეული კომპონენტი ან ხელსაწყო, რომელიც მარცხენა პანელმა უნდა იპოვოს. */ seek?: string } = { now: { chosen: [], spice: false, checking: false } };

/** ძებნიდან მოსული სახელი მხოლოდ ერთხელ გამოიყენება. */
export const forget = () => { visit.seek = undefined; };

/** ღილაკი, რომელიც კომპონენტის ან ხელსაწყოს სტატიას ხსნის. ხელსაწყო ცალკე ფანჯარაშიც შეიძლება იყოს, ამიტომ მისამართი მთავარ ფანჯარაში იცვლება. */
export function Learn({ id, text = 'მუშაობის პრინციპი' }: { id: string; text?: string }) {
  return <a className="button learn" href={`#reference/${id}`} onClick={(e) => { e.preventDefault(); visit.from = location.hash === '#lab' ? 'lab' : location.hash.startsWith('#projects') ? 'projects' : location.hash.startsWith('#robotics') ? 'robotics' : 'workshop'; visit.back = visit.from === 'workshop' ? visit.now : undefined; location.hash = `reference/${id}`; }}>{text}</a>;
}
