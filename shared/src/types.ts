import type {
  Severity,
  IncidentStatus,
  TaskStatus,
  CommunicationStatus,
  Channel,
  RecipientType,
  AuditAction,
  MessageRecipientType,
} from './enums.js';

export interface Incident {
  id: string;
  title: string;
  status: IncidentStatus;
  severity: Severity;
  region: string;
  incidentManagerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentGroup {
  id: string;
  name: string;
  isReusable: boolean;
  incidentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Agent {
  id: string;
  displayName: string;
  email: string;
  cognitoSub: string;
}

export interface Task {
  id: string;
  incidentId: string;
  groupId: string;
  agentId?: string;
  title: string;
  description?: string;
  priority: Severity;
  status: TaskStatus;
  dueTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Communication {
  id: string;
  incidentId: string;
  taskId?: string;
  recipientType: RecipientType;
  recipientId: string;
  channel: Channel;
  status: CommunicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  incidentId: string;
  action: AuditAction;
  actorId: string;
  actorName: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface IncidentSource {
  id: string;
  incidentId: string;
  sourceName: string;
  sourceUrl: string;
  aiSummary: string;
  createdAt: string;
}

export interface AgentPerformance {
  agentId: string;
  displayName: string;
  totalAssigned: number;
  totalCompleted: number;
  completionRate: number;
  avgCompletionTime: number;
  overdueCount: number;
}

export interface GroupPerformance {
  groupId: string;
  groupName: string;
  totalAssigned: number;
  totalCompleted: number;
  completionRate: number;
  avgCompletionTime: number;
  overdueCount: number;
}

export interface AgentWorkload {
  agentId: string;
  displayName: string;
  activeTasks: number;
}

export interface GroupWorkload {
  groupId: string;
  groupName: string;
  activeTasks: number;
}

export interface InternalMessage {
  id: string;
  incidentId: string;
  senderId: string;
  senderName: string;
  recipientType: MessageRecipientType;
  recipientId: string;
  body: string;
  createdAt: string;
}

export type {
  Severity,
  IncidentStatus,
  TaskStatus,
  CommunicationStatus,
  Channel,
  RecipientType,
  AuditAction,
  MessageRecipientType,
} from './enums.js';
