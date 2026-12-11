#include "usb_midi.h"

static uint8_t clamp7(uint8_t v) { return v > 127 ? 127 : v; }

size_t um_encode_event(const pc_event *e, uint8_t cable, uint8_t out[UM_PACKET_BYTES])
{
    uint8_t cin, status;
    uint8_t ch = e->channel < 1 ? 1 : (e->channel > 16 ? 16 : e->channel);
    switch (e->type) {
    case PC_NOTE_ON: cin = UM_CIN_NOTE_ON; status = 0x90; break;
    case PC_NOTE_OFF: cin = UM_CIN_NOTE_OFF; status = 0x80; break;
    default: cin = UM_CIN_CONTROL_CHANGE; status = 0xB0; break;
    }
    out[0] = (uint8_t)(((cable > 15 ? 15 : cable) << 4) | cin);
    out[1] = (uint8_t)(status | (ch - 1));
    out[2] = clamp7(e->data1);
    out[3] = clamp7(e->data2);
    return UM_PACKET_BYTES;
}

size_t um_encode_sysex(const uint8_t *d, size_t len, uint8_t cable, uint8_t *out, size_t max_packets)
{
    size_t n = 0, i = 0;
    uint8_t cab = (uint8_t)((cable > 15 ? 15 : cable) << 4);
    if (len < 2 || d[0] != 0xF0 || d[len - 1] != 0xF7) return 0;
    for (size_t k = 1; k + 1 < len; k++) if (d[k] >= 0x80) return 0;
    while (i < len) {
        size_t rem = len - i;
        if (n >= max_packets) return 0;
        uint8_t *p = out + n * UM_PACKET_BYTES;
        if (rem >= 3) {
            if (rem == 3) { /* ends exactly here: last byte is F7 */
                p[0] = cab | UM_CIN_SYSEX_END_3; p[1] = d[i]; p[2] = d[i + 1]; p[3] = d[i + 2];
                i += 3;
            } else {
                p[0] = cab | UM_CIN_SYSEX_START; p[1] = d[i]; p[2] = d[i + 1]; p[3] = d[i + 2];
                i += 3;
            }
        } else if (rem == 2) {
            p[0] = cab | UM_CIN_SYSEX_END_2; p[1] = d[i]; p[2] = d[i + 1]; p[3] = 0; i += 2;
        } else {
            p[0] = cab | UM_CIN_SYSEX_END_1; p[1] = d[i]; p[2] = 0; p[3] = 0; i += 1;
        }
        n++;
    }
    return n;
}

size_t um_decode_packet(const uint8_t p[UM_PACKET_BYTES], uint8_t *cable, uint8_t midi[3])
{
    static const uint8_t len_by_cin[16] = {0, 0, 2, 3, 3, 1, 2, 3, 3, 3, 3, 3, 2, 2, 3, 1};
    uint8_t cin = p[0] & 0x0F;
    size_t n = len_by_cin[cin];
    *cable = p[0] >> 4;
    for (size_t i = 0; i < 3; i++) midi[i] = i < n ? p[1 + i] : 0;
    return n;
}
