import type { Lang } from '../model/types';
import { starter } from './program';

/** პატარა მზა პროგრამები: პირველი ხაზი ამბობს, რა უნდა მიერთდეს. */
export const samples: Record<Lang, { name: string; code: string }[]> = {
  ino: [
    { name: 'შუქდიოდის ციმციმი', code: starter.ino },
    { name: 'ღილაკი და შუქდიოდი', code: `// ღილაკი: D2 და GND
// შუქდიოდი რეზისტორით: D13 და GND
const int BUTTON = 2;
const int LED = 13;

void setup() {
  // თუ ღილაკს ხელს არ აჭერთ, ფეხზე 5 V იქნება
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  // დაჭერილი ღილაკი ფეხს GND-სთან აერთებს
  if (digitalRead(BUTTON) == LOW) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
` },
    { name: 'სიკაშკაშის თანდათანობითი შეცვლა', code: `// შუქდიოდი რეზისტორით: D9 და GND
const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int x = 0; x <= 255; x++) {
    analogWrite(LED, x);
    delay(5);
  }
  for (int x = 255; x >= 0; x--) {
    analogWrite(LED, x);
    delay(5);
  }
}
` },
    { name: 'ძაბვის გაზომვა', code: `// პოტენციომეტრი: შუა ფეხი A0-ზე,
// კიდურა ფეხები 5V-სა და GND-ზე
void setup() {
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(A0);  // 0-დან 1023-მდე
  float volts = raw * 5.0 / 1023.0;
  Serial.print("U:");
  Serial.println(volts);
  delay(50);
}
` },
    { name: 'ორი სიგნალი პლოტერზე', code: `// პლოტერი ორ სიგნალს აჩვენებს.
// სიხშირე ბრძანებით იცვლება: გააგზავნეთ 0.5, 2 ან 5
float f = 1;

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (Serial.available() > 0) {
    float x = Serial.parseFloat();
    if (x > 0) f = x;
    while (Serial.available() > 0) Serial.read();
  }
  float t = millis() / 1000.0;
  Serial.print("sin:");
  Serial.print(sin(2 * PI * f * t));
  Serial.print(",cos:");
  Serial.println(cos(2 * PI * f * t));
  delay(20);
}
` },
    { name: 'საუბარი კომპიუტერთან', code: `// L შუქდიოდი Nano-ზეა, მიერთება საჭირო არ არის
void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.println("დაწერეთ 1 ან 0");
}

void loop() {
  if (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '1') {
      digitalWrite(LED_BUILTIN, HIGH);
      Serial.println("ჩაირთო");
    }
    if (c == '0') {
      digitalWrite(LED_BUILTIN, LOW);
      Serial.println("გამოირთო");
    }
  }
}
` },
  ],
  c: [
    { name: 'შუქდიოდის ციმციმი', code: starter.c },
    { name: 'ღილაკი და შუქდიოდი', code: `// ღილაკი: D2 და GND
// შუქდიოდი რეზისტორით: D13 და GND
#include <avr/io.h>

int main(void) {
  // D13 გამოსავალია
  DDRB |= (1 << DDB5);
  // D2-ის შიდა ამწევი რეზისტორი ჩართულია
  PORTD |= (1 << PORTD2);
  while (1) {
    if (PIND & (1 << PIND2)) {
      PORTB &= ~(1 << PORTB5);
    } else {
      PORTB |= (1 << PORTB5);
    }
  }
}
` },
    { name: 'ციმციმი ტაიმერით', code: `// L შუქდიოდს ტაიმერის წყვეტა მართავს,
// მთავარი ციკლი კი თავისუფალია
#include <avr/interrupt.h>
#include <avr/io.h>

ISR(TIMER1_COMPA_vect) {
  PORTB ^= (1 << PORTB5);
}

int main(void) {
  DDRB |= (1 << DDB5);
  // CTC რეჟიმი, სიხშირე 16 MHz / 256
  TCCR1B = (1 << WGM12) | (1 << CS12);
  OCR1A = 31249;  // ნახევარი წამი
  TIMSK1 = (1 << OCIE1A);
  sei();
  while (1) {}
}
` },
  ],
};
