import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Eye, GitBranch, FlaskConical, Rocket, Download } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { formatDateTime, formatDuration } from '../utils/formatters';
import { exportToCsv, exportToJson } from '../utils/exportData';

const INITIAL_FORM = {
  appName: '',
  environment: 'Production',
  version: 'v1.0.0',
  branch: 'main',
  commitId: '',
  targetServer: '',
  notes: '',
  simulatedOutcome: 'auto',
};

const DeploymentsPage = () => {
  const { showToast } = useToast();

  const [deployments, setDeployments] = useState([]);
  const [summary, setSummary] = useState({ Pending: 0, Running: 0, Successful: 0, Failed: 0 });
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [environment, setEnvironment] = useState('All');
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [selected, setSelected] = useState(null);

  const fetchDeployments = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/deployments', {
        params: { environment, status, search },
      });
      setDeployments(res.data.data || []);
      if (res.data.summary) setSummary(res.data.summary);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load deployments.'));
    } finally {
      setLoading(false);
    }
  }, [environment, status, search]);

  useEffect(() => {
    fetchDeployments();
  }, [fetchDeployments]);

  useEffect(() => {
    api
      .get('/servers', { params: { limit: 100 } })
      .then((res) => setServers(res.data.data || []))
      .catch(() => {});
  }, []);

  // Poll automatically while any deployment is still Pending or Running
  useEffect(() => {
    const hasActive = deployments.some((d) => d.status === 'Pending' || d.status === 'Running');
    if (!hasActive) return;
    const timer = setInterval(fetchDeployments, 2000);
    return () => clearInterval(timer);
  }, [deployments, fetchDeployments]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (!payload.targetServer) delete payload.targetServer;
      if (!payload.commitId) delete payload.commitId;

      await api.post('/deployments', payload);
      showToast('Simulated deployment queued. Watch status progress automatically!', 'success');
      setCreateOpen(false);
      setForm(INITIAL_FORM);
      await fetchDeployments();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create deployment.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = async (dep) => {
    setSelected(dep);
    try {
      const res = await api.get(`/deployments/${dep._id}`);
      setSelected(res.data.data);
    } catch {
      // Keep list object as fallback
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      deployments,
      [
        { header: 'Deployment ID', accessor: (dep) => dep.deploymentId || '' },
        { header: 'Application', accessor: (dep) => dep.appName || '' },
        { header: 'Environment', accessor: (dep) => dep.environment || '' },
        { header: 'Version', accessor: (dep) => dep.version || '' },
        { header: 'Branch', accessor: (dep) => dep.branch || '' },
        { header: 'Commit ID', accessor: (dep) => dep.commitId || '' },
        { header: 'Status', accessor: (dep) => dep.status || '' },
        { header: 'Target Server', accessor: (dep) => dep.targetServer?.name || 'Environment-wide' },
        { header: 'Initiated By', accessor: (dep) => dep.initiatedBy?.name || dep.initiatedByName || 'System' },
        { header: 'Start Time', accessor: (dep) => dep.startTime || '' },
        { header: 'Completion Time', accessor: (dep) => dep.completionTime || '' },
        { header: 'Notes', accessor: (dep) => dep.notes || '' },
      ],
      'cloudops-deployments.csv'
    );
  };

  const handleExportJson = () => {
    exportToJson(deployments, 'cloudops-deployments.json');
  };

  const completed = summary.Successful + summary.Failed;
  const successRate = completed ? Math.round((summary.Successful / completed) * 1000) / 10 : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">CI/CD Deployments</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
              <FlaskConical className="h-3 w-3" />
              Simulated Pipeline
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Track simulated application releases. No real builds or cloud deployments are executed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={deployments.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={deployments.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button type="button" onClick={fetchDeployments} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Deployment
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Success Rate" value={`${successRate}%`} icon={Rocket} color="cyan" />
        <StatCard title="Successful" value={summary.Successful} color="emerald" />
        <StatCard title="Failed" value={summary.Failed} color="red" />
        <StatCard
          title="In Progress"
          value={summary.Pending + summary.Running}
          subtitle={`${summary.Pending} pending · ${summary.Running} running`}
          color="blue"
        />
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search app, ID, version, branch, or commit..."
          className="input-dark flex-1"
        />
        <select
          value={environment}
          onChange={(e) => setEnvironment(e.target.value)}
          className="select-dark"
        >
          <option value="All">All Environments</option>
          <option value="Production">Production</option>
          <option value="Testing">Testing</option>
          <option value="Development">Development</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="select-dark">
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Running">Running</option>
          <option value="Successful">Successful</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      {/* Deployments Table */}
      <div className="panel overflow-hidden">
        {loading ? (
          <LoadingState message="Loading deployment history..." />
        ) : error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={fetchDeployments} />
          </div>
        ) : deployments.length === 0 ? (
          <EmptyState
            title="No deployments found"
            description="Trigger a simulated deployment to observe Pending -> Running -> Completed transitions."
            action={
              <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                New Deployment
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-borderline bg-surface/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Deployment</th>
                  <th className="px-4 py-3">Environment</th>
                  <th className="px-4 py-3">Version / Branch</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Initiated By</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {deployments.map((dep) => (
                  <tr key={dep._id} className="transition hover:bg-elevated/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{dep.appName}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {dep.deploymentId} · {dep.commitId}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={dep.environment} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-slate-200">{dep.version}</p>
                      <p className="flex items-center gap-1 text-[11px] text-slate-400">
                        <GitBranch className="h-3 w-3" />
                        {dep.branch}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={dep.status} showDot />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {dep.initiatedBy?.name || dep.initiatedByName || 'System'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatDateTime(dep.startTime)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {formatDuration(dep.startTime, dep.completionTime)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(dep)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-elevated hover:text-blue-400"
                        title="View Pipeline Steps"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Deployment Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Trigger Simulated Deployment"
        subtitle="Runs a safe in-app simulation: Pending → Running → Successful / Failed."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-dark">Application Name *</label>
              <input
                type="text"
                className="input-dark"
                value={form.appName}
                onChange={(e) => setForm({ ...form, appName: e.target.value })}
                placeholder="payment-service"
                required
              />
            </div>
            <div>
              <label className="label-dark">Version *</label>
              <input
                type="text"
                className="input-dark font-mono"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                placeholder="v2.5.0"
                required
              />
            </div>
            <div>
              <label className="label-dark">Environment *</label>
              <select
                className="select-dark w-full"
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                <option value="Production">Production</option>
                <option value="Testing">Testing</option>
                <option value="Development">Development</option>
              </select>
            </div>
            <div>
              <label className="label-dark">Branch *</label>
              <input
                type="text"
                className="input-dark font-mono"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-dark">Commit ID (auto if blank)</label>
              <input
                type="text"
                className="input-dark font-mono"
                value={form.commitId}
                onChange={(e) => setForm({ ...form, commitId: e.target.value })}
                placeholder="a1b2c3d4"
              />
            </div>
            <div>
              <label className="label-dark">Target Server (Optional)</label>
              <select
                className="select-dark w-full"
                value={form.targetServer}
                onChange={(e) => setForm({ ...form, targetServer: e.target.value })}
              >
                <option value="">None (Environment-wide)</option>
                {servers.map((srv) => (
                  <option key={srv._id} value={srv._id}>
                    {srv.name} ({srv.environment})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-dark">Simulated Outcome</label>
            <select
              className="select-dark w-full"
              value={form.simulatedOutcome}
              onChange={(e) => setForm({ ...form, simulatedOutcome: e.target.value })}
            >
              <option value="auto">Automatic (80% Success / 20% Failure)</option>
              <option value="Successful">Force Successful (Demo)</option>
              <option value="Failed">Force Failed + Rollback (Demo)</option>
            </select>
          </div>

          <div>
            <label className="label-dark">Release Notes</label>
            <textarea
              rows={2}
              className="input-dark"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional description of simulated release..."
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-borderline pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Queuing...' : 'Start Simulated Deployment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Deployment Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.appName} (${selected.version})` : ''}
        subtitle={
          selected
            ? `${selected.deploymentId} · Branch: ${selected.branch} · Commit: ${selected.commitId}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={selected.status} showDot />
              <StatusBadge value={selected.environment} />
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-300">
                Simulated
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-borderline bg-surface p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Initiated By</p>
                <p className="mt-0.5 font-medium text-slate-200">
                  {selected.initiatedBy?.name || selected.initiatedByName || 'System'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Target Server</p>
                <p className="mt-0.5 font-medium text-slate-200">
                  {selected.targetServer?.name || 'Environment-wide'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Start Time</p>
                <p className="mt-0.5 font-mono text-slate-300">
                  {formatDateTime(selected.startTime)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Completion Time</p>
                <p className="mt-0.5 font-mono text-slate-300">
                  {formatDateTime(selected.completionTime)}
                </p>
              </div>
            </div>

            {selected.notes && (
              <div className="rounded-lg border border-borderline bg-surface px-3.5 py-2.5 text-xs text-slate-300">
                <span className="font-semibold text-slate-400">Notes: </span>
                {selected.notes}
              </div>
            )}

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Simulated Pipeline Output
              </h3>
              <div className="space-y-1.5 rounded-xl border border-borderline bg-[#060a14] p-3.5 font-mono text-xs">
                {selected.logs?.length ? (
                  selected.logs.map((entry, idx) => (
                    <div key={idx} className="flex gap-2.5">
                      <span className="shrink-0 text-cyan-400">[{entry.step}]</span>
                      <span className="text-slate-300">{entry.message}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500">No step logs recorded.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DeploymentsPage;
