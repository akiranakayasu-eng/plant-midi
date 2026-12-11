#include "touch_core.h"
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define PI_ 3.14159265358979323846

#define CHECK(c) do { if (!(c)) { fprintf(stderr, "%s:%d: %s\n", __func__, __LINE__, #c); exit(1); } } while (0)

static size_t frame(tc_state *s, uint16_t base, int pin, uint16_t v, uint32_t t, pc_event *e)
{
    uint16_t smp[TC_PINS];
    for (int i = 0; i < TC_PINS; i++) smp[i] = base;
    if (pin >= 0) smp[pin] = v;
    return tc_push_frame(s, smp, t, e, TC_MAX_EVENTS_PER_CALL);
}

static uint32_t calibrate(tc_state *s)
{
    pc_event e[TC_MAX_EVENTS_PER_CALL]; uint32_t t = 0;
    for (; t <= TC_CALIBRATION_MS; t += 10) CHECK(frame(s, 1000, -1, 0, t, e) == 0);
    return t;
}

static void silent_during_calibration_and_idle(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL];
    uint32_t t = calibrate(&s);
    for (int i = 0; i < 500; i++, t += 10) CHECK(frame(&s, 1000, -1, 0, t, e) == 0);
}

static void touch_and_release_with_debounce(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL];
    uint32_t t = calibrate(&s);
    CHECK(frame(&s, 1000, 2, 1300, t, e) == 0); t += 10;   /* 1st sample: debouncing */
    CHECK(frame(&s, 1000, 2, 1300, t, e) == 0); t += 10;
    CHECK(frame(&s, 1000, 2, 1300, t, e) == 1); t += 10;   /* 3rd: Note On */
    CHECK(e[0].type == PC_NOTE_ON && e[0].data1 == 64 && e[0].data2 == 90 && e[0].channel == 1);
    CHECK(frame(&s, 1000, 2, 1300, t, e) == 0); t += 10;   /* held: nothing */
    for (int i = 0; i < 2; i++, t += 10) CHECK(frame(&s, 1000, 2, 1000, t, e) == 0);
    CHECK(frame(&s, 1000, 2, 1000, t, e) == 1);
    CHECK(e[0].type == PC_NOTE_OFF && e[0].data1 == 64);
}

static void glitch_shorter_than_debounce_is_ignored(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL];
    uint32_t t = calibrate(&s);
    CHECK(frame(&s, 1000, 0, 1500, t, e) == 0); t += 10;
    CHECK(frame(&s, 1000, 0, 1000, t, e) == 0); t += 10;
    for (int i = 0; i < 10; i++, t += 10) CHECK(frame(&s, 1000, 0, 1000, t, e) == 0);
}

static void hysteresis_keeps_touch_between_thresholds(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL];
    uint32_t t = calibrate(&s);
    for (int i = 0; i < 3; i++, t += 10) frame(&s, 1000, 5, 1300, t, e);
    for (int i = 0; i < 20; i++, t += 10) CHECK(frame(&s, 1000, 5, 1150, t, e) == 0); /* 150 > off=120 */
    int off = 0;
    for (int i = 0; i < 5; i++, t += 10) off += (int)frame(&s, 1000, 5, 1100, t, e); /* 100 < 120 */
    CHECK(off == 1);
}

static void stuck_touch_is_released_and_rebaselined(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL]; int on = 0, off = 0;
    uint32_t t = calibrate(&s);
    for (uint32_t k = 0; k < TC_STUCK_MS / 10 + 50; k++, t += 10) {
        size_t n = frame(&s, 1000, 1, 1400, t, e);
        for (size_t j = 0; j < n; j++) { on += e[j].type == PC_NOTE_ON; off += e[j].type == PC_NOTE_OFF; }
    }
    CHECK(on == 1 && off == 1);
}

static void mute_ends_sounding_notes_and_stays_silent(void)
{
    tc_state s = tc_init(NULL); pc_event e[TC_MAX_EVENTS_PER_CALL];
    uint32_t t = calibrate(&s);
    for (int i = 0; i < 3; i++, t += 10) frame(&s, 1000, 3, 1400, t, e);
    s.config.mute = true;
    CHECK(frame(&s, 1000, 3, 1400, t, e) == 1 && e[0].type == PC_NOTE_OFF); t += 10;
    CHECK(frame(&s, 1000, 3, 1400, t, e) == 0);
}

static void explicit_note_overrides_scale_and_full_buffer_defers(void)
{
    tc_config c = tc_init(NULL).config;
    for (int i = 0; i < TC_PINS; i++) c.note[i] = -1;
    c.note[4] = 100; c.scale = 2; c.root = 48;
    tc_state s = tc_init(&c); pc_event e[TC_MAX_EVENTS_PER_CALL];
    CHECK(tc_pin_note(&s.config, 4) == 100);
    CHECK(tc_pin_note(&s.config, 3) == 51); /* chromatic */
    uint32_t t = calibrate(&s);
    uint16_t smp[TC_PINS];
    for (int i = 0; i < TC_PINS; i++) smp[i] = 1400;
    size_t n = 0;
    for (int i = 0; i < 3; i++, t += 10) n = tc_push_frame(&s, smp, t, e, 2);
    CHECK(n == 2);
    n = tc_push_frame(&s, smp, t, e, 2); t += 10;
    CHECK(n == 2 && e[0].type == PC_NOTE_ON);
}

/* End to end: synthetic 5 kHz carrier on 20 kHz ADC -> I/Q frames -> touch events. */
static uint16_t iq_frame_sample(iq_state *iq, double amp, double hum)
{
    iq_result r; bool done = false;
    for (int n = 0; n < 200; n++) {
        double v = 2048.0 + amp * cos(PI_ / 2.0 * n) + hum * sin(2.0 * PI_ * 50.0 * n / 20000.0);
        done = iq_push(iq, (uint16_t)(v + 0.5), 4095, &r);
    }
    CHECK(done);
    return tc_sample_from_iq(&r);
}

static void iq_pipeline_touch(void)
{
    tc_state s = tc_init(NULL); iq_state iq = iq_init(200);
    pc_event e[TC_MAX_EVENTS_PER_CALL]; uint32_t t = 0; size_t n;
    for (; t <= TC_CALIBRATION_MS; t += 10) {
        uint16_t smp[TC_PINS];
        for (int i = 0; i < TC_PINS; i++) smp[i] = iq_frame_sample(&iq, 300, 500);
        CHECK(tc_push_frame(&s, smp, t, e, TC_MAX_EVENTS_PER_CALL) == 0);
    }
    size_t ons = 0;
    for (int i = 0; i < 10; i++, t += 10) {
        uint16_t smp[TC_PINS];
        for (int p = 0; p < TC_PINS; p++) smp[p] = iq_frame_sample(&iq, p == 3 ? 800 : 300, 500);
        n = tc_push_frame(&s, smp, t, e, TC_MAX_EVENTS_PER_CALL);
        for (size_t k = 0; k < n; k++) if (e[k].type == PC_NOTE_ON) ons++;
    }
    CHECK(ons == 1);
    CHECK(tc_sample_from_iq(&(iq_result){ .amplitude = 1e9 }) == 65535);
    CHECK(tc_sample_from_iq(&(iq_result){ .amplitude = -1 }) == 0);
    CHECK(tc_sample_from_iq_falling(&(iq_result){ .amplitude = 300 }, 4095) == 3795);
    CHECK(tc_sample_from_iq_falling(&(iq_result){ .amplitude = 5000 }, 4095) == 0);
}

int main(void)
{
    iq_pipeline_touch();
    silent_during_calibration_and_idle();
    touch_and_release_with_debounce();
    glitch_shorter_than_debounce_is_ignored();
    hysteresis_keeps_touch_between_thresholds();
    stuck_touch_is_released_and_rebaselined();
    mute_ends_sounding_notes_and_stays_silent();
    explicit_note_overrides_scale_and_full_buffer_defers();
    puts("8 touch tests passed");
    return 0;
}
