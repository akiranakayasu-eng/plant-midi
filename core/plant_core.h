#ifndef PLANT_CORE_H
#define PLANT_CORE_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define PC_CALIBRATION_MS UINT32_C(90000)

enum {
    PC_SAMPLE_HZ = 50,
    PC_MAX_FILTER_SAMPLES = 50,
    PC_SCALE_COUNT = 13,
    PC_MIDI_NOTES = 128,
    PC_INTENSITY_CC = 90,
    PC_MAX_EVENTS_PER_SAMPLE = 3
};

typedef struct {
    uint8_t channel;          /* 1–16 */
    uint8_t filter_samples;   /* 1–50 */
    uint16_t step_size;       /* ADC counts per scale degree, at least 1 */
    uint8_t min_velocity;     /* 1–127 */
    uint8_t max_velocity;     /* min_velocity–127 */
    bool humanize;            /* Add seeded variation to intensity-based velocity. */
    uint16_t hold_ms;        /* 20–2540; same-pitch repeats also wait for Note Off */
    uint16_t min_repeat_ms;  /* 0–2540 between Note On events of the same pitch */
    uint8_t scale;            /* 0–12, in USB MIDI spec order */
    uint8_t root;             /* 0–127 */
    uint8_t range;            /* 0–127 semitones above root */
    uint32_t seed;            /* Zero uses the default seed. */
} pc_config;

typedef enum {
    PC_NOTE_ON,
    PC_NOTE_OFF,
    PC_CONTROL_CHANGE
} pc_event_type;

typedef struct {
    pc_event_type type;
    uint8_t channel;  /* 1–16 */
    uint8_t data1;    /* Note or CC number. */
    uint8_t data2;    /* Velocity or CC value. */
} pc_event;

/* Caller-owned storage. Initialize with pc_init and treat members as read-only. */
typedef struct {
    pc_config config;
    bool started;
    bool calibrated;
    uint32_t start_ms;
    uint32_t calibration_samples;
    double baseline;
    double calibration_m2;
    double variance;
    uint16_t filter[PC_MAX_FILTER_SAMPLES];
    uint32_t filter_sum;
    uint8_t filter_index;
    uint32_t rng;
    int observed_note;
    int pending_note;
    int active_note;
    uint32_t active_since;
    uint32_t last_note_on[PC_MIDI_NOTES];
    bool note_seen[PC_MIDI_NOTES];
    uint8_t sent_intensity;
} pc_state;

/* Passing NULL uses defaults; supplied values are clamped to their documented ranges. */
pc_state pc_init(const pc_config *config);

/*
 * Push one 50 Hz sample with its monotonic millisecond timestamp (wrapping is
 * supported). Calibration starts at the first sample. At most max events are
 * written, in Note Off, Note On, CC90 order. If space is short, pending output
 * is retried on later samples. A newly detected same-pitch repeat waits for the
 * minimum interval while the target pitch remains present. Newer pitch and
 * intensity values supersede pending ones. Pass PC_MAX_EVENTS_PER_SAMPLE for
 * full capacity, or zero to ingest without writing output.
 */
size_t pc_push_sample(pc_state *state, uint16_t sample, uint32_t t_ms,
                      pc_event out_events[], size_t max);

#endif
