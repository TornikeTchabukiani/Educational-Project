import katex from 'katex';
export const F = ({ children, block }: { children: string; block?: boolean }) =>
  <span className={block ? 'formula' : ''} dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { displayMode: block, output: 'html' }) }} />;
