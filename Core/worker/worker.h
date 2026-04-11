#ifndef WORKER_H
#define WORKER_H

typedef struct {
  char *coordinator_host;
  int coordinator_port;
  int socket_fd;
  int is_busy;
  int running;
} WorkerState;

void send_registration(WorkerState *state);
void handle_message(WorkerState *state, const char *json_str);

#endif
