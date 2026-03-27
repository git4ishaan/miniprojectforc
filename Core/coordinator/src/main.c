/*
 * main.c
 * Technical Overviewer — Entry Point
 */

#include "../include/coordinator.h"

/* Thread argument for accept loops */
typedef struct {
  int server_fd;
  void *(*handler)(void *);
} AcceptLoopArg;

static void *accept_loop(void *arg) {
  AcceptLoopArg *a = (AcceptLoopArg *)arg;
  int server_fd = a->server_fd;
  void *(*handler)(void *) = a->handler;
  free(a);

  while (1) {
    struct sockaddr_in client_addr;
    socklen_t addr_len = sizeof(client_addr);
    int client_fd =
        accept(server_fd, (struct sockaddr *)&client_addr, &addr_len);
    if (client_fd < 0)
      continue;

    LOG_INFO("DEBUG: Accepted connection on server_fd %d, new client_fd %d",
             server_fd, client_fd);

    int *fd_ptr = malloc(sizeof(int));
    *fd_ptr = client_fd;

    pthread_t tid;
    pthread_create(&tid, NULL, handler, fd_ptr);
    pthread_detach(tid);
  }
  return NULL;
}

int main(void) {
  printf("[MAIN] Coordinator started. Entering main loop...\n");
  // Log file init
  extern FILE *log_fp;
  log_fp = fopen(LOG_FILE, "a");

  int admin_fd = create_tcp_server(ADMIN_PORT);
  int worker_fd = create_tcp_server(WORKER_PORT);

  // Start network threads
  AcceptLoopArg *admin_arg = malloc(sizeof(AcceptLoopArg));
  admin_arg->server_fd = admin_fd;
  admin_arg->handler = handle_admin_connection;
  pthread_t admin_thread;
  pthread_create(&admin_thread, NULL, accept_loop, admin_arg);

  AcceptLoopArg *worker_arg = malloc(sizeof(AcceptLoopArg));
  worker_arg->server_fd = worker_fd;
  worker_arg->handler = handle_worker_connection;
  pthread_t worker_thread;
  pthread_create(&worker_thread, NULL, accept_loop, worker_arg);

  // MAIN COORDINATION LOOP
  while (1) {
    // Process task assignments every 100ms
    process_task_assignments();

    // Check worker health
    check_worker_health();

    // Small sleep to prevent busy-wait
    usleep(100000); // 100ms
  }

  return 0;
}