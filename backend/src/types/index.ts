export type UserRole = 'admin' | 'developer' | 'operator';

export interface User {
  id: string;
  email: string;
  password_hash?: string;
  role: UserRole;
  api_key?: string;
  created_at: Date;
  updated_at: Date;
}

export type ServiceStatus = 'healthy' | 'warning' | 'down' | 'unknown';

export interface Service {
  id: string;
  name: string;
  description?: string;
  environment: string;
  health_url: string;
  repository?: string;
  status: ServiceStatus;
  check_interval_seconds: number;
  created_at: Date;
  updated_at: Date;
}

export type DeploymentStatus = 'running' | 'success' | 'failed';

export interface Deployment {
  id: string;
  service_id: string;
  version: string;
  commit_sha: string;
  environment: string;
  status: DeploymentStatus;
  deployed_by?: string;
  started_at: Date;
  ended_at?: Date;
}

export type HealthCheckStatus = 'healthy' | 'warning' | 'down';

export interface HealthCheck {
  id: string;
  service_id: string;
  checked_at: Date;
  status: HealthCheckStatus;
  response_time_ms?: number;
  status_code?: number;
  error_message?: string;
}

export type EventType = 'DEPLOYMENT' | 'HEALTH_FAILURE' | 'HEALTH_RECOVERY' | 'SYSTEM';
export type EventSeverity = 'info' | 'warning' | 'critical';

export interface OperationalEvent {
  id: string;
  service_id?: string;
  type: EventType;
  severity: EventSeverity;
  message: string;
  metadata?: Record<string, unknown>;
  created_at: Date;
}

export interface K8sOverview {
  reachable: boolean;
  clusterName?: string;
  nodesCount: number;
  podsCount: number;
  deploymentsCount: number;
  unhealthyPodsCount: number;
  pods: Array<{
    name: string;
    namespace: string;
    status: string;
    restarts: number;
    age: string;
  }>;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

