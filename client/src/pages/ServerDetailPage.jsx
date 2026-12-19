import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, HardDrive, MemoryStick, Activity, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';
import { LoadingState, ErrorState } from '../components/StateViews';
import { formatDateTime } from '../utils/formatters';

const ServerDetailPage = () => {
  const { id } = useParams();
  const [server, setServer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadServer = useCallback(async () => {
    setError('');
    try {
      const res = await api.get(`/servers/${id}`);
      setServer(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load server details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadServer();
  }, [loadServer]);

  if (loading) return <LoadingState message="Fetching server telemetry..." />;
  if (error) return <ErrorState message={error} onRetry={loadServer} />;
  if (!server) return null;

  const chartData = (server.recentMetrics || []).map((m) => ({
    label: new Date(m.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    CPU: m.cpuUtilization,
    Memory: m.memoryUtilization,
    Disk: m.diskUtilization,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/infrastructure"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Infrastructure
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{server.name}</h1>
            <StatusBadge value={server.status} showDot />
            <StatusBadge value={server.environment} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-400">
            {server.serverId} · {server.hostname} · {server.ipAddress} · {server.os} · {server.region}
          </p>
        </div>

        <button type="button" onClick={loadServer} className="btn-secondary">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Metrics Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="CPU Usage (Simulated)"
          value={`${server.cpuUtilization}%`}
          icon={Cpu}
          color={server.cpuUtilization > 90 ? 'red' : server.cpuUtilization > 75 ? 'amber' : 'blue'}
        />
        <StatCard
          title="Memory Usage (Simulated)"
          value={`${server.memoryUtilization}%`}
          icon={MemoryStick}
          color={
            server.memoryUtilization > 90
              ? 'red'
              : server.memoryUtilization > 75
                ? 'amber'
                : 'cyan'
          }
        />
        <StatCard
          title="Disk Usage (Simulated)"
          value={`${server.diskUtilization}%`}
          icon={HardDrive}
          color={
            server.diskUtilization > 90 ? 'red' : server.diskUtilization > 80 ? 'amber' : 'emerald'
          }
        />
        <StatCard
          title="Availability"
          value={`${server.availability}%`}
          subtitle={`Checked ${formatDateTime(server.lastCheckedAt)}`}
          icon={Activity}
          color={server.status === 'Offline' ? 'red' : 'emerald'}
        />
      </div>

      {/* Historical Chart */}
      <div className="panel p-5">
        <h2 className="text-sm font-semibold text-white">Historical Utilization (Simulated)</h2>
        <p className="mb-4 text-xs text-slate-400">
          Recent CPU, Memory, and Disk snapshots stored in MongoDB.
        </p>
        <div className="h-72">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              No metric snapshots available for this server yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1324',
                    borderColor: '#1e2a45',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="CPU" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Memory" stroke="#06b6d4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Disk" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Incidents & Logs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">Recent Incidents</h2>
          {server.recentIncidents?.length ? (
            <div className="space-y-2.5">
              {server.recentIncidents.map((inc) => (
                <div
                  key={inc._id}
                  className="rounded-lg border border-borderline bg-surface p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-400">{inc.incidentId}</span>
                    <div className="flex gap-1.5">
                      <StatusBadge value={inc.severity} />
                      <StatusBadge value={inc.status} showDot />
                    </div>
                  </div>
                  <p className="mt-1.5 font-medium text-slate-100">{inc.title}</p>
                  <p className="mt-1 text-slate-400">{formatDateTime(inc.createdAt)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">No incidents for this server.</p>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">Recent Server Logs</h2>
          {server.recentLogs?.length ? (
            <div className="space-y-2">
              {server.recentLogs.map((log) => (
                <div
                  key={log._id}
                  className="rounded-lg border border-borderline bg-surface p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={log.level} />
                    <span className="font-mono text-[11px] text-slate-500">
                      {formatDateTime(log.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-200">{log.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">No logs recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ServerDetailPage;
