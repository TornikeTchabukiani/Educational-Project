import type { ReactNode } from 'react';

/** ბმული უკვე ახსნილ სტატიაზე. */
export const Ref = ({ id, children }: { id: string; children: ReactNode }) => <a href={`#reference/${id}`}>{children}</a>;
/** ცნება, რომელსაც მომავალში განვიხილავთ. ასეთი ბმულის გარეშე მას ჯერ ვერ გამოვიყენებთ (tests/terms.test.ts). */
export const Later = ({ id, children }: { id: string; children: ReactNode }) => <><a href={`#reference/${id}`}>{children}</a> (მოგვიანებით დეტალურად განვიხილავთ)</>;
/** გრძელი გამოყვანა ან კვანტური ახსნა: ძირითადი ტექსტი მის გარეშეც გასაგებია. */
export const Deep = ({ title, children }: { title: string; children: ReactNode }) => <details className="deep"><summary><b>უფრო ღრმად.</b> {title}</summary><div>{children}</div></details>;
