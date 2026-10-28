import React, { useEffect, useState } from 'react';
import { healthApi, deploymentsApi, eventsApi } from '../services/api';
import { HealthSummary, Deployment, OperationalEvent } from '../types/index';
import { StatusBadge } from '../components/StatusBadge';
import { Activity, Server, AlertTriangle, CheckCircle, RefreshCw, GitCommit } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<HealthSummary | null>(null);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [events, setEvents] = useState<OperationalEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumData, depData, evtData] = await Promise.all([
        healthApi.getSummary().catch(() => null),
        deploymentsApi.list().catch(() => []),
        eventsApi.list(10).catch(() => []),
      ]);
      setSummary(sumData);
      setDeployments(depData);
      setEvents(evtData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Operational Overview</h2>
          <p className="text-xs text-slate-400 mt-0.5">Real-time health, active deployments, and event stream</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors border border-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Services</span>
            <Server className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white font-mono">{summary?.summary.total ?? 0}</span>
            <span className="text-xs text-slate-500 font-mono">monitored</span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Healthy Services</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400 font-mono">{summary?.summary.healthy ?? 0}</span>
            <span className="text-xs text-emerald-500/70 font-mono">operational</span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Degraded / Warning</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400 font-mono">{summary?.summary.warning ?? 0}</span>
            <span className="text-xs text-amber-500/70 font-mono">high latency</span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Critical / Down</span>
            <Activity className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-400 font-mono">{summary?.summary.down ?? 0}</span>
            <span className="text-xs text-rose-500/70 font-mono">outages</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Deployments & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Deployments */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-sky-400" />
              Recent Deployments
            </h3>
            <span className="text-xs text-slate-500 font-mono">CI/CD Reports</span>
          </div>

          {deployments.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No deployments recorded yet. Configure CI/CD to report deployments.
            </div>
          ) : (
            <div className="space-y-3">
              {deployments.slice(0, 5).map((dep) => (
                <div
                  key={dep.id}
                  className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-lg flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">{dep.service_name || 'Service'}</span>
                      <span className="text-[11px] font-mono px-1.5 py-0.2 bg-slate-800 rounded text-slate-300">
                        {dep.version}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      commit: {dep.commit_sha.slice(0, 7)} • env: {dep.environment}
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={dep.status} />
                    <div className="text-[10px] text-slate-500 mt-1">
                      {new Date(dep.started_at).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Operational Events Stream */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Operational Event Stream
            </h3>
            <span className="text-xs text-slate-500 font-mono">Audit Feed</span>
          </div>

          {events.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No events recorded. System running smoothly.
            </div>
          ) : (
            <div className="space-y-2.5">
              {events.slice(0, 5).map((event) => (
                <div
                  key={event.id}
                  className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-lg flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          event.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : event.severity === 'warning'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {event.type}
                      </span>
                      <span className="text-xs text-slate-200">{event.message}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(event.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

