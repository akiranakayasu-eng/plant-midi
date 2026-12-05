CC ?= cc
CFLAGS ?= -O2
TEST_BINARY = test/test_core

.PHONY: test clean

test: $(TEST_BINARY)
	./$(TEST_BINARY)

$(TEST_BINARY): plant_core.c plant_core.h scales.c scales.h test/test_core.c
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -I. plant_core.c scales.c test/test_core.c $(LDFLAGS) $(LDLIBS) -o $@

clean:
	rm -f $(TEST_BINARY)
	rm -rf $(TEST_BINARY).dSYM
