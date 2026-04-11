# Makefile — Technical Overviewer Node
# Build: make
# Clean: make clean
# Run:   ./coordinator

CC      = gcc
CFLAGS  = -Wall -Wextra -pthread -g
LDFLAGS = -pthread -lcjson
TARGET  = coordinator

SRC_DIR = src
INC_DIR = include

SRCS = $(SRC_DIR)/main.c          \
       $(SRC_DIR)/coordinator.c   \
       $(SRC_DIR)/network.c       \
       $(SRC_DIR)/queue.c         \
       $(SRC_DIR)/worker_registry.c \
       $(SRC_DIR)/task_assignment.c

OBJS = $(SRCS:.c=.o)

# ── Targets ──────────────────────────────────────────────────────────────

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDFLAGS)
	@echo ""
	@echo "  ✓ Built: ./$(TARGET)"
	@echo "  Run:    ./$(TARGET)"
	@echo ""

$(SRC_DIR)/%.o: $(SRC_DIR)/%.c
	$(CC) $(CFLAGS) -I$(INC_DIR) -c $< -o $@

clean:
	rm -f $(SRC_DIR)/*.o $(TARGET) coordinator.log

# Install cJSON if missing (WSL2/Ubuntu)
deps:
	sudo apt update && sudo apt install -y libcjson-dev

.PHONY: all clean deps