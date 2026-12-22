import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Rocket,
  Activity,
  RefreshCw,
  Zap,
  FlaskConical,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import CostSummaryCard from '../components/CostSummaryCard';
import { LoadingState, ErrorState } from '../components/StateViews';

const SEVERITY_COLORS = {
  Critical: '#ef4444',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#38bdf8',
};

const ChartTooltip = ({ active, payload, label, suffix = '%' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-borderline bg-[#0c1324] px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-medium text-slate-300">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.fill }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold text-slate-100">
            {entry.value}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  );
};

const OverviewPage = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [simulating, setSimulating] = useState(false);

  const loadDashboard = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const [statsRes, metricsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/metrics', { params: { limit: 16 } }),
      ]);
      setStats(statsRes.data.data);
      setMetrics(metricsRes.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);
    const interval = setInterval(() => loadDashboard(false), 30000);
    return () => clearInterval(interval);
  }, [loadDashboard]);

  const handleSimulateTick = async () => {
    setSimulating(true);
    try {
      const res = await api.post('/dashboard/simulate-tick');
      showToast(res.data.message, 'success');
      await loadDashboard(false);
    } catch (err) {
      showToast(getErrorMessage(err, 'Simulation tick failed.'), 'error');
    } finally {
      setSimulating(false);
    }
  };

  if (loading) return <LoadingState message="Calculating live dashboard statistics..." />;
  if (error) return <ErrorState message={error} onRetry={() => loadDashboard(true)} />;
  if (!stats) return null;

  const pieData = stats.incidents.bySeverity.filter((item) => item.value > 0);
  const healthColor =
    stats.infrastructureHealthScore >= 80
      ? 'emerald'
      : stats.infrastructureHealthScore >= 60
        ? 'amber'
        : 'red';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">Infrastructure Overview</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
              <FlaskConical className="h-3 w-3" />
              Simulated Telemetry
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Real-time analytics computed dynamically from MongoDB records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => loadDashboard(false)} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSimulateTick}
            disabled={simulating}
            className="btn-primary"
          >
            <Zap className={`h-4 w-4 ${simulating ? 'animate-pulse' : ''}`} />
            {simulating ? 'Simulating...' : 'Run Monitoring Tick'}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Servers"
          value={stats.servers.total}
          subtitle={`Avg CPU ${stats.servers.avgCpu}% · RAM ${stats.servers.avgMemory}%`}
          icon={Server}
          color="blue"
          badge={
            <Link to="/infrastructure" className="text-blue-400 hover:underline">
              Manage
            </Link>
          }
        />
        <StatCard
          title="Healthy Servers"
          value={stats.servers.healthy}
          subtitle={`${stats.servers.warning} warning · ${stats.servers.critical} critical`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Unhealthy Servers"
          value={stats.servers.unhealthy}
          subtitle={`${stats.servers.offline} offline node(s)`}
          icon={AlertOctagon}
          color={stats.servers.unhealthy > 0 ? 'red' : 'emerald'}
        />
        <StatCard
          title="Active Incidents"
          value={stats.incidents.active}
          subtitle={`${stats.incidents.open} open · ${stats.incidents.investigating} investigating`}
          icon={AlertTriangle}
          color={stats.incidents.active > 0 ? 'amber' : 'emerald'}
          badge={
            <Link to="/incidents" className="text-amber-400 hover:underline">
              Triage
            </Link>
          }
        />
        <StatCard
          title="Deployment Success Rate"
          value={`${stats.deployments.successRate}%`}
          subtitle={`${stats.deployments.Successful} succeeded · ${stats.deployments.Failed} failed`}
          icon={Rocket}
          color="cyan"
          badge={
            <Link to="/deployments" className="text-cyan-400 hover:underline">
              Pipelines
            </Link>
          }
        />
        <StatCard
          title="Infrastructure Health Score"
          value={`${stats.infrastructureHealthScore}/100`}
          subtitle="Weighted from server health & active incidents"
          icon={Activity}
          color={healthColor}
        />
      </div>

      {/* Utilization Line/Area Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">CPU Utilization Over Time</h2>
              <p className="text-xs text-slate-400">
                Fleet average (Warning &gt; {stats.thresholds?.cpu?.warning ?? 75}%, Critical &gt;{' '}
                {stats.thresholds?.cpu?.critical ?? 90}%)
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-blue-400">
              {stats.servers.avgCpu}%
            </span>
          </div>
          <div className="h-64">
            {metrics.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No metric snapshots recorded yet. Run a monitoring tick to populate charts.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics}>
                  <defs>
                    <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                  <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip content={<ChartTooltip suffix="%" />} />
                  <Area
                    type="monotone"
                    dataKey="cpu"
                    name="Avg CPU"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#cpuGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Memory Utilization Over Time</h2>
              <p className="text-xs text-slate-400">
                Fleet average (Critical &gt; {stats.thresholds?.memory?.critical ?? 90}%)
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-cyan-400">
              {stats.servers.avgMemory}%
            </span>
          </div>
          <div className="h-64">
            {metrics.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No metric snapshots recorded yet. Run a monitoring tick to populate charts.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics}>
                  <defs>
                    <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                  <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip content={<ChartTooltip suffix="%" />} />
                  <Area
                    type="monotone"
                    dataKey="memory"
                    name="Avg Memory"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fill="url(#memGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Deployment & Incident Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">Deployments by Environment</h2>
            <p className="text-xs text-slate-400">
              Simulated CI/CD success vs. failure counts ({stats.deployments.total} total)
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.deployments.byEnvironment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                <XAxis dataKey="environment" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip suffix="" />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Successful" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Running" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">Incident Distribution by Severity</h2>
            <p className="text-xs text-slate-400">
              {stats.incidents.total} total recorded · {stats.incidents.resolved} resolved
            </p>
          </div>
          <div className="h-64">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No incidents recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={SEVERITY_COLORS[entry.name] || '#64748b'}
                        stroke="#111a2e"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip suffix="" />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Simulated Cloud Cost Summary */}
      <CostSummaryCard />
    </div>
  );
};

export default OverviewPage;
