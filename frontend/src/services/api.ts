import axios from 'axios';
import {
  Service,
  Deployment,
  HealthSummary,
  OperationalEvent,
  K8sOverview,
  User,
} from '../types/index';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

// Intercept requests and attach JWT bearer token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('opsboard_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// API helper functions
export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await api.post<{ success: boolean; data: { user: User; token: string } }>('/auth/login', credentials);
    return res.data.data;
  },
  register: async (credentials: { email: string; password: string; account_type: 'personal' | 'team'; invite_code?: string }) => {
    const res = await api.post<{ success: boolean; data: { user: User; token: string } }>('/auth/register', credentials);
    return res.data.data;
  },
  getMe: async () => {
    const res = await api.get<{ success: boolean; data: { user: User } }>('/auth/me');
    return res.data.data.user;
  },
};

export const servicesApi = {
  list: async (environment?: string) => {
    const res = await api.get<{ success: boolean; data: Service[] }>('/services', {
      params: { environment },
    });
    return res.data.data;
  },
  create: async (payload: Partial<Service>) => {
    const res = await api.post<{ success: boolean; data: Service }>('/services', payload);
    return res.data.data;
  },
  getById: async (id: string) => {
    const res = await api.get<{ success: boolean; data: { service: Service } }>(`/services/${id}`);
    return res.data.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ success: boolean }>(`/services/${id}`);
    return res.data;
  },
};

export const healthApi = {
  getSummary: async () => {
    const res = await api.get<{ success: boolean; data: HealthSummary }>('/health/summary');
    return res.data.data;
  },
};

export const deploymentsApi = {
  list: async (serviceId?: string) => {
    const res = await api.get<{ success: boolean; data: Deployment[] }>('/deployments', {
      params: { service_id: serviceId },
    });
    return res.data.data;
  },
  report: async (payload: Partial<Deployment>) => {
    const res = await api.post<{ success: boolean; data: Deployment }>('/deployments', payload);
    return res.data.data;
  },
};

export const eventsApi = {
  list: async (limit = 50) => {
    const res = await api.get<{ success: boolean; data: OperationalEvent[] }>('/events', {
      params: { limit },
    });
    return res.data.data;
  },
};

export const k8sApi = {
  getOverview: async () => {
    const res = await api.get<{ success: boolean; data: K8sOverview }>('/k8s/overview');
    return res.data.data;
  },
};

export default api;

