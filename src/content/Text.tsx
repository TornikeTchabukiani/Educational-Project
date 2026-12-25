import type { ReactNode } from 'react';

/** ბმული უკვე ახსნილ სტატიაზე. */
export const Ref = ({ id, children }: { id: string; children: ReactNode }) => <a href={`#reference/${id}`}>{children}</a>;
/** ცნება, რომელსაც მომავალში განვიხილავთ. ასეთი ბმულის გარეშე მას ჯერ ვერ გამოვიყენებთ (tests/terms.test.ts). */
export const Later = ({ id, children }: { id: string; children: ReactNode }) => <><a href={`#reference/${id}`}>{children}</a> (მოგვიანებით დეტალურად განვიხილავთ)</>;
/** გრძელი გამოყვანა ან კვანტური ახსნა: ძირითადი ტექსტი მის გარეშეც გასაგებია. */
export const Deep = ({ title, children }: { title: string; children: ReactNode }) => <details className="deep"><summary><b>სიღრმისეული განხილვა.</b> {title}</summary><div>{children}</div></details>;
/** რა რჩება განხილვის გარეთ და რატომ: მოსწავლემ უნდა იცოდეს, რომ ახსნა შეგნებულად არის გამარტივებული. */
export const Limit = ({ children }: { children: ReactNode }) => <p className="limit"><b>რა რჩება ამ განხილვის გარეთ?</b> {children}</p>;
/** ფაქტი ან კითხვა, რომელიც საკითხის გაგრძელების სურვილს აღძრავს. */
export const Wonder = ({ children }: { children: ReactNode }) => <p className="wonder"><b>საინტერესოა!</b> {children}</p>;
