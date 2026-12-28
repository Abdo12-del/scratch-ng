/*
  NG Arduino — السكتش الذي ترفعه مرة واحدة إلى اللوحة
  =====================================================

  يقرأ أوامر قصيرة على المنفذ التسلسلي (9600) وينفّذها، ويبثّ قيم
  الأطراف التي يطلبها المحرّر. لا يحتاج أي مكتبة غير Servo.

  الأوامر (كل أمر في سطر، ينتهي بـ \n):
    W <pin> <0|1>        اكتب طرفًا رقميًا
    S <pin> <0..180>     حرّك مؤازرًا
    T <pin> <hz> <ms>    شغّل نغمة لمدّة
    V <pin>              ابثث طرفًا تناظريًا (A0..A5)
    G <pin>              ابثث طرفًا رقميًا
    D                    ابثث قراءة حساس المسافة
    M <text>             اطبع نصًّا على المنفذ

  الردود:
    L <text>             سطر مطبوع
    G <pin> <0|1>        قيمة طرف رقمي
    V <pin> <0..1023>    قيمة طرف تناظري
    D <cm>               المسافة بالسنتيمتر

  الأسلاك: المصباح 13 · المؤازر 9 · الجرس 8 · المقاومة A0 ·
           حساس المسافة Trig 7 و Echo 6
*/

#include <Servo.h>

const unsigned long STREAM_MS = 100;   // كم مرة نبثّ القيم
const uint8_t PIN_SERVO = 9;
const uint8_t SONAR_TRIG = 7;
const uint8_t SONAR_ECHO = 6;

Servo servo;
unsigned long lastStream = 0;
bool wantDistance = false;
bool digitalWatched[20] = {false};
bool analogWatched[6] = {false};
char line[96];
uint8_t used = 0;

void setup () {
  Serial.begin(9600);
  servo.attach(PIN_SERVO);
  pinMode(SONAR_TRIG, OUTPUT);
  pinMode(SONAR_ECHO, INPUT);
  Serial.println("L NG Arduino جاهز");
}

long pingSonar () {
  digitalWrite(SONAR_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(SONAR_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(SONAR_TRIG, LOW);
  long duration = pulseIn(SONAR_ECHO, HIGH, 25000);
  if (duration == 0) return 0;
  return duration / 58;   // سم
}

int pinNumber (const char *name) {
  if (name[0] == 'A' || name[0] == 'a') {
    int channel = atoi(name + 1);
    if (channel < 0 || channel > 5) return -1;
    return 14 + channel;   // A0 هو الرقم 14 في أردوينو
  }
  int number = atoi(name);
  if (number < 0 || number > 13) return -1;
  return number;
}

void handle (char *text) {
  char *command = strtok(text, " ");
  if (!command) return;

  if (!strcmp(command, "W")) {                     // W <pin> <0|1>
    char *pin = strtok(NULL, " ");
    char *value = strtok(NULL, " ");
    if (!pin || !value) return;
    int number = pinNumber(pin);
    if (number < 0) return;
    pinMode(number, OUTPUT);
    digitalWrite(number, atoi(value) ? HIGH : LOW);
    return;
  }

  if (!strcmp(command, "S")) {                     // S <pin> <angle>
    char *pin = strtok(NULL, " ");
    char *value = strtok(NULL, " ");
    if (!pin || !value) return;
    int number = pinNumber(pin);
    if (number < 0) return;
    if (number != PIN_SERVO) servo.attach(number);
    servo.write(constrain(atoi(value), 0, 180));
    return;
  }

  if (!strcmp(command, "T")) {                     // T <pin> <hz> <ms>
    char *pin = strtok(NULL, " ");
    char *hz = strtok(NULL, " ");
    char *ms = strtok(NULL, " ");
    if (!pin || !hz || !ms) return;
    int number = pinNumber(pin);
    if (number < 0) return;
    tone(number, atoi(hz), atoi(ms));
    return;
  }

  if (!strcmp(command, "V")) {                     // V <pin>
    char *pin = strtok(NULL, " ");
    if (!pin) return;
    if (pin[0] == 'A' || pin[0] == 'a') {
      int channel = pinNumber(pin) - 14;
      if (channel >= 0 && channel <= 5) analogWatched[channel] = true;
    }
    return;
  }

  if (!strcmp(command, "G")) {                     // G <pin>
    char *pin = strtok(NULL, " ");
    if (!pin) return;
    int number = pinNumber(pin);
    if (number >= 0) digitalWatched[number] = true;
    return;
  }

  if (!strcmp(command, "D")) {                     // D
    wantDistance = true;
    return;
  }

  if (!strcmp(command, "M")) {                     // M <text>
    char *rest = strtok(NULL, "");
    Serial.print("L ");
    Serial.println(rest ? rest : "");
    return;
  }
}

void readSerial () {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\n') {
      line[used] = 0;
      if (used > 0) handle(line);
      used = 0;
    } else if (c != '\r' && used < sizeof(line) - 1) {
      line[used++] = c;
    }
  }
}

void streamValues () {
  for (int number = 0; number <= 13; number++) {
    if (!digitalWatched[number]) continue;
    Serial.print("G ");
    Serial.print(number);
    Serial.print(' ');
    Serial.println(digitalRead(number) ? 1 : 0);
  }
  for (int channel = 0; channel <= 5; channel++) {
    if (!analogWatched[channel]) continue;
    Serial.print("V A");
    Serial.print(channel);
    Serial.print(' ');
    Serial.println(analogRead(channel));
  }
  if (wantDistance) {
    Serial.print("D ");
    Serial.println(pingSonar());
  }
}

void loop () {
  readSerial();
  if (millis() - lastStream >= STREAM_MS) {
    lastStream = millis();
    streamValues();
  }
}
