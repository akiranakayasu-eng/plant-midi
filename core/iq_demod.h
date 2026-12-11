#ifndef IQ_DEMOD_H
#define IQ_DEMOD_H

/* Fixed-frequency I/Q (lock-in) demodulator. Hardware-independent.
 * ADC samples are taken at exactly 4x the carrier frequency, so the reference
 * cos/sin sequences are (1,0,-1,0) and (0,1,0,-1): only adds and subtracts.
 * A Hann window over each frame (N samples, N a multiple of 4) rejects mains hum.
 * See docs/unified-device-v0.md. Not verified on hardware. */

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

enum { IQ_MAX_FRAME = 512 };

typedef struct {
    size_t frame_len;           /* N, multiple of 4, 4..IQ_MAX_FRAME */
    float window[IQ_MAX_FRAME]; /* Hann, peak 1.0 */
    float window_sum;           /* sum(window): converts sums to amplitude */
    size_t index;
    double acc_i, acc_q;
    uint16_t sample_min, sample_max;
} iq_state;

typedef struct {
    double i, q;      /* amplitude components in ADC counts (carrier phase 0 = cos) */
    double amplitude; /* sqrt(i^2 + q^2) */
    double phase;     /* atan2(q, i), radians */
    bool saturated;   /* some sample hit 0 or adc_max */
} iq_result;

/* frame_len is clamped to a multiple of 4 within range. */
iq_state iq_init(size_t frame_len);

/* Feed one ADC sample. Returns true and fills *out when a frame completes.
 * adc_max is the full-scale code (4095 for 12 bit). */
bool iq_push(iq_state *s, uint16_t sample, uint16_t adc_max, iq_result *out);

#endif
