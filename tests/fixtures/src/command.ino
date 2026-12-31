// განუწყვეტლივ წერს და თან მიღებულ ხაზებს ითვლის: არც ერთი ბაიტი არ უნდა დაიკარგოს
unsigned int bytes = 0, lines = 0;
void setup() { Serial.begin(115200); }
void loop() { while (Serial.available() > 0) { bytes++; if (Serial.read() == '\n') lines++; } Serial.print(bytes); Serial.print(' '); Serial.println(lines); delayMicroseconds(300); }
