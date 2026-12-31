// D2: ღილაკი, D4: მისი ასლი, D9: PWM 25%, A1: ADC → სერიალური, D3: წყვეტა, D5: წყვეტების ლუწობა
volatile bool f = false;
void hit() { f = !f; digitalWrite(5, f); }
void setup() { Serial.begin(115200); pinMode(2, INPUT_PULLUP); pinMode(4, OUTPUT); pinMode(5, OUTPUT); pinMode(3, INPUT); attachInterrupt(digitalPinToInterrupt(3), hit, RISING); analogWrite(9, 64); }
void loop() { digitalWrite(4, !digitalRead(2)); Serial.println(analogRead(A1)); delay(20); }
