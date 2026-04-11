#ifndef EXECUTOR_H
#define EXECUTOR_H
#include "worker.h"
#include <cjson/cJSON.h>

void execute_task(WorkerState *state, cJSON *task_json);

#endif
