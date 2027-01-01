import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** უძრავი წვრილი ნაწილები ერთ მოდელად ერთდება: იგივე ჩანს, სუსტ კომპიუტერს კი ათასობით ნაცვლად რამდენიმე ობიექტის დახატვა უწევს. keep: რა დარჩეს ცალკე. */
export function weld<T extends THREE.Object3D>(root: T, keep: (o: THREE.Object3D) => boolean = () => false): T {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), sets = new Map<string, { list: THREE.BufferGeometry[]; m: THREE.MeshStandardMaterial; data: Record<string, unknown> }>(), gone: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o !== root && keep(o)) return; for (const c of [...o.children]) walk(c); if (!(o instanceof THREE.Mesh) || o.children.length || o.userData.mark || o.userData.grab || !o.visible || Array.isArray(o.material)) return;
    const m = o.material as THREE.MeshStandardMaterial; if (m.type !== 'MeshStandardMaterial' || m.map || m.transparent || m.vertexColors || m.emissive.getHex()) return;
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), g = new THREE.BufferGeometry(), n = src.attributes.position.count, tone = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.color.toArray(tone, i * 3);
    g.setAttribute('position', src.attributes.position); g.setAttribute('normal', src.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.applyMatrix4(back.clone().multiply(o.matrixWorld)); const key = `${m.roughness.toFixed(1)}|${m.metalness.toFixed(1)}|${m.side}|${!!o.userData.plain}`; let s = sets.get(key); if (!s) sets.set(key, (s = { list: [], m, data: o.userData.plain ? { plain: true } : {} })); s.list.push(g); gone.push(o);
  };
  walk(root); for (const o of gone) { o.removeFromParent(); o.geometry.dispose(); }
  for (const { list, m, data } of sets.values()) { const o = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, side: m.side })); o.castShadow = o.receiveShadow = true; Object.assign(o.userData, data); root.add(o); for (const g of list) g.dispose(); } return root;
}
