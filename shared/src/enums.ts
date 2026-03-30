export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type IncidentStatus = 'open' | 'monitoring' | 'resolved' | 'closed';

export type TaskStatus = 'new' | 'assigned' | 'in_progress' | 'blocked' | 'completed';

export type CommunicationStatus = 'not_started' | 'sent' | 'acknowledged' | 'failed';

export type Channel = 'phone' | 'email' | 'sms' | 'chat';

export type RecipientType = 'traveller' | 'client';

export type MessageRecipientType = 'agent' | 'group';

export type AuditAction =
  | 'incident_created'
  | 'incident_updated'
  | 'task_created'
  | 'task_assigned'
  | 'task_status_changed'
  | 'agent_assigned'
  | 'communication_created'
  | 'communication_status_changed'
  | 'group_assigned';
