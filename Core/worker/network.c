#include "network.h"
#include <arpa/inet.h>
#include <errno.h>
#include <netdb.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <netinet/tcp.h>
#include <pthread.h>
#include <unistd.h>

static pthread_mutex_t send_mutex = PTHREAD_MUTEX_INITIALIZER;

static void enable_keepalive(int fd) {
  int yes = 1;
  setsockopt(fd, SOL_SOCKET, SO_KEEPALIVE, &yes, sizeof(yes));
#ifdef TCP_KEEPIDLE
  int idle = 10;
  setsockopt(fd, IPPROTO_TCP, TCP_KEEPIDLE, &idle, sizeof(idle));
#endif
#ifdef TCP_KEEPINTVL
  int intvl = 5;
  setsockopt(fd, IPPROTO_TCP, TCP_KEEPINTVL, &intvl, sizeof(intvl));
#endif
#ifdef TCP_KEEPCNT
  int cnt = 3;
  setsockopt(fd, IPPROTO_TCP, TCP_KEEPCNT, &cnt, sizeof(cnt));
#endif
}

int connect_to_coordinator(const char *host, int port) {
  int sock = -1;
  struct addrinfo hints, *res, *p;
  char port_str[16];

  memset(&hints, 0, sizeof(hints));
  hints.ai_family = AF_INET; // IPv4
  hints.ai_socktype = SOCK_STREAM;

  snprintf(port_str, sizeof(port_str), "%d", port);

  if (getaddrinfo(host, port_str, &hints, &res) != 0) {
    perror("getaddrinfo");
    return -1;
  }

  // Loop through all the results and connect to the first we can
  for (p = res; p != NULL; p = p->ai_next) {
    if ((sock = socket(p->ai_family, p->ai_socktype, p->ai_protocol)) == -1) {
      continue;
    }

    if (connect(sock, p->ai_addr, p->ai_addrlen) == -1) {
      close(sock);
      sock = -1;
      continue;
    }

    break; // Success
  }

  freeaddrinfo(res);

  // Enable TCP keepalive for cross-device reliability
  if (sock >= 0) {
    enable_keepalive(sock);
  }

  return sock;
}

void send_json_message(int fd, const char *json) {
  uint32_t len = htonl(strlen(json));
  pthread_mutex_lock(&send_mutex);
  ssize_t n = send(fd, &len, 4, 0);
  if (n != 4) {
    fprintf(stderr, "send_json_message: failed to send length header\n");
    pthread_mutex_unlock(&send_mutex);
    return;
  }
  size_t total = strlen(json);
  size_t sent = 0;
  while (sent < total) {
    n = send(fd, json + sent, total - sent, 0);
    if (n <= 0) {
      fprintf(stderr, "send_json_message: connection lost during send\n");
      break;
    }
    sent += n;
  }
  pthread_mutex_unlock(&send_mutex);
}

char *receive_json_message(int fd) {
  uint32_t len_net;
  ssize_t n = recv(fd, &len_net, 4, MSG_WAITALL);
  if (n != 4) {
    fprintf(stderr, "receive_json_message: header recv returned %zd (errno=%d: %s)\n",
            n, errno, strerror(errno));
    return NULL;
  }

  uint32_t len = ntohl(len_net);
  fprintf(stderr, "DEBUG: receive_json_message: expecting %u bytes\n", len);
  if (len > 65536) {
    fprintf(stderr, "receive_json_message: invalid length %u\n", len);
    return NULL; // Safety limit
  }

  char *buf = malloc(len + 1);
  ssize_t body_n = recv(fd, buf, len, MSG_WAITALL);
  if (body_n != (ssize_t)len) {
    fprintf(stderr, "receive_json_message: body recv returned %zd, expected %u (errno=%d: %s)\n",
            body_n, len, errno, strerror(errno));
    free(buf);
    return NULL;
  }

  buf[len] = '\0';
  fprintf(stderr, "DEBUG: received: %s\n", buf);
  return buf;
}