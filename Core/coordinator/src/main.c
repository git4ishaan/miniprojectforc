/*
 * main.c
 * Technical Overviewer — Entry Point
 */

#include "../include/coordinator.h"
#include "../include/network.h"
#include <signal.h>

/* Raw debug — bypasses log_message mutex, unbuffered */
static void dbg(const char *msg) {
  write(STDERR_FILENO, msg, strlen(msg));
}

/* Thread argument for accept loops */
typedef struct {
  int server_fd;
  const char *name;
  void *(*handler)(void *);
} AcceptLoopArg;

static void *accept_loop(void *arg) {
  AcceptLoopArg *a = (AcceptLoopArg *)arg;
  int server_fd = a->server_fd;
  const char *name = a->name;
  void *(*handler)(void *) = a->handler;
  free(a);

  char buf[128];
  snprintf(buf, sizeof(buf), "[accept_loop] Started for %s (server_fd=%d)\n", name, server_fd);
  dbg(buf);

  while (1) {
    struct sockaddr_in client_addr;
    socklen_t addr_len = sizeof(client_addr);
    int client_fd =
        accept(server_fd, (struct sockaddr *)&client_addr, &addr_len);
    if (client_fd < 0) {
      snprintf(buf, sizeof(buf), "[accept_loop] accept() failed on %s: errno=%d\n", name, errno);
      dbg(buf);
      continue;
    }

    snprintf(buf, sizeof(buf), "[accept_loop] %s: accepted fd=%d\n", name, client_fd);
    dbg(buf);

    LOG_INFO("DEBUG: Accepted connection on server_fd %d, new client_fd %d",
             server_fd, client_fd);

    // Enable TCP keepalive for cross-device connection reliability
    enable_tcp_keepalive(client_fd);

    int *fd_ptr = malloc(sizeof(int));
    *fd_ptr = client_fd;

    pthread_t tid;
    int rc = pthread_create(&tid, NULL, handler, fd_ptr);
    if (rc != 0) {
      snprintf(buf, sizeof(buf), "[accept_loop] pthread_create FAILED for %s: rc=%d\n", name, rc);
      dbg(buf);
      close(client_fd);
      free(fd_ptr);
      continue;
    }
    pthread_detach(tid);

    snprintf(buf, sizeof(buf), "[accept_loop] %s: handler thread spawned for fd=%d\n", name, client_fd);
    dbg(buf);
  }
  return NULL;
}

int main(void) {
  /* Ignore SIGPIPE — prevents crash on broken pipe writes */
  signal(SIGPIPE, SIG_IGN);

  printf("[MAIN] Coordinator started. Single-port mode on port %d\n", ADMIN_PORT);
  fflush(stdout);

  // Log file init
  extern FILE *log_fp;
  log_fp = fopen(LOG_FILE, "a");

  int server_fd = create_tcp_server(ADMIN_PORT);

  if (server_fd < 0) {
    fprintf(stderr, "[FATAL] Failed to create server socket\n");
    return 1;
  }

  // Single accept loop — dispatch_connection routes admin vs worker
  AcceptLoopArg *arg = malloc(sizeof(AcceptLoopArg));
  arg->server_fd = server_fd;
  arg->name = "unified";
  arg->handler = dispatch_connection;
  pthread_t accept_thread;
  int rc = pthread_create(&accept_thread, NULL, accept_loop, arg);
  fprintf(stderr, "[MAIN] Accept thread create: %s\n", rc == 0 ? "OK" : "FAILED");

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