import katex from 'katex';
export const F = ({ children, block }: { children: string; block?: boolean }) =>
  <span className={block ? 'formula' : ''} dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { displayMode: block, output: 'html' }) }} />;
export const Book = ({ pages }: { pages: string }) => <>ჭაბუკიანი თ., ტატიშვილი ს., ფერაძე დ., ჩაგანავა გ., აფრიდონიძე გ. „ანალოგური და ციფრული ელექტრონიკის საფუძვლები“, გვ. {pages}.</>;
