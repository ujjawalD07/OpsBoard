import * as k8s from '@kubernetes/client-node';
import { K8sOverview } from '../types/index.js';
import { config } from '../config/env.js';

class KubernetesService {
  private kc: k8s.KubeConfig | null = null;
  private coreApi: k8s.CoreV1Api | null = null;
  private appsApi: k8s.AppsV1Api | null = null;
  private isInitialized = false;

  constructor() {
    this.initClient();
  }

  private initClient(): void {
    try {
      this.kc = new k8s.KubeConfig();
      if (config.k8s.kubeconfigPath) {
        this.kc.loadFromFile(config.k8s.kubeconfigPath);
      } else {
        // Try default kubeconfig or in-cluster config
        this.kc.loadFromDefault();
      }
      this.coreApi = this.kc.makeApiClient(k8s.CoreV1Api);
      this.appsApi = this.kc.makeApiClient(k8s.AppsV1Api);
      this.isInitialized = true;
    } catch {
      // Cluster is not configured or in local development
      this.isInitialized = false;
    }
  }

  public async getClusterOverview(): Promise<K8sOverview> {
    if (!this.isInitialized || !this.coreApi || !this.appsApi) {
      return this.getFallbackOverview(false);
    }

    try {
      const [nodesRes, podsRes, deploymentsRes] = await Promise.allSettled([
        this.coreApi.listNode(),
        this.coreApi.listPodForAllNamespaces(),
        this.appsApi.listDeploymentForAllNamespaces(),
      ]);

      const nodesCount = nodesRes.status === 'fulfilled' ? nodesRes.value.body.items.length : 0;
      const pods = podsRes.status === 'fulfilled' ? podsRes.value.body.items : [];
      const deploymentsCount = deploymentsRes.status === 'fulfilled' ? deploymentsRes.value.body.items.length : 0;

      let unhealthyCount = 0;
      const formattedPods = pods.slice(0, 20).map((pod) => {
        const status = pod.status?.phase || 'Unknown';
        if (status !== 'Running' && status !== 'Succeeded') {
          unhealthyCount++;
        }
        const restarts = pod.status?.containerStatuses?.reduce((acc, c) => acc + c.restartCount, 0) || 0;
        return {
          name: pod.metadata?.name || 'unknown',
          namespace: pod.metadata?.namespace || 'default',
          status,
          restarts,
          age: pod.metadata?.creationTimestamp ? new Date(pod.metadata.creationTimestamp).toLocaleString() : 'N/A',
        };
      });

      return {
        reachable: true,
        clusterName: this.kc?.currentContext || 'kubernetes-cluster',
        nodesCount,
        podsCount: pods.length,
        deploymentsCount,
        unhealthyPodsCount: unhealthyCount,
        pods: formattedPods,
      };
    } catch (err) {
      console.warn('[K8s] Could not connect to Kubernetes API server:', (err as Error).message);
      return this.getFallbackOverview(false);
    }
  }

  private getFallbackOverview(reachable: boolean): K8sOverview {
    return {
      reachable,
      clusterName: 'local-dev (offline/mock)',
      nodesCount: 0,
      podsCount: 0,
      deploymentsCount: 0,
      unhealthyPodsCount: 0,
      pods: [],
    };
  }
}

export const k8sService = new KubernetesService();

