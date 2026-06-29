BINARY = vcam-writer
SRC = vcam-writer.c
CFLAGS = -Wall -O2

all: $(BINARY)

$(BINARY): $(SRC)
	$(CC) $(CFLAGS) -o $@ $<

clean:
	rm -f $(BINARY)

.PHONY: all clean
