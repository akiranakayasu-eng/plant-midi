CC ?= cc
CFLAGS ?= -O2
TEST_BINARY = test/test_core
TOUCH_BINARY = test/test_touch
IQ_BINARY = test/test_iq

.PHONY: test clean

test: $(TEST_BINARY) $(TOUCH_BINARY) $(IQ_BINARY)
	./$(TEST_BINARY)
	./$(TOUCH_BINARY)
	./$(IQ_BINARY)

$(TEST_BINARY): plant_core.c plant_core.h scales.c scales.h test/test_core.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. plant_core.c scales.c test/test_core.c $(LDFLAGS) $(LDLIBS) -o $@

$(TOUCH_BINARY): touch_core.c touch_core.h iq_demod.c iq_demod.h plant_core.h scales.c scales.h plant_core.c test/test_touch.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. touch_core.c iq_demod.c plant_core.c scales.c test/test_touch.c $(LDFLAGS) $(LDLIBS) -lm -o $@

$(IQ_BINARY): iq_demod.c iq_demod.h test/test_iq.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. iq_demod.c test/test_iq.c $(LDFLAGS) $(LDLIBS) -lm -o $@

clean:
	rm -f $(IQ_BINARY)
	rm -f $(TOUCH_BINARY)
	rm -f $(TEST_BINARY)
	rm -rf $(TEST_BINARY).dSYM
