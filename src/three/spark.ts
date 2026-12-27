import * as THREE from 'three';

/* ელექტრული ნაპერწკალი: დაკლაკნილი ელვა, მოციმციმე ნათება და სინათლის წყარო. ღია ფონზეც კარგად უნდა ჩანდეს, ამიტომ თეთრ გულს იისფერი გარსი აქვს. */
const layer = (color: string, opacity: number, order: number) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, depthWrite: false }); m.userData.full = opacity; return { m, order }; };
let glowMap: THREE.CanvasTexture | undefined;
function halo() { if (!glowMap) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(196,205,255,.85)'); r.addColorStop(0.45, 'rgba(112,98,255,.42)'); r.addColorStop(1, 'rgba(98,84,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowMap = new THREE.CanvasTexture(c); glowMap.colorSpace = THREE.SRGBColorSpace; } return glowMap; }

export class Spark extends THREE.Group {
  private skins = [layer('#5a46f0', 0.5, 31), layer('#9db6ff', 0.95, 32), layer('#ffffff', 1, 33)]; private bolts: THREE.Mesh[] = []; private light = new THREE.PointLight('#a9b8ff', 0, 60); private glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, toneMapped: false })); private left = 0;
  constructor(/** რამდენი ძაფი ჩანს ერთდროულად. */ private threads = 2, /** ნათების უმცირესი ზომა, სმ: ვიწრო ღრეჩოში გაჩენილი ნაპერწკალიც უნდა ჩანდეს. */ private reach = 0) { super(); if (reach) for (const { m } of this.skins) m.depthTest = false; if (reach) (this.glow.material as THREE.SpriteMaterial).depthTest = false; this.glow.renderOrder = 30; this.add(this.glow, this.light); this.traverse((o) => { o.userData.mark = true; o.raycast = () => {}; }); this.userData.mark = true; this.visible = false; }
  /** power: 0 – არ ჩანს, 1 – კაშკაშა. */
  strike(a: THREE.Vector3, b: THREE.Vector3, power: number, dt: number) {
    this.visible = power > 0.01; if (!this.visible) return; this.left -= dt; if (this.left > 0 && this.bolts.length) return; this.left = 0.045 + Math.random() * 0.03;
    for (const o of this.bolts) { o.geometry.dispose(); o.removeFromParent(); } this.bolts = []; const way = b.clone().sub(a), l = way.length() || 1, u = new THREE.Vector3(0, 1, 0).cross(way).lengthSq() < 1e-3 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(way).normalize(), v = way.clone().cross(u).normalize(), flick = 0.65 + 0.35 * Math.random(), n = Math.max(5, Math.min(12, Math.round(l * 1.6)));
    for (let k = 0; k < this.threads; k++) {
      const amp = (0.1 + 0.09 * k) * l + 0.08 + this.reach * 0.035 * k, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(Math.PI * t) * amp * 2; return a.clone().addScaledVector(way, t).addScaledVector(u, (Math.random() - 0.5) * w).addScaledVector(v, (Math.random() - 0.5) * w); }), path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
      this.skins.forEach(({ m, order }, i) => { m.opacity = (m.userData.full as number) * (0.55 + 0.45 * power) * flick; const o = new THREE.Mesh(new THREE.TubeGeometry(path, n * 4, [0.34, 0.17, 0.08][i] * (0.55 + 0.6 * power) * (k ? 0.6 : 1), 6), m); o.renderOrder = order; o.raycast = () => {}; o.userData.mark = true; this.add(o); this.bolts.push(o); });
    }
    this.glow.position.copy(a).add(b).multiplyScalar(0.5); this.light.position.copy(this.glow.position); this.glow.scale.setScalar(Math.max(this.reach, 3 + 1.5 * l) * (0.6 + 0.6 * power) * (0.85 + 0.3 * Math.random())); (this.glow.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.5 + 0.5 * power) * flick; this.light.intensity = 1600 * power * flick;
  }
}
