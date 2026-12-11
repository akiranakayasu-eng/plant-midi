#include "iq_demod.h"

#include <math.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

iq_state iq_init(size_t frame_len)
{
    iq_state s = {0};

    if (frame_len < 4) frame_len = 4;
    if (frame_len > IQ_MAX_FRAME) frame_len = IQ_MAX_FRAME;
    frame_len -= frame_len % 4;
    s.frame_len = frame_len;
    for (size_t k = 0; k < frame_len; k++) {
        s.window[k] = (float)(0.5 * (1.0 - cos(2.0 * M_PI * ((double)k + 0.5) / (double)frame_len)));
        s.window_sum += s.window[k];
    }
    s.sample_min = UINT16_MAX;
    return s;
}

bool iq_push(iq_state *s, uint16_t sample, uint16_t adc_max, iq_result *out)
{
    static const int8_t ref_i[4] = {1, 0, -1, 0};
    static const int8_t ref_q[4] = {0, 1, 0, -1};
    double w = (double)s->window[s->index] * (double)sample;
    size_t phase = s->index & 3u;

    s->acc_i += w * ref_i[phase];
    s->acc_q += w * ref_q[phase];
    if (sample < s->sample_min) s->sample_min = sample;
    if (sample > s->sample_max) s->sample_max = sample;
    if (++s->index < s->frame_len) return false;

    /* sum of w*cos over one carrier cycle pattern gives amplitude/2 per sample pair; scale by 2 / window_sum * 2 */
    double scale = 4.0 / (double)s->window_sum;
    out->i = s->acc_i * scale / 2.0;
    out->q = s->acc_q * scale / 2.0;
    out->amplitude = sqrt(out->i * out->i + out->q * out->q);
    out->phase = atan2(out->q, out->i);
    out->saturated = s->sample_min == 0 || s->sample_max >= adc_max;
    s->index = 0;
    s->acc_i = s->acc_q = 0.0;
    s->sample_min = UINT16_MAX;
    s->sample_max = 0;
    return true;
}
