import React, { useEffect, useState } from 'react';
import { eventsApi } from '../services/api';
import { OperationalEvent } from '../types/index';
import { Activity, RefreshCw } from 'lucide-react';

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<OperationalEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await eventsApi.list(100);
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const filteredEvents = events.filter((e) => {
    if (filterSeverity === 'all') return true;
    return e.severity === filterSeverity;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Operational Events</h2>
          <p className="text-xs text-slate-400 mt-0.5">Chronological audit stream of service incidents, recoveries, and deployments</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <button
            onClick={fetchEvents}
            className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800/80">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No operational events matching the filter.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div key={evt.id} className="p-4 hover:bg-slate-800/20 transition-colors flex items-start gap-4">
              <div className="mt-1">
                <span
                  className={`w-2 h-2 rounded-full block ${
                    evt.severity === 'critical'
                      ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                      : evt.severity === 'warning'
                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                      : 'bg-sky-400'
                  }`}
                />
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white font-mono uppercase bg-slate-800 px-2 py-0.5 rounded">
                    {evt.type}
                  </span>
                  {evt.service_name && (
                    <span className="text-xs text-sky-400 font-medium">[{evt.service_name}]</span>
                  )}
                  <span className="text-xs text-slate-200">{evt.message}</span>
                </div>
                {evt.metadata && Object.keys(evt.metadata).length > 0 && (
                  <div className="font-mono text-[11px] text-slate-500 bg-slate-950/40 p-2 rounded border border-slate-900 overflow-x-auto">
                    {JSON.stringify(evt.metadata)}
                  </div>
                )}
              </div>

              <div className="text-right text-[11px] font-mono text-slate-500 shrink-0">
                {new Date(evt.created_at).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

