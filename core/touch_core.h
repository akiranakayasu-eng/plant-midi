#ifndef TOUCH_CORE_H
#define TOUCH_CORE_H

/* touch16: 16 touch pins -> Note On / Note Off. Hardware-independent.
 * The HAL feeds one value per pin at 100 Hz, oriented so a touch RAISES the value
 * (invert the raw TSC count in the HAL if needed). See docs/touch16-spec.md. */

#include "iq_demod.h"  /* iq_result */
#include "plant_core.h" /* pc_event, PC_NOTE_ON, ... */

enum {
    TC_PINS = 16,
    TC_SAMPLE_HZ = 100,
    TC_CALIBRATION_MS = 1000,
    TC_STUCK_MS = 60000,
    TC_MAX_EVENTS_PER_CALL = TC_PINS
};

typedef struct {
    uint8_t channel;        /* 1-16, default 1 */
    uint8_t velocity;       /* 1-127, default 90 */
    uint16_t on_delta;      /* counts above baseline that mean touched, >= 1, default 200 */
    uint8_t off_percent;    /* release below on_delta * this / 100, 10-100, default 60 */
    uint8_t debounce;       /* consecutive samples 1-20, default 3 */
    uint8_t scale;          /* 0-12, auto-assign pins as scale degrees */
    uint8_t root;           /* 0-127 */
    int16_t note[TC_PINS];  /* explicit note 0-127, or -1 = from scale/root */
    bool mute;
} tc_config;

typedef struct {
    tc_config config;
    bool started;
    bool calibrated;
    uint32_t start_ms;
    uint32_t calibration_samples;
    double baseline[TC_PINS];
    uint8_t streak[TC_PINS];      /* consecutive samples disagreeing with `touched` */
    bool touched[TC_PINS];        /* debounced state */
    bool sent[TC_PINS];           /* state last reported to the host */
    uint8_t sent_note[TC_PINS];
    uint32_t touched_since[TC_PINS];
} tc_state;

tc_state tc_init(const tc_config *config); /* NULL = defaults; values clamped */
uint8_t tc_pin_note(const tc_config *config, uint8_t pin);

/* Converts one electrode's I/Q frame result (one frame = 10 ms = one 100 Hz sample)
 * into the sample tc_push_frame expects: amplitude in ADC counts, rounded, clamped
 * to 0..65535. A touch closes the loop through the body, so amplitude rises. */
uint16_t tc_sample_from_iq(const iq_result *r);

/* Same, for exp-b method A (electrode-side excitation): a touch shunts the carrier
 * to the body, so amplitude FALLS. Returns adc_max - amplitude (clamped), so a touch
 * still raises the sample. Use tc_sample_from_iq for method B (skin-side excitation). */
uint16_t tc_sample_from_iq_falling(const iq_result *r, uint16_t adc_max);

/* One 100 Hz frame. Writes at most max events (Note Off first within a pin
 * order); anything that does not fit is sent on a later call. Silent during
 * the first TC_CALIBRATION_MS. Mute sends Note Off for sounding notes, then nothing. */
size_t tc_push_frame(tc_state *state, const uint16_t samples[TC_PINS], uint32_t t_ms,
                     pc_event out_events[], size_t max);

#endif
