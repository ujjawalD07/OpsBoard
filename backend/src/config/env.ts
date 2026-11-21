import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev-jwt-insecure-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  apiKeySecret: process.env.API_KEY_SECRET || 'dev-opsboard-ci-secret-token',
  teamInviteCode: process.env.TEAM_INVITE_CODE || 'opsboard-team-invite',
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/opsboard',
  worker: {
    defaultIntervalSeconds: parseInt(process.env.HEALTH_CHECK_DEFAULT_INTERVAL_SECONDS || '30', 10),
    timeoutMs: parseInt(process.env.HEALTH_CHECK_TIMEOUT_MS || '5000', 10),
    warningThresholdMs: parseInt(process.env.HEALTH_CHECK_WARNING_THRESHOLD_MS || '1000', 10),
  },
  k8s: {
    kubeconfigPath: process.env.KUBECONFIG_PATH || '',
  },
};

