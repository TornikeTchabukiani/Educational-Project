/** ანალიტიკური ამოხსნები ცნობარისა და ტესტებისთვის. */
export const rcCharge = (u: number, r: number, c: number, t: number) => u * (1 - Math.exp(-t / (r * c)));
export const rlCurrent = (u: number, r: number, l: number, t: number) => (u / r) * (1 - Math.exp((-t * r) / l));
/** კონდენსატორის დამუხტვის დრო u0-მდე. */
export const rcTimeTo = (u: number, r: number, c: number, u0: number) => r * c * Math.log(u / (u - u0));
