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
  created_at: string;
  updated_at: string;
  latest_health?: {
    status: ServiceStatus;
    response_time_ms: number;
    checked_at: string;
  };
  latest_deployment?: {
    version: string;
    status: string;
    started_at: string;
  };
}

export interface Deployment {
  id: string;
  service_id: string;
  service_name?: string;
  version: string;
  commit_sha: string;
  environment: string;
  status: 'running' | 'success' | 'failed';
  deployed_by?: string;
  started_at: string;
  ended_at?: string;
}

export interface HealthCheck {
  id: string;
  service_id: string;
  service_name?: string;
  checked_at: string;
  status: 'healthy' | 'warning' | 'down';
  response_time_ms?: number;
  status_code?: number;
  error_message?: string;
}

export interface OperationalEvent {
  id: string;
  service_id?: string;
  service_name?: string;
  type: 'DEPLOYMENT' | 'HEALTH_FAILURE' | 'HEALTH_RECOVERY' | 'SYSTEM';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface HealthSummary {
  systemStatus: 'healthy' | 'degraded' | 'critical' | 'unknown';
  summary: {
    total: number;
    healthy: number;
    warning: number;
    down: number;
    unknown: number;
  };
  recentChecks: HealthCheck[];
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

export interface User {
  id: string;
  email: string;
  role: string;
  account_type: 'personal' | 'team';
}

