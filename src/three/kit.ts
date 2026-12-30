import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* მოდელების საერთო მასალები და ფორმები. */
export const std = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const metal = () => std('#cfd3d6', 0.22, 0.95), brass = () => std('#c9a24d', 0.3, 0.9), plastic = () => new THREE.MeshStandardMaterial({ color: '#e9eef0', roughness: 0.25, transparent: true, opacity: 0.75 }), dark = () => std('#2b3236', 0.5);
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
/** ნაწილის სახელი: დაჭერით მხოლოდ ეს ნაწილი მოინიშნება. */
export const part = <T extends THREE.Object3D>(id: string, ...list: T[]): T => { for (const o of list) o.userData.part = id; return list[0]; };
/** ყველაფერი, რასაც fn მოდელს დაუმატებს, ერთ ნაწილს ეკუთვნის. */
export const as = <T,>(g: THREE.Object3D, id: string, fn: () => T): T => { const n = g.children.length, r = fn(); part(id, ...g.children.slice(n)); return r; };
/** ღილაკი ან სახელური, რომელსაც უშუალოდ ვეხებით; turn: პარამეტრი, რომელსაც მისი კუთხე მიჰყვება. */
export const touch = <T extends THREE.Object3D>(id: string, o: T, turn?: string): T => { o.userData.touch = id; if (turn) o.userData.turn = turn; return o; };
export const cyl = (r: number, h: number, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), ball = (r: number) => new THREE.SphereGeometry(r, 40, 28), 
  /** ოდნავ მომრგვალებული ყუთი: წიბოზე სინათლე ირეკლავს და საგანი ნამდვილს ჰგავს. */ box = (x: number, y: number, z: number): THREE.BufferGeometry => { const r = Math.min(0.28, 0.3 * Math.min(x, y, z)); return r < 0.05 ? new THREE.BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, 2, r); };

/** სადგამის ფუძე: წაკვეთილი წიბო და თითბრის რგოლი. */
export const foot = (r: number, h: number, x = 0, z = 0, neck = 0.45) => { const k = Math.min(0.25, h * 0.25), p = [[0, 0], [r - k, 0], [r, k * 0.7], [r - 0.12, h - k], [r - 0.12 - k, h], [neck + 0.32, h + 0.02], [0, h + 0.02]].map(([a, b]) => new THREE.Vector2(Math.max(0, a), b)); return [mesh(new THREE.LatheGeometry(p, 56), dark(), x, 0, z), mesh(cyl(neck + 0.28, 0.3), brass(), x, h + 0.12, z)]; };
/** თითბრის ფირფიტა ფუძის თავზე. */
export const deck = (w: number, d: number, y: number, m = brass()) => mesh(box(w, 0.14, d), m, 0, y);
