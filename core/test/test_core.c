#include "plant_core.h"

#include <stdio.h>
#include <stdlib.h>

#define CHECK(condition) do {                                            \
    if (!(condition)) {                                                  \
        fprintf(stderr, "%s:%d: %s\n", __func__, __LINE__, #condition);    \
        exit(EXIT_FAILURE);                                              \
    }                                                                    \
} while (0)

enum { BASELINE = 20000, DELTA = 100, TICK = 1000 / PC_SAMPLE_HZ };
static const uint32_t ready = PC_CALIBRATION_MS;

static pc_config config(void)
{
    pc_config settings = pc_init(NULL).config;

    settings.filter_samples = 1;
    settings.step_size = DELTA;
    return settings;
}

static size_t push(pc_state *state, uint16_t sample, uint32_t time, pc_event events[])
{
    return pc_push_sample(state, sample, time, events, PC_MAX_EVENTS_PER_SAMPLE);
}

static void calibrate(pc_state *state, uint32_t start)
{
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    for (uint32_t elapsed = 0; elapsed < ready; elapsed += TICK)
        CHECK(push(state, BASELINE, start + elapsed, events) == 0);
}

static void calibration_is_silent_across_clock_wrap(void)
{
    pc_state state = pc_init(NULL);
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];
    uint32_t start = UINT32_MAX - 20000u;

    for (uint32_t elapsed = 0; elapsed < ready; elapsed += TICK)
        CHECK(push(&state, elapsed % (2 * TICK) == 0 ? 100 : 300,
                   start + elapsed, events) == 0);

    CHECK(!state.calibrated);
    CHECK(state.calibration_samples == 4500);
    CHECK(push(&state, 200, start + ready, events) == 0);
    CHECK(state.calibrated);
    CHECK(state.baseline > 199.99 && state.baseline < 200.01);
    CHECK(state.variance > 9999.99 && state.variance < 10000.01);
}

static void stationary_input_is_silent(void)
{
    pc_state state = pc_init(NULL);
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    calibrate(&state, 0);
    for (uint32_t t = ready; t < ready + 5000; t += TICK)
        CHECK(push(&state, BASELINE, t, events) == 0);
}

static void step_emits_a_note_and_intensity(void)
{
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.channel = 16;
    state = pc_init(&settings);
    calibrate(&state, 0);
    CHECK(push(&state, BASELINE + DELTA, ready, events) == 2);
    CHECK(events[0].type == PC_NOTE_ON && events[0].channel == 16);
    CHECK(events[0].data1 == settings.root && events[0].data2 >= 1);
    CHECK(events[1].type == PC_CONTROL_CHANGE && events[1].channel == 16);
    CHECK(events[1].data1 == PC_INTENSITY_CC && events[1].data2 > 0);
    CHECK(push(&state, UINT16_MAX, ready + TICK, events) == 1);
    CHECK(events[0].type == PC_CONTROL_CHANGE && events[0].data2 == 127);
}

static void moving_average_is_applied_before_quantizing(void)
{
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.filter_samples = 2;
    state = pc_init(&settings);
    calibrate(&state, 0);
    CHECK(push(&state, BASELINE + DELTA, ready, events) == 1);
    CHECK(events[0].type == PC_CONTROL_CHANGE);
    CHECK(push(&state, BASELINE + DELTA, ready + TICK, events) == 2);
    CHECK(events[0].type == PC_NOTE_ON);
}

static void calibrated_noise_is_suppressed(void)
{
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.step_size = 1;
    state = pc_init(&settings);
    for (uint32_t t = 0; t < ready; t += TICK)
        CHECK(push(&state, BASELINE + (t % (2 * TICK) == 0 ? 10 : -10), t, events) == 0);
    CHECK(push(&state, BASELINE + 10, ready, events) == 0);
    CHECK(push(&state, BASELINE + 21, ready + TICK, events) == 2);
    CHECK(events[0].type == PC_NOTE_ON);
}

static void notes_follow_the_selected_scale(void)
{
    static const uint8_t expected[] = {0, 2, 3, 7, 8, 12, 14, 15};
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.root = 105;
    settings.range = 16;
    settings.scale = 8;
    settings.hold_ms = TICK;
    state = pc_init(&settings);
    calibrate(&state, 0);

    for (size_t i = 0; i < sizeof expected / sizeof expected[0]; ++i) {
        size_t count = push(&state, (uint16_t)(BASELINE + (i + 1) * DELTA),
                            ready + (uint32_t)i * TICK, events);
        size_t note_index = i == 0 ? 0 : 1;
        CHECK(count == note_index + 2);
        CHECK(events[note_index].type == PC_NOTE_ON);
        CHECK(events[note_index].data1 == settings.root + expected[i]);
    }
    CHECK(push(&state, UINT16_MAX, ready + (uint32_t)sizeof expected * TICK, events) == 2);
    CHECK(events[0].type == PC_NOTE_OFF && events[1].type == PC_CONTROL_CHANGE);
}

static void note_hold_and_repeat_interval_are_enforced(void)
{
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.hold_ms = 2 * TICK;
    settings.min_repeat_ms = 6 * TICK;
    state = pc_init(&settings);
    calibrate(&state, 0);
    CHECK(push(&state, BASELINE + DELTA, ready, events) == 2);
    CHECK(push(&state, BASELINE, ready + TICK, events) == 1);
    CHECK(events[0].type == PC_CONTROL_CHANGE && events[0].data2 == 0);
    CHECK(push(&state, BASELINE, ready + 2 * TICK, events) == 1);
    CHECK(events[0].type == PC_NOTE_OFF && events[0].data1 == settings.root);
    CHECK(events[0].data2 >= 1 && events[0].data2 <= 127);
    CHECK(push(&state, BASELINE + DELTA, ready + 3 * TICK, events) == 1);
    CHECK(events[0].type == PC_CONTROL_CHANGE);
    CHECK(push(&state, BASELINE, ready + 4 * TICK, events) == 1);
    CHECK(push(&state, BASELINE, ready + 5 * TICK, events) == 0);
    CHECK(push(&state, BASELINE + DELTA, ready + 6 * TICK, events) == 2);
    CHECK(events[0].type == PC_NOTE_ON && events[0].data1 == settings.root);
}

static void humanize_is_deterministic_and_in_range(void)
{
    pc_config settings = config();
    pc_state first;
    pc_state second;
    pc_event a[PC_MAX_EVENTS_PER_SAMPLE];
    pc_event b[PC_MAX_EVENTS_PER_SAMPLE];
    unsigned int notes = 0;
    bool varied = false;
    uint8_t first_velocity = 0;

    settings.humanize = true;
    settings.min_velocity = 90;
    settings.max_velocity = 97;
    settings.hold_ms = TICK;
    settings.seed = 12;
    first = pc_init(&settings);
    second = pc_init(&settings);
    calibrate(&first, 0);
    calibrate(&second, 0);
    for (uint32_t i = 0; i < 20; ++i) {
        uint16_t sample = (uint16_t)(BASELINE + (i + 1) * DELTA);
        size_t count = push(&first, sample, ready + i * TICK, a);

        CHECK(count == push(&second, sample, ready + i * TICK, b));
        for (size_t j = 0; j < count; ++j) {
            CHECK(a[j].type == b[j].type && a[j].channel == b[j].channel);
            CHECK(a[j].data1 == b[j].data1 && a[j].data2 == b[j].data2);
            if (a[j].type == PC_NOTE_ON) {
                CHECK(a[j].data2 >= settings.min_velocity && a[j].data2 <= settings.max_velocity);
                if (notes++ == 0)
                    first_velocity = a[j].data2;
                if (a[j].data2 != first_velocity)
                    varied = true;
            }
        }
    }
    CHECK(notes > 1 && varied);
}

static void early_repeat_waits_while_target_pitch_is_still_present(void)
{
    pc_config settings = config();
    pc_state state;
    pc_event events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.hold_ms = TICK;
    settings.min_repeat_ms = 6 * TICK;
    state = pc_init(&settings);
    calibrate(&state, 0);

    CHECK(push(&state, BASELINE + DELTA, ready, events) == 2);
    CHECK(push(&state, BASELINE, ready + TICK, events) == 2);
    CHECK(push(&state, BASELINE + DELTA, ready + 2 * TICK, events) == 1);
    CHECK(events[0].type == PC_CONTROL_CHANGE);
    for (uint32_t tick = 3; tick < 6; ++tick)
        CHECK(push(&state, BASELINE + DELTA, ready + tick * TICK, events) == 0);
    CHECK(push(&state, BASELINE + DELTA, ready + 6 * TICK, events) == 1);
    CHECK(events[0].type == PC_NOTE_ON && events[0].data1 == settings.root);
    CHECK(push(&state, BASELINE + DELTA, ready + 7 * TICK, events) == 1);
    CHECK(events[0].type == PC_NOTE_OFF);
    CHECK(push(&state, BASELINE + DELTA, ready + 12 * TICK, events) == 0);
}

static void humanize_preserves_intensity_response(void)
{
    pc_config settings = config();
    pc_state weak;
    pc_state strong;
    pc_event weak_events[PC_MAX_EVENTS_PER_SAMPLE];
    pc_event strong_events[PC_MAX_EVENTS_PER_SAMPLE];

    settings.humanize = true;
    settings.min_velocity = 20;
    settings.max_velocity = 100;
    settings.range = 0;
    weak = pc_init(&settings);
    strong = pc_init(&settings);
    calibrate(&weak, 0);
    calibrate(&strong, 0);

    CHECK(push(&weak, BASELINE + DELTA, ready, weak_events) == 2);
    CHECK(push(&strong, BASELINE + 12 * DELTA, ready, strong_events) == 2);
    CHECK(weak_events[0].type == PC_NOTE_ON && strong_events[0].type == PC_NOTE_ON);
    CHECK(weak_events[0].data1 == strong_events[0].data1);
    CHECK(weak_events[0].data2 >= 20 && weak_events[0].data2 <= 36);
    CHECK(strong_events[0].data2 >= 90 && strong_events[0].data2 <= 100);
}

static void small_buffers_preserve_order_and_retry_note_off(void)
{
    pc_config settings = config();
    pc_state state = pc_init(&settings);
    pc_event event;
    uint32_t end = ready + TICK + settings.hold_ms;

    calibrate(&state, 0);
    CHECK(pc_push_sample(&state, BASELINE + DELTA, ready, NULL, 0) == 0);
    CHECK(pc_push_sample(&state, BASELINE + DELTA, ready + TICK, &event, 1) == 1);
    CHECK(event.type == PC_NOTE_ON);
    CHECK(pc_push_sample(&state, BASELINE + DELTA, ready + 2 * TICK, &event, 1) == 1);
    CHECK(event.type == PC_CONTROL_CHANGE);
    CHECK(pc_push_sample(&state, BASELINE + 2 * DELTA, end, NULL, 0) == 0);
    CHECK(pc_push_sample(&state, BASELINE + 2 * DELTA, end + TICK, &event, 1) == 1);
    CHECK(event.type == PC_NOTE_OFF && event.data1 == settings.root);
    CHECK(pc_push_sample(&state, BASELINE + 2 * DELTA, end + 2 * TICK, &event, 1) == 1);
    CHECK(event.type == PC_NOTE_ON && event.data1 == settings.root + 2);
}

int main(void)
{
    void (*const tests[])(void) = {
        calibration_is_silent_across_clock_wrap,
        stationary_input_is_silent,
        step_emits_a_note_and_intensity,
        moving_average_is_applied_before_quantizing,
        calibrated_noise_is_suppressed,
        notes_follow_the_selected_scale,
        note_hold_and_repeat_interval_are_enforced,
        humanize_is_deterministic_and_in_range,
        early_repeat_waits_while_target_pitch_is_still_present,
        humanize_preserves_intensity_response,
        small_buffers_preserve_order_and_retry_note_off
    };
    const size_t count = sizeof tests / sizeof tests[0];

    for (size_t i = 0; i < count; ++i)
        tests[i]();
    printf("%zu tests passed\n", count);
    return EXIT_SUCCESS;
}
