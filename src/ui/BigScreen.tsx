/** ტელეფონზე სახელოსნოსა და ლაბორატორიის ნაცვლად ეს შეტყობინება იხსნება. */
export function BigScreen({ lab }: { lab: boolean }) {
  return (
    <div className="bigscreen">
      <svg viewBox="0 0 220 120" aria-hidden="true"><g fill="#fff" stroke="#17231f" strokeWidth="4" strokeLinejoin="round"><rect x="14" y="16" width="112" height="74" rx="6" /><path d="M2 100h136l-8 12H10z" /><rect x="156" y="26" width="56" height="86" rx="7" /></g><path d="M52 54l13 13 26-28M172 70l9 9 17-19" fill="none" stroke="#0b6b4f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h1>{lab ? 'ფიზიკის ლაბორატორია' : 'ელექტრული წრედების სახელოსნო'} დიდ ეკრანს საჭიროებს</h1>
      <p className="lead">ტელეფონის ეკრანი ამისთვის პატარაა, ამიტომ ეს გვერდი ლეპტოპში ან ტაბლეტში გახსენით.</p>
      <p>{lab ? 'სტატიების წაკითხვა ტელეფონზეც შეგიძლიათ. ბევრ მათგანში პატარა ცდაა ჩასმული, რომელსაც იქვე ჩაატარებთ.' : 'სტატიების წაკითხვა ტელეფონზეც შეგიძლიათ. ბევრ მათგანში მზა წრედია ჩასმული, რომელსაც იქვე ჩართავთ.'}</p>
      <p><a className="button primary" href="#reference">ცნობარის გახსნა</a></p>
    </div>
  );
}
