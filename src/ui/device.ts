import { useSyncExternalStore } from 'react';

/** ტელეფონი: მთავარი სამართავი თითია და ეკრანის მოკლე გვერდი 600 პიქსელზე ნაკლებია. ტაბლეტი და შეხებიანი ლეპტოპი აქ არ შედის. */
export const isPhone = (coarse: boolean, width: number, height: number) => coarse && Math.min(width, height) < 600;
const now = () => isPhone(matchMedia('(pointer: coarse)').matches, screen.width, screen.height), watch = (f: () => void) => { addEventListener('resize', f); return () => removeEventListener('resize', f); };
/** გასაშლელი ტელეფონი გაშლისას ტაბლეტივით იქცევა, ამიტომ ზომას ვაკვირდებით. */
export const usePhone = () => useSyncExternalStore(watch, now);
