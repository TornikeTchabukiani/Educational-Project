/** ანალიტიკური ამოხსნები ტესტებისთვის. */
export const rcCharge = (u: number, r: number, c: number, t: number) => u * (1 - Math.exp(-t / (r * c)));
export const rlCurrent = (u: number, r: number, l: number, t: number) => (u / r) * (1 - Math.exp((-t * r) / l));
