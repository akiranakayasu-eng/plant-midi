#include "iq_demod.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#define CHECK(c) do { if (!(c)) { fprintf(stderr, "%s:%d: %s\n", __func__, __LINE__, #c); exit(1); } } while (0)
#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

enum { FC = 5000, FS = 4 * FC, N = 200 }; /* 10 ms frames at 20 kHz */

static iq_result run(double amp, double phase, double hum, double dc, double hum_f, int frames)
{
    iq_state s = iq_init(N);
    iq_result r = {0};
    long n = 0;
    for (int f = 0; f < frames; f++)
        for (int k = 0; k < N; k++, n++) {
            double t = (double)n / FS;
            double v = 2048 + dc + amp * cos(2 * M_PI * FC * t - phase) + hum * sin(2 * M_PI * hum_f * t + 0.7);
            iq_result tmp;
            if (iq_push(&s, (uint16_t)lround(v), 4095, &tmp)) r = tmp;
        }
    return r;
}

static void recovers_amplitude_and_phase(void)
{
    for (double ph = -3.0; ph <= 3.0; ph += 0.75) {
        iq_result r = run(300.0, ph, 0, 0, 50, 3);
        CHECK(fabs(r.amplitude - 300.0) < 3.0);
        CHECK(fabs(r.phase - ph) < 0.02);
        CHECK(!r.saturated);
    }
}

static void rejects_mains_hum_50_and_60(void)
{
    double fs_list[2] = {50.0, 60.0};
    for (int i = 0; i < 2; i++) {
        iq_result r = run(0.0, 0, 800.0, 0, fs_list[i], 5);
        CHECK(r.amplitude < 800.0 * 0.01); /* better than -40 dB, with a big hum */
    }
}

static void ignores_dc_offset(void)
{
    iq_result r = run(0.0, 0, 0, 500.0, 50, 3);
    CHECK(r.amplitude < 5.0);
}

static void flags_saturation(void)
{
    iq_result r = run(2300.0, 0, 0, 0, 50, 2);
    CHECK(r.saturated);
}

static void frame_length_is_multiple_of_four(void)
{
    iq_state s = iq_init(7);
    CHECK(s.frame_len == 4);
    s = iq_init(100000);
    CHECK(s.frame_len == IQ_MAX_FRAME);
}

int main(void)
{
    recovers_amplitude_and_phase();
    rejects_mains_hum_50_and_60();
    ignores_dc_offset();
    flags_saturation();
    frame_length_is_multiple_of_four();
    puts("5 iq tests passed");
    return 0;
}
