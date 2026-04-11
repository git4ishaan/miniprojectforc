#ifndef NETWORK_H
#define NETWORK_H

int connect_to_coordinator(const char *host, int port);
void send_json_message(int fd, const char *json);
char *receive_json_message(int fd);

#endif
