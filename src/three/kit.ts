import * as THREE from 'three';

/* მოდელების საერთო მასალები და ფორმები. */
export const std = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const metal = () => std('#cfd3d6', 0.22, 0.95), brass = () => std('#c9a24d', 0.3, 0.9), plastic = () => new THREE.MeshStandardMaterial({ color: '#e9eef0', roughness: 0.25, transparent: true, opacity: 0.75 }), dark = () => std('#2b3236', 0.5);
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
export const cyl = (r: number, h: number, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), ball = (r: number) => new THREE.SphereGeometry(r, 40, 28), box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
