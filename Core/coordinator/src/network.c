#include <stdint.h>
#include "../include/coordinator.h"
#include "../include/network.h"

int create_tcp_server(int port) {
    int server_fd;
    struct sockaddr_in addr;
    int opt = 1;
    server_fd = socket(AF_INET, SOCK_STREAM, 0);
    if (server_fd < 0) { perror("socket"); return -1; }
    setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
    memset(&addr, 0, sizeof(addr));
    addr.sin_family      = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port        = htons(port);
    if (bind(server_fd, (struct sockaddr *)&addr, sizeof(addr)) < 0) {
        perror("bind"); close(server_fd); return -1;
    }
    if (listen(server_fd, 10) < 0) {
        perror("listen"); close(server_fd); return -1;
    }
    LOG_INFO("TCP server listening on port %d (fd=%d)", port, server_fd);
    return server_fd;
}

int send_message(int sockfd, const char *json_str) {
    if (!json_str || sockfd < 0) return -1;
    uint32_t len     = strlen(json_str);
    uint32_t net_len = htonl(len);
    if (send(sockfd, &net_len, 4, MSG_NOSIGNAL) != 4) {
        LOG_ERROR("send_message: failed to send length header (fd=%d)", sockfd);
        return -1;
    }
    ssize_t sent = 0;
    while ((size_t)sent < len) {
        ssize_t n = send(sockfd, json_str + sent, len - sent, MSG_NOSIGNAL);
        if (n <= 0) { LOG_ERROR("send_message: connection lost (fd=%d)", sockfd); return -1; }
        sent += n;
    }
    return 0;
}

char *recv_message(int sockfd) {
    uint32_t net_len;
    ssize_t n = recv(sockfd, &net_len, 4, MSG_WAITALL);
    if (n <= 0) return NULL;
    uint32_t len = ntohl(net_len);
    if (len == 0 || len > RECV_BUFFER_SIZE) {
        LOG_ERROR("recv_message: invalid length %u (fd=%d)", len, sockfd);
        return NULL;
    }
    char *buf = malloc(len + 1);
    if (!buf) { perror("malloc"); return NULL; }
    size_t received = 0;
    while (received < len) {
        n = recv(sockfd, buf + received, len - received, 0);
        if (n <= 0) { free(buf); return NULL; }
        received += n;
    }
    buf[len] = '\0';
    return buf;
}

void generate_passkey(char *out, int len) {
    static const char hex[] = "0123456789abcdef";
    srand((unsigned int)(time(NULL) ^ (uintptr_t)out));
    for (int i = 0; i < len; i++) out[i] = hex[rand() % 16];
    out[len] = '\0';
}
