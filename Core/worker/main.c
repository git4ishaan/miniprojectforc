#include "executor.h"
#include "heartbeat.h"
#include "network.h"
#include "worker.h"
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>


int main(int argc, char *argv[]) {
  if (argc != 3) {
    fprintf(stderr, "Usage: %s <coordinator_ip> <port>\n", argv[0]);
    return 1;
  }

  WorkerState state;
  state.coordinator_host = argv[1];
  state.coordinator_port = atoi(argv[2]);
  state.is_busy = 0;
  state.running = 1;

  // Connect to coordinator
  state.socket_fd =
      connect_to_coordinator(state.coordinator_host, state.coordinator_port);
  if (state.socket_fd < 0) {
    fprintf(stderr, "Failed to connect to coordinator\n");
    return 1;
  }

  printf("Connected to coordinator at %s:%d\n", state.coordinator_host,
         state.coordinator_port);

  // Send registration
  send_registration(&state);

  // Wait for REGISTER_ACK before starting heartbeat
  printf("Waiting for REGISTER_ACK...\n");
  char *ack_msg = receive_json_message(state.socket_fd);
  if (ack_msg == NULL) {
    fprintf(stderr, "Connection lost while waiting for REGISTER_ACK\n");
    close(state.socket_fd);
    return 1;
  }
  printf("Received: %s\n", ack_msg);
  handle_message(&state, ack_msg);
  free(ack_msg);

  // Start heartbeat thread AFTER successful registration
  pthread_t heartbeat_thread;
  pthread_create(&heartbeat_thread, NULL, heartbeat_loop, &state);
  printf("Worker registered successfully. Waiting for tasks...\n");

  // Main loop: receive tasks
  while (state.running) {
    char *message = receive_json_message(state.socket_fd);
    if (message == NULL) {
      fprintf(stderr, "Connection lost\n");
      break;
    }

    handle_message(&state, message);
    free(message);
  }

  state.running = 0;
  // Cancel heartbeat thread or allow it to exit if it checks running flag
  // (It does check running flag but might be sleeping, so pthread_cancel/join
  // might be needed or just let it die with process)
  pthread_cancel(heartbeat_thread);
  pthread_join(heartbeat_thread, NULL);
  close(state.socket_fd);
  return 0;
}