void setup() { Serial.begin(9600); Serial.println("გამარჯობა"); }
void loop() { if (Serial.available()) { String s = Serial.readStringUntil('\n'); Serial.print("> "); Serial.println(s); } }
