CC = gcc
CFLAGS = -Wall -Wextra -pthread
LDFLAGS = -lcjson -lpthread

SRCS = main.c worker.c executor.c heartbeat.c network.c
OBJS = $(SRCS:.c=.o)
TARGET = worker

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(OBJS) $(LDFLAGS) -o $@

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(OBJS) $(TARGET)

.PHONY: all clean
