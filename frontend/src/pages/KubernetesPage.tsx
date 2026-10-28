import React, { useEffect, useState } from 'react';
import { k8sApi } from '../services/api';
import { K8sOverview } from '../types/index';
import { Layers, Box, Cpu, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';

export const KubernetesPage: React.FC = () => {
  const [k8s, setK8s] = useState<K8sOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchK8s = async () => {
    try {
      setLoading(true);
      const data = await k8sApi.getOverview();
      setK8s(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchK8s();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Kubernetes Cluster State</h2>
          <p className="text-xs text-slate-400 mt-0.5">Read-only cluster topology, pod health, and deployment replica telemetry</p>
        </div>
        <button
          onClick={fetchK8s}
          className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Cluster Connection Banner */}
      <div
        className={`p-4 rounded-xl border flex items-center justify-between ${
          k8s?.reachable
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
        }`}
      >
        <div className="flex items-center gap-3">
          {k8s?.reachable ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <div>
            <div className="text-xs font-semibold">
              {k8s?.reachable ? 'Connected to Kubernetes Cluster' : 'Kubernetes Offline or Running in Standalone Mode'}
            </div>
            <div className="text-[11px] opacity-80 font-mono mt-0.5">
              Current Context: {k8s?.clusterName || 'None'}
            </div>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold uppercase px-2.5 py-1 rounded bg-black/20">
          {k8s?.reachable ? 'Live Sync' : 'Mock / Fallback'}
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Cluster Nodes</span>
            <Cpu className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white font-mono">{k8s?.nodesCount ?? 0}</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Deployments</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white font-mono">{k8s?.deploymentsCount ?? 0}</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Pods</span>
            <Box className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white font-mono">{k8s?.podsCount ?? 0}</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Unhealthy Pods</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-400 font-mono">{k8s?.unhealthyPodsCount ?? 0}</div>
        </div>
      </div>

      {/* Pods Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 text-xs font-semibold text-white">
          Active Pod Instances
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase bg-slate-950/40">
              <th className="px-6 py-3.5">Pod Name</th>
              <th className="px-6 py-3.5">Namespace</th>
              <th className="px-6 py-3.5">Phase</th>
              <th className="px-6 py-3.5">Restarts</th>
              <th className="px-6 py-3.5 text-right">Age</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-xs">
            {!k8s?.pods || k8s.pods.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  No pods discovered in the cluster.
                </td>
              </tr>
            ) : (
              k8s.pods.map((pod, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 font-mono font-semibold text-white">{pod.name}</td>
                  <td className="px-6 py-4 font-mono text-slate-300">{pod.namespace}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        pod.status === 'Running'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      {pod.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-300">{pod.restarts}</td>
                  <td className="px-6 py-4 text-right font-mono text-slate-400">{pod.age}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

