#include "plant_core.h"
#include "scales.h"

enum { NO_NOTE = -1, SAMPLE_MS = 1000 / PC_SAMPLE_HZ };
static const uint32_t default_seed = UINT32_C(0x6d2b79f5);

static unsigned int clamp(unsigned int value, unsigned int min, unsigned int max)
{
    if (value < min)
        return min;
    if (value > max)
        return max;
    return value;
}

pc_state pc_init(const pc_config *config)
{
    const pc_config defaults = {
        .channel = 1,
        .filter_samples = 5,
        .step_size = 128,
        .min_velocity = 1,
        .max_velocity = 127,
        .humanize = false,
        .hold_ms = 200,
        .min_repeat_ms = 200,
        .scale = 0,
        .root = 60,
        .range = 24,
        .seed = default_seed
    };
    pc_state state = {
        .observed_note = NO_NOTE,
        .pending_note = NO_NOTE,
        .active_note = NO_NOTE
    };
    pc_config settings = config != NULL ? *config : defaults;

    settings.channel = (uint8_t)clamp(settings.channel, 1, 16);
    settings.filter_samples = (uint8_t)clamp(settings.filter_samples, 1, PC_MAX_FILTER_SAMPLES);
    settings.step_size = (uint16_t)clamp(settings.step_size, 1, UINT16_MAX);
    settings.min_velocity = (uint8_t)clamp(settings.min_velocity, 1, 127);
    settings.max_velocity = (uint8_t)clamp(settings.max_velocity, settings.min_velocity, 127);
    settings.hold_ms = (uint16_t)clamp(settings.hold_ms, SAMPLE_MS, 127 * SAMPLE_MS);
    settings.min_repeat_ms = (uint16_t)clamp(settings.min_repeat_ms, 0, 127 * SAMPLE_MS);
    settings.scale = (uint8_t)clamp(settings.scale, 0, PC_SCALE_COUNT - 1);
    settings.root = (uint8_t)clamp(settings.root, 0, 127);
    settings.range = (uint8_t)clamp(settings.range, 0, 127);
    state.config = settings;
    state.rng = settings.seed != 0 ? settings.seed : default_seed;
    return state;
}

static void collect_calibration(pc_state *state, uint16_t sample)
{
    /* Welford's algorithm accumulates variance without retaining samples. */
    double difference = sample - state->baseline;

    ++state->calibration_samples;
    state->baseline += difference / state->calibration_samples;
    state->calibration_m2 += difference * (sample - state->baseline);
}

static void start_filter(pc_state *state)
{
    uint16_t baseline_sample = (uint16_t)(state->baseline + 0.5);

    state->variance = state->calibration_m2 / state->calibration_samples;
    for (uint8_t i = 0; i < state->config.filter_samples; ++i)
        state->filter[i] = baseline_sample;
    state->filter_sum = (uint32_t)baseline_sample * state->config.filter_samples;
    state->calibrated = true;
}

static double filtered_deviation(pc_state *state, uint16_t sample)
{
    const uint8_t index = state->filter_index;
    double difference;

    state->filter_sum -= state->filter[index];
    state->filter_sum += sample;
    state->filter[index] = sample;
    state->filter_index = (uint8_t)((index + 1u) % state->config.filter_samples);

    difference = (double)state->filter_sum / state->config.filter_samples - state->baseline;
    if (difference * difference <= 4.0 * state->variance)
        return 0.0;

    return difference < 0.0 ? -difference : difference;
}

static uint8_t note_velocity(pc_state *state, uint8_t intensity)
{
    const pc_config *config = &state->config;
    unsigned int span = config->max_velocity - config->min_velocity;
    unsigned int offset = intensity * span / 127u;

    if (config->humanize) {
        /* Jitter by up to one eighth of the configured velocity span. */
        unsigned int radius = (span + 7u) / 8u;
        unsigned int low = offset > radius ? offset - radius : 0;
        unsigned int high = clamp(offset + radius, 0, span);
        uint32_t random = state->rng;

        random ^= random << 13;
        random ^= random >> 17;
        random ^= random << 5;
        state->rng = random;
        offset = low + (unsigned int)(random % (high - low + 1u));
    }
    return (uint8_t)(config->min_velocity + offset);
}

static void update_pending_note(pc_state *state, double deviation)
{
    const pc_config *config = &state->config;
    uint16_t steps = (uint16_t)(deviation / config->step_size);
    int note = NO_NOTE;

    if (steps != 0)
        note = pc_scale_note(config->scale, config->root, config->range, steps - 1u);

    if (note != state->observed_note) {
        state->pending_note = note;
        state->observed_note = note;
    }
}

size_t pc_push_sample(pc_state *state, uint16_t sample, uint32_t t_ms,
                      pc_event out_events[], size_t max)
{
    const pc_config *config = &state->config;
    size_t count = 0;
    double deviation;
    double scaled_intensity;
    uint8_t intensity;

    if (!state->started) {
        state->started = true;
        state->start_ms = t_ms;
    }
    if (!state->calibrated) {
        if ((uint32_t)(t_ms - state->start_ms) < PC_CALIBRATION_MS) {
            collect_calibration(state, sample);
            return 0;
        }
        start_filter(state);
    }

    deviation = filtered_deviation(state, sample);
    update_pending_note(state, deviation);
    /* Full CC90 intensity corresponds to 12 steps of ADC deviation. */
    scaled_intensity = deviation * 127.0 / (12.0 * config->step_size);
    intensity = scaled_intensity < 127.0 ? (uint8_t)scaled_intensity : 127;

    if (count < max && state->active_note != NO_NOTE &&
        (uint32_t)(t_ms - state->active_since) >= config->hold_ms) {
        out_events[count++] = (pc_event){PC_NOTE_OFF, config->channel, (uint8_t)state->active_note, 64};
        state->active_note = NO_NOTE;
    }

    if (count < max && state->active_note == NO_NOTE && state->pending_note != NO_NOTE) {
        uint8_t note = (uint8_t)state->pending_note;
        if (!state->note_seen[note] ||
            (uint32_t)(t_ms - state->last_note_on[note]) >= config->min_repeat_ms) {
            state->pending_note = NO_NOTE;
            out_events[count++] = (pc_event){PC_NOTE_ON, config->channel, note, note_velocity(state, intensity)};
            state->active_note = note;
            state->active_since = t_ms;
            state->note_seen[note] = true;
            state->last_note_on[note] = t_ms;
        }
    }

    if (count < max && intensity != state->sent_intensity) {
        out_events[count++] = (pc_event){PC_CONTROL_CHANGE, config->channel, PC_INTENSITY_CC, intensity};
        state->sent_intensity = intensity;
    }

    return count;
}
