/* plant_sim: feed plant samples through core/ and print or save MIDI events.
 * plant_sim: 植物信号を core/ に通し、MIDI イベントを表示・保存する。 */
#include "plant_core.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void usage(void)
{
    fputs("usage: plant_sim (--csv FILE | --seed N --seconds S) [--smf OUT.mid]\n"
          "  CSV: one 50 Hz sample (0-4095) per line. Output: 't_ms type ch d1 d2' per event.\n"
          "  CSV: 1 行 1 サンプル（50 Hz、0-4095）。出力: 1 行 1 イベント。\n", stderr);
}

static uint32_t lcg(uint32_t *s)
{
    *s = *s * 1664525u + 1013904223u;
    return *s >> 8;
}

/* Deterministic plant-like signal: slow drift + occasional bursts. */
static uint16_t synth(uint32_t *rng, uint32_t i, int *burst)
{
    if (*burst == 0 && lcg(rng) % 400 == 0)
        *burst = 50 + (int)(lcg(rng) % 100);
    int v = 2000 + (int)(lcg(rng) % 9) - 4;
    if (*burst > 0) {
        v += 300 + (int)((i * 7) % 200);
        (*burst)--;
    }
    return (uint16_t)v;
}

typedef struct { uint32_t t; uint8_t status, d1, d2; } smf_ev;

static void put_vlq(FILE *f, uint32_t v)
{
    uint8_t buf[5]; int n = 0;
    buf[n++] = v & 0x7f;
    while ((v >>= 7) != 0) buf[n++] = (uint8_t)((v & 0x7f) | 0x80);
    while (n--) fputc(buf[n], f);
}

static int write_smf(const char *path, const smf_ev *ev, size_t n)
{
    FILE *f = fopen(path, "wb");
    if (!f) return 1;
    /* 480 ticks per quarter, 120 BPM => 1 tick = 1.04167 ms; use 960 tpq => 1 tick = 1 ms. */
    static const uint8_t head[] = {'M','T','h','d',0,0,0,6,0,0,0,1,0x03,0xC0};
    fwrite(head, 1, sizeof head, f);
    long len_pos;
    fputs("MTrk", f);
    len_pos = ftell(f);
    fputc(0, f); fputc(0, f); fputc(0, f); fputc(0, f);
    long start = ftell(f);
    static const uint8_t tempo[] = {0x00,0xFF,0x51,0x03,0x07,0xA1,0x20}; /* 500000 us/qn */
    fwrite(tempo, 1, sizeof tempo, f);
    uint32_t last = 0;
    for (size_t i = 0; i < n; i++) {
        put_vlq(f, ev[i].t - last);
        last = ev[i].t;
        fputc(ev[i].status, f);
        fputc(ev[i].d1, f);
        if ((ev[i].status & 0xF0) != 0xC0) fputc(ev[i].d2, f);
    }
    static const uint8_t end[] = {0x00,0xFF,0x2F,0x00};
    fwrite(end, 1, sizeof end, f);
    long stop = ftell(f);
    uint32_t len = (uint32_t)(stop - start);
    fseek(f, len_pos, SEEK_SET);
    fputc((int)(len >> 24), f); fputc((int)(len >> 16 & 255), f);
    fputc((int)(len >> 8 & 255), f); fputc((int)(len & 255), f);
    return fclose(f) != 0;
}

int main(int argc, char **argv)
{
    const char *csv = NULL, *smf = NULL;
    uint32_t seed = 0, seconds = 0; int have_seed = 0;
    for (int i = 1; i < argc; i++) {
        if (!strcmp(argv[i], "--csv") && i + 1 < argc) csv = argv[++i];
        else if (!strcmp(argv[i], "--smf") && i + 1 < argc) smf = argv[++i];
        else if (!strcmp(argv[i], "--seed") && i + 1 < argc) { seed = (uint32_t)strtoul(argv[++i], NULL, 10); have_seed = 1; }
        else if (!strcmp(argv[i], "--seconds") && i + 1 < argc) seconds = (uint32_t)strtoul(argv[++i], NULL, 10);
        else { usage(); return 2; }
    }
    if ((csv == NULL) == (!have_seed || seconds == 0)) { usage(); return 2; }

    FILE *in = NULL;
    if (csv && !(in = fopen(csv, "r"))) { perror(csv); return 1; }

    pc_state st = pc_init(NULL);
    pc_event out[PC_MAX_EVENTS_PER_SAMPLE];
    smf_ev *evs = NULL; size_t nev = 0, cap = 0;
    uint32_t rng = seed, n = 0; int burst = 0;
    const uint32_t total = seconds * PC_SAMPLE_HZ;
    for (;;) {
        uint16_t s;
        if (in) {
            int v;
            if (fscanf(in, "%d", &v) != 1) break;
            if (v < 0) v = 0;
            if (v > 4095) v = 4095;
            s = (uint16_t)v;
        } else {
            if (n >= total) break;
            s = synth(&rng, n, &burst);
        }
        uint32_t t = n * (1000u / PC_SAMPLE_HZ);
        size_t k = pc_push_sample(&st, s, t, out, PC_MAX_EVENTS_PER_SAMPLE);
        for (size_t j = 0; j < k; j++) {
            const char *name = out[j].type == PC_NOTE_ON ? "NOTE_ON"
                             : out[j].type == PC_NOTE_OFF ? "NOTE_OFF" : "CC";
            printf("%u %s %u %u %u\n", t, name, out[j].channel, out[j].data1, out[j].data2);
            if (smf) {
                if (nev == cap) {
                    cap = cap ? cap * 2 : 256;
                    evs = realloc(evs, cap * sizeof *evs);
                    if (!evs) return 1;
                }
                evs[nev].t = t;
                evs[nev].status = (uint8_t)((out[j].type == PC_NOTE_ON ? 0x90
                                  : out[j].type == PC_NOTE_OFF ? 0x80 : 0xB0) | (out[j].channel - 1));
                evs[nev].d1 = out[j].data1; evs[nev].d2 = out[j].data2;
                nev++;
            }
        }
        n++;
    }
    if (in) fclose(in);
    if (smf && write_smf(smf, evs, nev)) { perror(smf); return 1; }
    free(evs);
    return 0;
}
