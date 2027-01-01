/** ბგერის ჩანაწერის სიხშირე: ამდენი წერტილი ერთ წამში. */
export const RATE = 48000;
/** ჩანაწერი, რომელსაც არავინ კითხულობს, ამაზე მეტად არ იზრდება. */
const MOST = RATE / 2;
/** დინამიკის დენი თანაბარი ბიჯით. წრედის ნაბიჯი ზოგჯერ მიკროწამია, ზოგჯერ მილიწამი, ამიტომ ყოველი წერტილი თავისი მონაკვეთის საშუალოა. */
export class Ear {
  private out: number[] = []; private sum = 0; private full = 0;
  add(i: number, h: number) {
    for (let left = h * RATE; left > 1e-9;) { const k = Math.min(left, 1 - this.full); this.sum += i * k; this.full += k; left -= k; if (this.full > 1 - 1e-9) { if (this.out.length > MOST) this.out = []; this.out.push(this.sum); this.sum = 0; this.full = 0; } }
  }
  take(): Float32Array { const x = Float32Array.from(this.out); this.out = []; return x; }
}
