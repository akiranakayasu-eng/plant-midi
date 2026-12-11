#include "touch_core.h"
#include "scales.h"

static int clampi(int v, int lo, int hi) { return v < lo ? lo : v > hi ? hi : v; }

tc_state tc_init(const tc_config *config)
{
    tc_config c = {.channel = 1, .velocity = 90, .on_delta = 200, .off_percent = 60,
                   .debounce = 3, .scale = 0, .root = 60};
    tc_state s = {0};

    if (config != NULL) c = *config;
    for (int i = 0; i < TC_PINS; i++) {
        if (config == NULL) c.note[i] = -1;
        c.note[i] = (int16_t)clampi(c.note[i], -1, 127);
    }
    c.channel = (uint8_t)clampi(c.channel, 1, 16);
    c.velocity = (uint8_t)clampi(c.velocity, 1, 127);
    c.on_delta = c.on_delta < 1 ? 1 : c.on_delta;
    c.off_percent = (uint8_t)clampi(c.off_percent, 10, 100);
    c.debounce = (uint8_t)clampi(c.debounce, 1, 20);
    c.scale = (uint8_t)clampi(c.scale, 0, PC_SCALE_COUNT - 1);
    c.root = (uint8_t)clampi(c.root, 0, 127);
    s.config = c;
    return s;
}

uint8_t tc_pin_note(const tc_config *c, uint8_t pin)
{
    if (c->note[pin] >= 0) return (uint8_t)c->note[pin];
    return pc_scale_note(c->scale, c->root, (uint8_t)(127 - c->root), pin);
}

size_t tc_push_frame(tc_state *s, const uint16_t samples[TC_PINS], uint32_t t_ms,
                     pc_event out[], size_t max)
{
    const tc_config *c = &s->config;
    size_t n = 0;

    if (!s->started) {
        s->started = true;
        s->start_ms = t_ms;
    }
    if (!s->calibrated) {
        s->calibration_samples++;
        for (int i = 0; i < TC_PINS; i++)
            s->baseline[i] += (samples[i] - s->baseline[i]) / s->calibration_samples;
        if ((uint32_t)(t_ms - s->start_ms) >= TC_CALIBRATION_MS) s->calibrated = true;
        return 0;
    }
    for (int i = 0; i < TC_PINS; i++) {
        double d = samples[i] - s->baseline[i];
        double off = c->on_delta * c->off_percent / 100.0;
        bool want = s->touched[i] ? d > off : d > c->on_delta;
        if (want == s->touched[i]) {
            s->streak[i] = 0;
            if (!s->touched[i]) s->baseline[i] += d / 64.0; /* drift tracking while idle */
        } else if (++s->streak[i] >= c->debounce) {
            s->touched[i] = want;
            s->streak[i] = 0;
            if (want) s->touched_since[i] = t_ms;
        }
        if (s->touched[i] && (uint32_t)(t_ms - s->touched_since[i]) >= TC_STUCK_MS) {
            s->baseline[i] = samples[i]; /* stuck touched (e.g. wet): re-baseline, release */
            s->touched[i] = false;
        }
    }
    for (int i = 0; i < TC_PINS && n < max; i++) {
        bool target = s->touched[i] && !c->mute;
        if (s->sent[i] && !target) {
            out[n++] = (pc_event){PC_NOTE_OFF, c->channel, s->sent_note[i], 64};
            s->sent[i] = false;
        } else if (!s->sent[i] && target) {
            s->sent_note[i] = tc_pin_note(c, (uint8_t)i);
            out[n++] = (pc_event){PC_NOTE_ON, c->channel, s->sent_note[i], c->velocity};
            s->sent[i] = true;
        }
    }
    return n;
}

uint16_t tc_sample_from_iq(const iq_result *r)
{
    double a = r->amplitude;
    if (!(a > 0.0)) return 0;
    if (a >= 65535.0) return 65535;
    return (uint16_t)(a + 0.5);
}

uint16_t tc_sample_from_iq_falling(const iq_result *r, uint16_t adc_max)
{
    uint16_t a = tc_sample_from_iq(r);
    return a >= adc_max ? 0 : (uint16_t)(adc_max - a);
}
