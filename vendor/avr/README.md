# AVR კომპილატორი ბრაუზერში

ეს საქაღალდე [edrys-labs/avr-gcc-wasm](https://github.com/edrys-labs/avr-gcc-wasm) პროექტის აწყობილ ფაილებს შეიცავს (ვერსია `v1`, კოდი `8b3c08a`): avr-gcc 7.3.0, binutils, Universal Ctags და Arduino-ს ბირთვი 1.8.6, WebAssembly-ში თარგმნილი.

- ლიცენზია GPL-3.0-or-later (`LICENSE`), Arduino-ს ბირთვისა და ბიბლიოთეკების კი LGPL-2.1-or-later. ყველა საწყისი კოდი და აწყობის სკრიპტი ზემოთ მითითებულ საცავშია.
- ჩვენ შევცვალეთ `compiler.js`: ფაილებს ქსელიდან არ ტვირთავს და `globalThis.FILES`-დან იღებს, პასუხს კი პროგრამის ზომას უმატებს. `entry.js` ახალია. `libs/libs.json`-ში მხოლოდ ის ბიბლიოთეკები დარჩა, რომლებიც აქ დევს.
- `.wasm` ფაილები gzip-ით არის შეკუმშული.

`vite.config.ts` აქედან ორ ფაილს აწყობს: `avr.js` (Arduino-ს კოდისთვის) და `avr-c.js` (სუფთა C-ს კომპილატორი). ორივე მხოლოდ მაშინ იტვირთება, როცა მოსწავლე პროგრამას ჩაწერს.

ახალი ბიბლიოთეკის დასამატებლად `https://edrys-labs.github.io/avr-gcc-wasm/v1/libs/<სახელი>.nano.bin.gz` ფაილი `libs`-ში ჩადეთ და მისი აღწერა იმავე მისამართის `libs.json`-იდან ჩვენს `libs/libs.json`-ში გადმოიტანეთ.
