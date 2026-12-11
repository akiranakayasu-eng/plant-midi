/* Pulls the core code into a link so libm/libgcc cost is counted. Not firmware. */
#include "iq_demod.h"
#include "plant_core.h"
#include "scales.h"
#include "touch_core.h"
#include "usb_midi.h"

int main(void)
{
    iq_state iq = iq_init(200);
    iq_result r;
    tc_state t = tc_init(0);
    pc_state p = pc_init(0);
    pc_event e[16];
    uint16_t smp[TC_PINS] = {0};
    uint8_t pkt[4];
    volatile uint32_t sink = 0;
    for (;;) {
        if (iq_push(&iq, (uint16_t)sink, 4095, &r)) sink += (uint32_t)r.amplitude;
        sink += tc_push_frame(&t, smp, sink, e, 16);
        sink += pc_push_sample(&p, (uint16_t)sink, sink, e, 16);
        sink += um_encode_event(e, 0, pkt);
    }
}
