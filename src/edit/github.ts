import { apply, type Edit } from './units';

/** ცვლილების გამოქვეყნება: ყველა ფაილი ერთ commit-ად იწერება და საიტს GitHub-ის workflow თავად აახლებს. */
export const REPO = 'TornikeTchabukiani/Educational-Project', BRANCH = 'main';
const API = `https://api.github.com/repos/${REPO}`;
export class Trouble extends Error { lost: Edit[]; constructor(m: string, lost: Edit[] = []) { super(m); this.lost = lost; } }

async function call(key: string, path: string, body?: unknown, method = body ? 'POST' : 'GET', raw = false): Promise<Response> {
  let r: Response;
  try { r = await fetch(API + path, { method, cache: 'no-store', headers: { Authorization: `Bearer ${key}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); }
  catch { throw new Trouble('GitHub-თან დაკავშირება ვერ მოხერხდა. შეამოწმეთ ინტერნეტი და თავიდან სცადეთ.'); }
  if (r.status === 401) throw new Trouble('GitHub ამ გასაღებს არ იღებს. შესაძლოა მას ვადა გაუვიდა ან არასრულად ჩაიწერა.');
  if (r.status === 403 || r.status === 404) throw new Trouble('გასაღებს ამ რეპოზიტორიაში ჩაწერის უფლება არ აქვს. GitHub-ზე შეამოწმეთ, რომ არჩეულია Educational-Project და Contents: Read and write.');
  return r;
}
const ok = async (r: Response) => { if (!r.ok) throw new Trouble(`GitHub-მა შეცდომა დააბრუნა (${r.status}). ცოტა ხანში თავიდან სცადეთ.`); return r; };
/** ჩაწერის უფლებას მხოლოდ ჩაწერის ცდა ადასტურებს: ეს ფაილი არცერთ commit-ში არ შედის. */
export const checkKey = async (key: string) => { await ok(await call(key, '/git/blobs', { content: 'gonieri', encoding: 'utf-8' })); };

export async function publish(key: string, edits: Edit[], past: Edit[]): Promise<string> {
  const names = [...new Set(edits.map((e) => e.f))];
  for (let n = 0; n < 3; n++) {
    const head = (await (await ok(await call(key, `/git/ref/heads/${BRANCH}`))).json() as { object: { sha: string } }).object.sha;
    const base = (await (await ok(await call(key, `/git/commits/${head}`))).json() as { tree: { sha: string } }).tree.sha;
    const lost: Edit[] = [], tree = await Promise.all(names.map(async (f) => {
      const text = await (await ok(await call(key, `/contents/${f}?ref=${head}`, undefined, 'GET', true))).text(), r = apply(text, edits.filter((e) => e.f === f), past);
      lost.push(...r.lost); return { path: f, mode: '100644', type: 'blob', content: r.text };
    }));
    if (lost.length) throw new Trouble('ზოგი ტექსტი რეპოზიტორიაში უკვე სხვანაირად წერია, ამიტომ არაფერი გამოქვეყნდა. გვერდი განაახლეთ და ეს ტექსტი თავიდან ჩაასწორეთ.', lost);
    const t = await (await ok(await call(key, '/git/trees', { base_tree: base, tree }))).json() as { sha: string };
    const c = await (await ok(await call(key, '/git/commits', { message: 'Edit site texts', tree: t.sha, parents: [head] }))).json() as { sha: string };
    const r = await call(key, `/git/refs/heads/${BRANCH}`, { sha: c.sha, force: false }, 'PATCH');
    if (r.ok) return c.sha;
    if (r.status !== 422 && r.status !== 409) await ok(r); // 422: ამასობაში სხვა commit გაჩნდა, ამიტომ თავიდან ვიწყებთ
  }
  throw new Trouble('რეპოზიტორია ამ დროს სხვაგანაც იცვლება. ცოტა ხანში თავიდან სცადეთ.');
}
export type Progress = { state: 'wait' | 'done' | 'failed'; url: string };
export async function progress(key: string, sha: string): Promise<Progress> {
  const r = await (await ok(await call(key, `/actions/runs?head_sha=${sha}`))).json() as { workflow_runs: { status: string; conclusion: string | null; html_url: string }[] }, w = r.workflow_runs[0], url = w?.html_url ?? `https://github.com/${REPO}/actions`;
  return { state: !w || w.status !== 'completed' ? 'wait' : w.conclusion === 'success' ? 'done' : 'failed', url };
}
