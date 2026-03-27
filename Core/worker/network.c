#include "network.h"
#include <arpa/inet.h>
#include <netdb.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>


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
  return sock;
}

void send_json_message(int fd, const char *json) {
  uint32_t len = htonl(strlen(json));
  send(fd, &len, 4, 0);
  send(fd, json, strlen(json), 0);
}

char *receive_json_message(int fd) {
  uint32_t len_net;
  if (recv(fd, &len_net, 4, MSG_WAITALL) != 4)
    return NULL;

  uint32_t len = ntohl(len_net);
  if (len > 65536)
    return NULL; // Safety limit

  char *buf = malloc(len + 1);
  if (recv(fd, buf, len, MSG_WAITALL) != len) {
    free(buf);
    return NULL;
  }

  buf[len] = '\0';
  return buf;
}