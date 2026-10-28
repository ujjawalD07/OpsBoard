import React, { useEffect, useState } from 'react';
import { deploymentsApi } from '../services/api';
import { Deployment } from '../types/index';
import { StatusBadge } from '../components/StatusBadge';
import { GitBranch, Terminal, RefreshCw, Copy, Check } from 'lucide-react';

export const DeploymentsPage: React.FC = () => {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const fetchDeployments = async () => {
    try {
      setLoading(true);
      const data = await deploymentsApi.list();
      setDeployments(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, []);

  const curlSnippet = `curl -X POST http://opsboard-api:5000/api/deployments \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dev-opsboard-ci-secret-token" \\
  -d '{
    "service_name": "payment-gateway",
    "version": "v1.4.2",
    "commit_sha": "'$(git rev-parse HEAD)'",
    "environment": "production",
    "status": "success",
    "deployed_by": "GitHub Actions"
  }'`;

  const handleCopy = () => {
    navigator.clipboard.writeText(curlSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Deployments</h2>
          <p className="text-xs text-slate-400 mt-0.5">Deployment lifecycle ingestion and release history</p>
        </div>
        <button
          onClick={fetchDeployments}
          className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* CI/CD Integration Instruction Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
            <Terminal className="w-4 h-4" />
            <span>CI/CD Webhook Ingestion Command</span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy cURL'}
          </button>
        </div>
        <pre className="p-3 bg-slate-950 rounded-lg text-slate-300 font-mono text-[11px] overflow-x-auto border border-slate-800/80">
          {curlSnippet}
        </pre>
      </div>

      {/* Deployment Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase bg-slate-950/40">
              <th className="px-6 py-3.5">Service</th>
              <th className="px-6 py-3.5">Version</th>
              <th className="px-6 py-3.5">Commit</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5">Environment</th>
              <th className="px-6 py-3.5">Triggered By</th>
              <th className="px-6 py-3.5 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-xs">
            {deployments.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                  No deployments recorded yet. Use the CI/CD webhook snippet above to report deployments.
                </td>
              </tr>
            ) : (
              deployments.map((dep) => (
                <tr key={dep.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 font-semibold text-white">
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                      <span>{dep.service_name || 'Service'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-200">{dep.version}</td>
                  <td className="px-6 py-4 font-mono text-slate-400">{dep.commit_sha.slice(0, 7)}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={dep.status} />
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-slate-300 px-2 py-0.5 rounded bg-slate-800 text-[11px]">
                      {dep.environment}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-300">{dep.deployed_by || 'CI/CD'}</td>
                  <td className="px-6 py-4 text-right font-mono text-slate-400 text-[11px]">
                    {new Date(dep.started_at).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

