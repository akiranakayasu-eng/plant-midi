#include "plant_core.h"
#include "scales.h"

typedef struct {
    uint8_t count;
    uint8_t intervals[12];
} pc_scale;

static const pc_scale scales[PC_SCALE_COUNT] = {
    {7,  {0, 2, 4, 5, 7, 9, 11}},                  /* Major */
    {7,  {0, 2, 3, 5, 7, 8, 10}},                  /* Natural minor */
    {12, {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}}, /* Chromatic */
    {5,  {0, 2, 4, 7, 9}},                         /* Pentatonic major */
    {5,  {0, 3, 5, 7, 10}},                        /* Pentatonic minor */
    {7,  {0, 2, 4, 5, 7, 9, 10}},                  /* Mixolydian */
    {7,  {0, 2, 3, 5, 7, 9, 10}},                  /* Dorian */
    {6,  {0, 3, 5, 6, 7, 10}},                     /* Minor blues */
    {5,  {0, 2, 3, 7, 8}},                         /* Hirajoshi */
    {6,  {0, 2, 4, 6, 8, 10}},                     /* Whole tone */
    {7,  {0, 2, 4, 6, 7, 9, 11}},                  /* Lydian */
    {7,  {0, 1, 3, 5, 7, 8, 10}},                  /* Phrygian */
    {7,  {0, 2, 3, 5, 7, 8, 11}}                   /* Harmonic minor */
};

uint8_t pc_scale_note(uint8_t scale, uint8_t root, uint8_t range, uint16_t degree)
{
    const pc_scale *selected = &scales[scale];
    unsigned int limit = 127u - root;
    unsigned int octave;
    unsigned int index;
    unsigned int interval;

    if (range < limit)
        limit = range;

    octave = degree / selected->count;
    index = degree % selected->count;
    if (octave > limit / 12u) {
        octave = limit / 12u;
        index = selected->count - 1u;
    }

    interval = 12u * octave + selected->intervals[index];
    while (interval > limit) {
        --index;
        interval = 12u * octave + selected->intervals[index];
    }
    return (uint8_t)(root + interval);
}
