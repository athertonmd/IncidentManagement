import React, { useMemo } from 'react';
import { ApiProvider } from './ApiContext.js';
import { useApiFetch } from '../hooks/useApiFetch.js';
import { createIncidentsApi } from '../api/incidents.js';
import { createTasksApi } from '../api/tasks.js';
import { createCommunicationsApi } from '../api/communications.js';
import { createAuditApi } from '../api/audit.js';
import { createGroupsApi } from '../api/groups.js';
import { createSourcesApi } from '../api/sources.js';
import { createMetricsApi } from '../api/metrics.js';
import { createAgentTasksApi } from '../api/agentTasks.js';
import { createMessagesApi } from '../api/messages.js';

export function RealApiProvider({ children }: { children: React.ReactNode }) {
  const apiFetch = useApiFetch();

  const apis = useMemo(() => ({
    incidentsApi: createIncidentsApi(apiFetch),
    tasksApi: createTasksApi(apiFetch),
    communicationsApi: createCommunicationsApi(apiFetch),
    auditApi: createAuditApi(apiFetch),
    groupsApi: createGroupsApi(apiFetch),
    sourcesApi: createSourcesApi(apiFetch),
    metricsApi: createMetricsApi(apiFetch),
    agentTasksApi: createAgentTasksApi(apiFetch),
    messagesApi: createMessagesApi(apiFetch),
  }), [apiFetch]);

  return <ApiProvider apis={apis}>{children}</ApiProvider>;
}
