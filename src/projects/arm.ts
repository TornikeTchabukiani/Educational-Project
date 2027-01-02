import type { Point } from '../model/types';

/*
 * მექანიკური მკლავის გეომეტრია და კუბი. სიგრძეები მილიმეტრებშია, კუთხეები გრადუსებში.
 * მხრის კუთხე 0 მკლავის ჰორიზონტალურ მდებარეობას ნიშნავს, 90 კი ვერტიკალურს. იდაყვის კუთხე 180 გაშლილი მკლავია.
 */
export const SHOULDER = 80, LINK = 80, WRIST = 45, TIP: Point = [54, 4.5], SIDE = -2.9, CUBE = 24;
/** მარწუხის კუთხე: 95° დახურულია, 60° ღიაა. კუბი თითებს 13°-ზე აჩერებს. */
export const SHUT = 95, JAW = 13;
export type Pose = [base: number, shoulder: number, elbow: number, claw: number];
const rad = (d: number) => (d * Math.PI) / 180;
export const jawOf = (claw: number) => Math.max(0, Math.min(40, SHUT - claw));
/** თითების შუა წერტილი მკლავის სიბრტყეში: მანძილი ღერძიდან და სიმაღლე; lean მარწუხის დახრაა. */
export function reachOf([, a, b]: Pose) { const f = a + b - 180, w = f - WRIST, c = Math.cos(rad(w)), s = Math.sin(rad(w)); return { r: LINK * (Math.cos(rad(a)) + Math.cos(rad(f))) + TIP[0] * c - TIP[1] * s, y: SHOULDER + LINK * (Math.sin(rad(a)) + Math.sin(rad(f))) + TIP[0] * s + TIP[1] * c, lean: w }; }
/** მაგიდა მკლავს ქვემოთ არ უშვებს: მხარი იმ კუთხეზე რჩება, სადაც თითები ზედაპირს ეხება. */
export function settle(q: Pose): Pose { const p: Pose = [...q]; while (reachOf(p).y < 9 && p[1] < 180) p[1] += 0.5; return p; }
/** თითების შუა წერტილი მაგიდაზე; rot ფუძის შემობრუნებაა მაგიდაზე. */
export function tipOf(q: Pose, x: number, z: number, rot = 0) { const { r, y } = reachOf(q), t = rad(180 + q[0]), u = r * Math.cos(t) + SIDE * Math.sin(t), v = -r * Math.sin(t) + SIDE * Math.cos(t), a = rad(rot); return { x: x + u * Math.cos(a) - v * Math.sin(a), y, z: z + u * Math.sin(a) + v * Math.cos(a) }; }
/** ნაწილების მასა კილოგრამებში და მათი მომენტი ყოველ სახსარზე, კგ·სმ. */
const MASS = { link: 0.012, servo: 0.009, claw: 0.014, cube: 0.015 };
export function loads([, a, b]: Pose, has: { arm1: boolean; m3: boolean; arm2: boolean; m4: boolean; claw: boolean; cube: boolean }): Pose {
  const f = a + b - 180, w = f - WRIST, ca = Math.cos(rad(a)) * 8, cf = Math.cos(rad(f)) * 8, cw = Math.cos(rad(w)) * 4; const far = [[has.arm2, MASS.link, 0.5, 0], [has.m4, MASS.servo, 1, 0], [has.claw, MASS.claw, 1, 0.8], [has.cube, MASS.cube, 1, 1.35]] as const;
  const elbow = far.reduce((s, [on, m, k, j]) => s + (on ? m * (k * cf + j * cw) : 0), 0), all = far.reduce((s, [on, m]) => s + (on ? m : 0), 0); return [0.02, (has.arm1 ? MASS.link * ca * 0.5 : 0) + (has.m3 ? MASS.servo * ca : 0) + all * ca + elbow, elbow, 0.05];
}
/** კუბის მდგომარეობა. of: მაგიდის ჩანაწერი, საიდანაც ეს მდგომარეობა დაიწყო. */
export interface Arm { q: Pose; cube: { x: number; y: number; z: number; rot: number; held: boolean; v: number }; of?: unknown; /** კუბი ახალ ადგილას დაეცა: მაგიდის ჩანაწერი უნდა განახლდეს. */ moved?: boolean }
export const armNature = (): Arm => ({ q: [90, 90, 90, 60], cube: { x: 0, y: CUBE / 2, z: 0, rot: 0, held: false, v: 0 } });
/** ერთი ნაბიჯი. rig: ფუძის ადგილი; whole: მარწუხი დაყენებულია. */
export function carry(n: Arm, dt: number, rig: { x: number; z: number; rot: number } | undefined, whole: boolean) {
  const c = n.cube, jaw = jawOf(n.q[3]), tip = rig && whole ? tipOf(n.q, rig.x, rig.z, rig.rot) : undefined;
  if (c.held) { if (tip && jaw < JAW + 4) { Object.assign(c, tip, { rot: -(rig!.rot + 180 + n.q[0]) * -1 }); c.v = 0; return; } c.held = false; }
  else if (tip && jaw <= JAW + 1 && jaw > 0 && Math.hypot(tip.x - c.x, tip.y - c.y, tip.z - c.z) < 15) { c.held = true; return; }
  if (c.y > CUBE / 2) { c.v += 9800 * dt; c.y = Math.max(CUBE / 2, c.y - c.v * dt); if (c.y === CUBE / 2) { c.v = 0; n.moved = true; } }
}
