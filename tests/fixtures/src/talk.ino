// ერთი დაფა ითვლის და აგზავნის, მეორე მიღებულ რიცხვს ერთით ზრდის და უკან აბრუნებს (D7 ფეხი როლს ირჩევს)
bool master;
void setup() { pinMode(7, INPUT_PULLUP); delay(5); master = digitalRead(7); Serial.begin(9600); if (master) { delay(20); Serial.println(41); } }
void loop() { if (Serial.available()) { int n = Serial.parseInt(); while (Serial.available()) Serial.read(); if (!master) Serial.println(n + 1); else { pinMode(8, OUTPUT); digitalWrite(8, n == 42); } } }
