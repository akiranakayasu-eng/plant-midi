CC ?= cc
SIMBIN = sim/plant_sim

.PHONY: sim sim-test sim-golden clean-sim

sim: $(SIMBIN)

$(SIMBIN): sim/plant_sim.c core/plant_core.c core/scales.c core/plant_core.h
	$(CC) $(CFLAGS) -std=c99 -Wall -Wextra -Icore sim/plant_sim.c core/plant_core.c core/scales.c -o $@

sim-test: $(SIMBIN)
	@for n in plant150 idle150 saturate150; do \
	  ./$(SIMBIN) --csv sim/data/$$n.csv > sim/data/$$n.out.tmp || exit 1; \
	  diff -u sim/data/$$n.expected sim/data/$$n.out.tmp || exit 1; rm sim/data/$$n.out.tmp; \
	done
	@./$(SIMBIN) --seed 1 --seconds 150 --smf /tmp/plant_sim_test.mid > sim/data/seed1.out.tmp && diff -u sim/data/seed1.expected sim/data/seed1.out.tmp && rm sim/data/seed1.out.tmp
	@head -c 4 /tmp/plant_sim_test.mid | grep -q MThd && echo "sim-test: ok"

sim-golden: $(SIMBIN)
	for n in plant150 idle150 saturate150; do ./$(SIMBIN) --csv sim/data/$$n.csv > sim/data/$$n.expected; done
	./$(SIMBIN) --seed 1 --seconds 150 > sim/data/seed1.expected

clean-sim:
	rm -f $(SIMBIN)
