// 74HC595: D11 მონაცემი, D13 ტაქტი, D10 ლაჩი
void setup() { pinMode(10, OUTPUT); pinMode(11, OUTPUT); pinMode(13, OUTPUT); digitalWrite(10, LOW); shiftOut(11, 13, MSBFIRST, 0xA5); digitalWrite(10, HIGH); }
void loop() {}
