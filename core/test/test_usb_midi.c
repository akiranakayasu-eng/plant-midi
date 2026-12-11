#include "usb_midi.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHECK(c) do { if (!(c)) { fprintf(stderr, "%s:%d: %s\n", __func__, __LINE__, #c); exit(1); } } while (0)

static void channel_events(void)
{
    uint8_t p[4];
    pc_event on = { PC_NOTE_ON, 1, 60, 100 };
    um_encode_event(&on, 0, p);
    CHECK(p[0] == 0x09 && p[1] == 0x90 && p[2] == 60 && p[3] == 100);
    pc_event off = { PC_NOTE_OFF, 16, 61, 0 };
    um_encode_event(&off, 3, p);
    CHECK(p[0] == 0x38 && p[1] == 0x8F && p[2] == 61);
    pc_event cc = { PC_CONTROL_CHANGE, 2, 102, 200 };
    um_encode_event(&cc, 20, p);   /* cable clamped to 15, data clamped to 127 */
    CHECK(p[0] == 0xFB && p[1] == 0xB1 && p[2] == 102 && p[3] == 127);
}

static void sysex_lengths(void)
{
    uint8_t out[32], cable, m[3];
    /* 2 bytes: F0 F7 -> one packet, CIN 6 */
    uint8_t a[] = { 0xF0, 0xF7 };
    CHECK(um_encode_sysex(a, 2, 1, out, 8) == 1);
    CHECK(out[0] == 0x16 && out[1] == 0xF0 && out[2] == 0xF7);
    /* 3 bytes: F0 01 F7 -> CIN 7 */
    uint8_t b[] = { 0xF0, 0x01, 0xF7 };
    CHECK(um_encode_sysex(b, 3, 0, out, 8) == 1);
    CHECK(out[0] == 0x07 && out[3] == 0xF7);
    /* 4 bytes: F0 01 02 F7 -> CIN 4 then CIN 5 */
    uint8_t c[] = { 0xF0, 0x01, 0x02, 0xF7 };
    CHECK(um_encode_sysex(c, 4, 0, out, 8) == 2);
    CHECK(out[0] == 0x04 && out[4] == 0x05 && out[5] == 0xF7);
    /* 7 bytes: 4,4,5 */
    uint8_t d[] = { 0xF0, 1, 2, 3, 4, 5, 0xF7 };
    CHECK(um_encode_sysex(d, 7, 0, out, 8) == 3);
    CHECK(out[0] == 0x04 && out[4] == 0x04 && out[8] == 0x05 && out[9] == 0xF7);
    /* round trip */
    uint8_t got[16]; size_t g = 0;
    for (size_t k = 0; k < 3; k++) {
        size_t n = um_decode_packet(out + 4 * k, &cable, m);
        for (size_t i = 0; i < n; i++) got[g++] = m[i];
    }
    CHECK(g == 7 && memcmp(got, d, 7) == 0);
}

static void sysex_rejects_bad_input(void)
{
    uint8_t out[16];
    uint8_t noframe[] = { 0x01, 0x02 };
    CHECK(um_encode_sysex(noframe, 2, 0, out, 4) == 0);
    uint8_t high[] = { 0xF0, 0x90, 0xF7 };
    CHECK(um_encode_sysex(high, 3, 0, out, 4) == 0);
    uint8_t big[] = { 0xF0, 1, 2, 3, 4, 5, 6, 7, 8, 0xF7 };
    CHECK(um_encode_sysex(big, 10, 0, out, 2) == 0);   /* needs 4 packets */
    CHECK(um_encode_sysex(big, 1, 0, out, 4) == 0);
}

static void decode_events(void)
{
    uint8_t cable, m[3];
    uint8_t p[] = { 0x2B, 0xB0, 7, 100 };
    CHECK(um_decode_packet(p, &cable, m) == 3 && cable == 2 && m[0] == 0xB0 && m[2] == 100);
    uint8_t pc[] = { 0x0C, 0xC0, 5, 0 };   /* program change: 2 bytes */
    CHECK(um_decode_packet(pc, &cable, m) == 2 && m[1] == 5);
    uint8_t reserved[] = { 0x00, 1, 2, 3 };
    CHECK(um_decode_packet(reserved, &cable, m) == 0);
}

int main(void)
{
    channel_events();
    sysex_lengths();
    sysex_rejects_bad_input();
    decode_events();
    puts("4 usb_midi tests passed");
    return 0;
}
