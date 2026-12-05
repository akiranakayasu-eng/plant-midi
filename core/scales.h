#ifndef PC_SCALES_H
#define PC_SCALES_H

#include <stdint.h>

/* Map a degree to the root or a higher pitch, limited to the configured range. */
uint8_t pc_scale_note(uint8_t scale, uint8_t root, uint8_t range, uint16_t degree);

#endif
