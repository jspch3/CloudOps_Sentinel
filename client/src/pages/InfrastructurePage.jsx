import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Eye, RefreshCw, Server as ServerIcon, Download } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { getUtilizationColor, getUtilizationTextColor, formatTimeAgo } from '../utils/formatters';
import { exportToCsv, exportToJson } from '../utils/exportData';

const INITIAL_FORM = {
  name: '',
  serverId: '',
  hostname: '',
  ipAddress: '',
  os: 'Ubuntu 22.04 LTS',
  environment: 'Production',
  region: 'ap-south-1',
  cpuUtilization: 35,
  memoryUtilization: 48,
  diskUtilization: 42,
  status: 'Healthy',
};

const UtilizationBar = ({ value }) => (
  <div className="flex items-center gap-2">
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface">
      <div
        className={`h-full rounded-full transition-all ${getUtilizationColor(value)}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
    <span className={`font-mono text-xs font-medium ${getUtilizationTextColor(value)}`}>
      {value}%
    </span>
  </div>
);

const InfrastructurePage = () => {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [environment, setEnvironment] = useState('All');
  const [status, setStatus] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingServer, setEditingServer] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Sync top-bar search param
  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const fetchServers = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/servers', {
        params: { search, environment, status },
      });
      setServers(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load servers.'));
    } finally {
      setLoading(false);
    }
  }, [search, environment, status]);

  useEffect(() => {
    const timer = setTimeout(fetchServers, 200);
    return () => clearTimeout(timer);
  }, [fetchServers]);

  const openCreateModal = () => {
    setEditingServer(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (srv) => {
    setEditingServer(srv);
    setForm({
      name: srv.name,
      serverId: srv.serverId,
      hostname: srv.hostname,
      ipAddress: srv.ipAddress,
      os: srv.os,
      environment: srv.environment,
      region: srv.region || 'ap-south-1',
      cpuUtilization: srv.cpuUtilization,
      memoryUtilization: srv.memoryUtilization,
      diskUtilization: srv.diskUtilization,
      status: srv.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        cpuUtilization: Number(form.cpuUtilization),
        memoryUtilization: Number(form.memoryUtilization),
        diskUtilization: Number(form.diskUtilization),
      };
      if (!payload.serverId) delete payload.serverId;

      if (editingServer) {
        await api.put(`/servers/${editingServer._id}`, payload);
        showToast(`Updated server '${form.name}'.`, 'success');
      } else {
        await api.post('/servers', payload);
        showToast(`Registered server '${form.name}'.`, 'success');
      }
      setModalOpen(false);
      await fetchServers();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save server.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (srv) => {
    if (!window.confirm(`Delete server '${srv.name}' (${srv.serverId}) and its metrics/incidents?`)) {
      return;
    }
    try {
      await api.delete(`/servers/${srv._id}`);
      showToast(`Deleted server '${srv.name}'.`, 'success');
      await fetchServers();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete server.'), 'error');
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      servers,
      [
        { header: 'Server ID', accessor: (srv) => srv.serverId || '' },
        { header: 'Name', accessor: (srv) => srv.name || '' },
        { header: 'Hostname', accessor: (srv) => srv.hostname || '' },
        { header: 'IP Address', accessor: (srv) => srv.ipAddress || '' },
        { header: 'OS', accessor: (srv) => srv.os || '' },
        { header: 'Environment', accessor: (srv) => srv.environment || '' },
        { header: 'Region', accessor: (srv) => srv.region || '' },
        { header: 'Instance Type', accessor: (srv) => srv.instanceType || '' },
        { header: 'Est. Monthly Cost (USD)', accessor: (srv) => srv.estimatedMonthlyCost ?? '' },
        { header: 'CPU (%)', accessor: (srv) => srv.cpuUtilization ?? '' },
        { header: 'Memory (%)', accessor: (srv) => srv.memoryUtilization ?? '' },
        { header: 'Disk (%)', accessor: (srv) => srv.diskUtilization ?? '' },
        { header: 'Status', accessor: (srv) => srv.status || '' },
        { header: 'Availability (%)', accessor: (srv) => srv.availability ?? '' },
        { header: 'Last Checked', accessor: (srv) => srv.lastCheckedAt || srv.updatedAt || '' },
      ],
      'cloudops-infrastructure.csv'
    );
  };

  const handleExportJson = () => {
    exportToJson(servers, 'cloudops-infrastructure.json');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Infrastructure Inventory</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage simulated cloud server nodes, inspect utilization, and track health status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={servers.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={servers.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button type="button" onClick={fetchServers} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          {isAdmin && (
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Register Server
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!e.target.value) setSearchParams({});
            }}
            placeholder="Search by name, ID, hostname, IP, or OS..."
            className="input-dark pl-9"
          />
        </div>

        <select
          value={environment}
          onChange={(e) => setEnvironment(e.target.value)}
          className="select-dark"
          aria-label="Filter by environment"
        >
          <option value="All">All Environments</option>
          <option value="Production">Production</option>
          <option value="Testing">Testing</option>
          <option value="Development">Development</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="select-dark"
          aria-label="Filter by health status"
        >
          <option value="All">All Statuses</option>
          <option value="Healthy">Healthy</option>
          <option value="Warning">Warning</option>
          <option value="Critical">Critical</option>
          <option value="Offline">Offline</option>
        </select>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        {loading ? (
          <LoadingState message="Loading registered servers..." />
        ) : error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={fetchServers} />
          </div>
        ) : servers.length === 0 ? (
          <EmptyState
            title="No servers match your filters"
            description={
              isAdmin
                ? 'Register a new simulated server to start monitoring.'
                : 'Try adjusting your search query or filters.'
            }
            action={
              isAdmin && (
                <button type="button" onClick={openCreateModal} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Register Server
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-borderline bg-surface/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Server</th>
                  <th className="px-4 py-3">Network / OS</th>
                  <th className="px-4 py-3">Environment</th>
                  <th className="px-4 py-3">CPU</th>
                  <th className="px-4 py-3">Memory</th>
                  <th className="px-4 py-3">Disk</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {servers.map((srv) => (
                  <tr key={srv._id} className="transition hover:bg-elevated/50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/infrastructure/${srv._id}`}
                        className="flex items-center gap-2.5 group"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-borderline bg-surface text-blue-400">
                          <ServerIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-white group-hover:text-blue-400">
                            {srv.name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">{srv.serverId}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-slate-200">{srv.ipAddress}</p>
                      <p className="text-[11px] text-slate-400">{srv.os}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={srv.environment} />
                    </td>
                    <td className="px-4 py-3">
                      <UtilizationBar value={srv.cpuUtilization} />
                    </td>
                    <td className="px-4 py-3">
                      <UtilizationBar value={srv.memoryUtilization} />
                    </td>
                    <td className="px-4 py-3">
                      <UtilizationBar value={srv.diskUtilization} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={srv.status} showDot />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatTimeAgo(srv.lastCheckedAt || srv.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/infrastructure/${srv._id}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-elevated hover:text-blue-400"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(srv)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-elevated hover:text-amber-300"
                              title="Edit Server"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(srv)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/15 hover:text-red-400"
                              title="Delete Server"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingServer ? `Edit ${editingServer.name}` : 'Register New Server'}
        subtitle="Setting CPU, Memory, or Disk above 90% will automatically trigger a Critical incident."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-dark">Server Name *</label>
            <input
              type="text"
              className="input-dark"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Production-03"
              required
            />
          </div>
          <div>
            <label className="label-dark">Server ID (auto if blank)</label>
            <input
              type="text"
              className="input-dark font-mono uppercase"
              value={form.serverId}
              onChange={(e) => setForm({ ...form, serverId: e.target.value })}
              placeholder="SRV-1010"
              disabled={Boolean(editingServer)}
            />
          </div>
          <div>
            <label className="label-dark">Hostname *</label>
            <input
              type="text"
              className="input-dark font-mono"
              value={form.hostname}
              onChange={(e) => setForm({ ...form, hostname: e.target.value })}
              placeholder="prod-api-03.sentinel.internal"
              required
            />
          </div>
          <div>
            <label className="label-dark">IP Address (IPv4) *</label>
            <input
              type="text"
              className="input-dark font-mono"
              value={form.ipAddress}
              onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
              placeholder="10.14.1.19"
              required
            />
          </div>
          <div>
            <label className="label-dark">Operating System *</label>
            <input
              type="text"
              className="input-dark"
              value={form.os}
              onChange={(e) => setForm({ ...form, os: e.target.value })}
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
            <label className="label-dark">Region</label>
            <input
              type="text"
              className="input-dark font-mono"
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            />
          </div>
          <div>
            <label className="label-dark">Operational Mode</label>
            <select
              className="select-dark w-full"
              value={form.status === 'Offline' ? 'Offline' : 'Online'}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value === 'Offline' ? 'Offline' : 'Healthy' })
              }
            >
              <option value="Online">Online (Auto-evaluated from metrics)</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
          <div>
            <label className="label-dark">CPU Utilization (%) — Simulated</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              className="input-dark font-mono"
              value={form.cpuUtilization}
              onChange={(e) => setForm({ ...form, cpuUtilization: e.target.value })}
            />
          </div>
          <div>
            <label className="label-dark">Memory Utilization (%) — Simulated</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              className="input-dark font-mono"
              value={form.memoryUtilization}
              onChange={(e) => setForm({ ...form, memoryUtilization: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-dark">Disk Utilization (%) — Simulated</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              className="input-dark font-mono"
              value={form.diskUtilization}
              onChange={(e) => setForm({ ...form, diskUtilization: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-borderline pt-4 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingServer ? 'Update Server' : 'Register Server'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InfrastructurePage;
