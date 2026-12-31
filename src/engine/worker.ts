import { Engine, type Order } from './host';

/** სიმულაცია ცალკე ნაკადში: მძიმე გამოთვლა ღილაკებსა და 3D სცენას არ აყოვნებს. */
const engine = new Engine(28), port = self as unknown as { onmessage: ((e: MessageEvent<Order>) => void) | null; postMessage(x: unknown): void };
port.onmessage = (e) => { const f = engine.take(e.data); if (f) port.postMessage(f); };
