CC ?= cc
CFLAGS ?= -O2
TEST_BINARY = test/test_core
TOUCH_BINARY = test/test_touch

.PHONY: test clean

test: $(TEST_BINARY) $(TOUCH_BINARY)
	./$(TEST_BINARY)
	./$(TOUCH_BINARY)

$(TEST_BINARY): plant_core.c plant_core.h scales.c scales.h test/test_core.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. plant_core.c scales.c test/test_core.c $(LDFLAGS) $(LDLIBS) -o $@

$(TOUCH_BINARY): touch_core.c touch_core.h plant_core.h scales.c scales.h plant_core.c test/test_touch.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. touch_core.c plant_core.c scales.c test/test_touch.c $(LDFLAGS) $(LDLIBS) -o $@

clean:
	rm -f $(TOUCH_BINARY)
	rm -f $(TEST_BINARY)
	rm -rf $(TEST_BINARY).dSYM
