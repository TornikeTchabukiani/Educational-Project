// D4 → D5 სადენით: ჩაწერილი მნიშვნელობა შემდეგივე ბრძანებით იკითხება. D2-ზე გარე სიგნალის ფრონტები ითვლება
volatile unsigned long n = 0; void up() { n++; }
void setup() { Serial.begin(115200); pinMode(4, OUTPUT); pinMode(5, INPUT); int bad = 0; for (int i = 0; i < 20; i++) { digitalWrite(4, i & 1); if (digitalRead(5) != (i & 1)) bad++; } Serial.print("bad="); Serial.println(bad); attachInterrupt(0, up, RISING); }
void loop() { delay(500); Serial.print("n="); Serial.println(n); }
