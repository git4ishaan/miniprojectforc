#include "heartbeat.h"
#include "network.h"
#include <stdio.h>
#include <unistd.h>


void *heartbeat_loop(void *arg) {
  WorkerState *state = (WorkerState *)arg;

  while (state->running) {
    char message[256];
    snprintf(message, sizeof(message),
             "{\"type\":\"HEARTBEAT\",\"status\":\"%s\",\"cpu_usage_percent\":"
             "10.0,\"memory_used_mb\":1024}",
             state->is_busy ? "busy" : "idle");

    send_json_message(state->socket_fd, message);
    sleep(10);
  }

  return NULL;
}