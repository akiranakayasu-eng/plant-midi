#ifndef USB_MIDI_H
#define USB_MIDI_H

/* USB MIDI 1.0 event packets (USB-MIDI class spec 1.0, section 4): 4 bytes each,
 * byte 0 = cable number << 4 | code index number (CIN), bytes 1-3 = MIDI bytes.
 * Hardware-independent. Not verified on hardware or against the spec text
 * (the CIN table below is from memory of the spec; checked by a separate review). */

#include "plant_core.h" /* pc_event */
#include <stddef.h>
#include <stdint.h>

enum {
    UM_PACKET_BYTES = 4,
    UM_MAX_CABLES = 16,
    UM_CIN_SYSEX_START = 0x4,   /* SysEx starts or continues, 3 bytes */
    UM_CIN_SYSEX_END_1 = 0x5,   /* SysEx ends with 1 byte */
    UM_CIN_SYSEX_END_2 = 0x6,   /* SysEx ends with 2 bytes */
    UM_CIN_SYSEX_END_3 = 0x7,   /* SysEx ends with 3 bytes */
    UM_CIN_NOTE_OFF = 0x8,
    UM_CIN_NOTE_ON = 0x9,
    UM_CIN_CONTROL_CHANGE = 0xB
};

/* Encodes one channel event into out[4]. cable is clamped to 0..15, channel to 1..16,
 * data bytes to 0..127. Returns UM_PACKET_BYTES. */
size_t um_encode_event(const pc_event *event, uint8_t cable, uint8_t out[UM_PACKET_BYTES]);

/* Encodes a SysEx message (F0 ... F7 included in `data`, len >= 2) into packets.
 * Writes at most max_packets packets (4 bytes each) and returns the number written,
 * or 0 if it does not fit, is not framed by F0/F7, or contains a byte >= 0x80 inside. */
size_t um_encode_sysex(const uint8_t *data, size_t len, uint8_t cable,
                       uint8_t *out, size_t max_packets);

/* Decodes a received 4-byte packet for a channel event or a SysEx fragment.
 * Returns the number of valid MIDI bytes (0-3) in midi[], and the cable in *cable. */
size_t um_decode_packet(const uint8_t packet[UM_PACKET_BYTES], uint8_t *cable, uint8_t midi[3]);

#endif
