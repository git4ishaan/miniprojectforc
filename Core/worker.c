#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include "network_utils.h"

int socket_fd;
int running = 1;
int is_busy = 0;

void* heartbeat_thread(void *arg) {
    (void)arg;
    while (running) {
        cJSON *json = cJSON_CreateObject();
        cJSON_AddStringToObject(json, "type", "HEARTBEAT");
        cJSON_AddStringToObject(json, "status", is_busy ? "busy" : "idle");
        
        char *str = cJSON_PrintUnformatted(json);
        send_json_message(socket_fd, str);
        free(str);
        cJSON_Delete(json);
        
        sleep(10);
    }
    return NULL;
}

void execute_task(cJSON *json) {
    cJSON *task_id_obj = cJSON_GetObjectItem(json, "task_id");
    cJSON *file_path_obj = cJSON_GetObjectItem(json, "file_path");
    
    if (!task_id_obj || !file_path_obj) return;
    
    char *task_id = task_id_obj->valuestring;
    char *file_path = file_path_obj->valuestring;
    
    printf("Executing task %s: %s\n", task_id, file_path);
    is_busy = 1;

    // Simulate execution or run actual command
    // In PRD: "timeout %d python3 %s > %s 2>&1"
    // For demo: just python3 or cat if not py
    
    char command[1024];
    // Security risk in real app, but per PRD for demo:
    snprintf(command, sizeof(command), "python3 %s > %s_output.txt 2>&1", file_path, task_id);
    
    int ret = system(command);
    
    is_busy = 0;
    printf("Task %s completed with code %d\n", task_id, ret);
    
    // Send result
    cJSON *res = cJSON_CreateObject();
    cJSON_AddStringToObject(res, "type", "TASK_RESULT");
    cJSON_AddStringToObject(res, "task_id", task_id);
    cJSON_AddStringToObject(res, "status", ret == 0 ? "completed" : "failed");
    
    char *res_str = cJSON_PrintUnformatted(res);
    send_json_message(socket_fd, res_str);
    free(res_str);
    cJSON_Delete(res);
}

int main(int argc, char *argv[]) {
    if (argc < 3) {
        fprintf(stderr, "Usage: %s <coordinator_ip> <port>\n", argv[0]);
        return 1;
    }

    char *ip = argv[1];
    int port = atoi(argv[2]);

    socket_fd = socket(AF_INET, SOCK_STREAM, 0);
    if (socket_fd < 0) {
        perror("Socket creation failed");
        return 1;
    }

    struct sockaddr_in server_addr;
    server_addr.sin_family = AF_INET;
    server_addr.sin_port = htons(port);
    inet_pton(AF_INET, ip, &server_addr.sin_addr);

    if (connect(socket_fd, (struct sockaddr*)&server_addr, sizeof(server_addr)) < 0) {
        perror("Connect failed");
        return 1;
    }

    printf("Connected to coordinator at %s:%d\n", ip, port);

    // Register
    cJSON *reg = cJSON_CreateObject();
    cJSON_AddStringToObject(reg, "type", "REGISTER");
    char hostname[128];
    gethostname(hostname, sizeof(hostname));
    cJSON_AddStringToObject(reg, "hostname", hostname);
    
    char *reg_str = cJSON_PrintUnformatted(reg);
    send_json_message(socket_fd, reg_str);
    free(reg_str);
    cJSON_Delete(reg);

    // Start Heartbeat
    pthread_t hb_thread_id;
    pthread_create(&hb_thread_id, NULL, heartbeat_thread, NULL);

    // Main loop
    while (running) {
        char *msg = receive_json_message(socket_fd);
        if (!msg) {
            printf("Connection lost.\n");
            break;
        }
        
        cJSON *json = cJSON_Parse(msg);
        if (json) {
            cJSON *type = cJSON_GetObjectItem(json, "type");
            if (type && strcmp(type->valuestring, "TASK_ASSIGNMENT") == 0) {
                execute_task(json);
            }
            cJSON_Delete(json);
        }
        free(msg);
    }

    close(socket_fd);
    return 0;
}
