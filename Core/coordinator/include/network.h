#ifndef NETWORK_H
#define NETWORK_H

#include "coordinator.h"

/* Wire protocol: [4-byte big-endian length][JSON payload] */
#define RECV_BUFFER_SIZE (1024 * 64)   /* 64 KB max message */

void enable_tcp_keepalive(int fd);

#endif /* NETWORK_H */
