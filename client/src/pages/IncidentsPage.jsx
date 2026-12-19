import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Pencil, Trash2, Bot } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { formatDateTime } from '../utils/formatters';

const IncidentsPage = () => {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [incidents, setIncidents] = useState([]);
  const [servers, setServers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [severity, setSeverity] = useState('All');
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    server: '',
    severity: 'High',
    assignedTo: '',
  });

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'Open',
    severity: 'High',
    assignedTo: '',
    resolutionNotes: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchIncidents = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/incidents', {
        params: { severity, status, search },
      });
      setIncidents(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [severity, status, search]);

  useEffect(() => {
    const t = setTimeout(fetchIncidents, 200);
    return () => clearTimeout(t);
  }, [fetchIncidents]);

  useEffect(() => {
    Promise.all([
      api.get('/servers', { params: { limit: 100 } }),
      api.get('/auth/users'),
    ])
      .then(([srvRes, usrRes]) => {
        setServers(srvRes.data.data || []);
        setUsers(usrRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...createForm };
      if (!payload.assignedTo) delete payload.assignedTo;
      await api.post('/incidents', payload);
      showToast('Incident created successfully.', 'success');
      setCreateOpen(false);
      setCreateForm({ title: '', description: '', server: '', severity: 'High', assignedTo: '' });
      await fetchIncidents();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create incident.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (inc) => {
    setEditing(inc);
    setEditForm({
      status: inc.status,
      severity: inc.severity,
      assignedTo: inc.assignedTo?._id || '',
      resolutionNotes: inc.resolutionNotes || '',
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/incidents/${editing._id}`, {
        status: editForm.status,
        severity: editForm.severity,
        assignedTo: editForm.assignedTo || null,
        resolutionNotes: editForm.resolutionNotes,
      });
      showToast(`Incident ${editing.incidentId} updated.`, 'success');
      setEditing(null);
      await fetchIncidents();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update incident.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (inc) => {
    if (!window.confirm(`Delete incident ${inc.incidentId}?`)) return;
    try {
      await api.delete(`/incidents/${inc._id}`);
      showToast(`Incident ${inc.incidentId} deleted.`, 'success');
      await fetchIncidents();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete incident.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Incident Management</h1>
          <p className="mt-1 text-sm text-slate-400">
            Review automatic threshold alerts (deduplicated per server/metric) and manual incidents.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={fetchIncidents} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Report Incident
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search incident ID, title, or description..."
          className="input-dark flex-1"
        />
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="select-dark"
        >
          <option value="All">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="select-dark">
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Investigating">Investigating</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        {loading ? (
          <LoadingState message="Loading incidents..." />
        ) : error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={fetchIncidents} />
          </div>
        ) : incidents.length === 0 ? (
          <EmptyState
            title="No incidents found"
            description="No incidents match the selected filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-borderline bg-surface/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Incident</th>
                  <th className="px-4 py-3">Server</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Resolved</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {incidents.map((inc) => (
                  <tr key={inc._id} className="transition hover:bg-elevated/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-400">{inc.incidentId}</span>
                        {inc.isAutoGenerated && (
                          <span
                            className="inline-flex items-center gap-1 rounded border border-purple-500/30 bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-300"
                            title="Automatically generated when threshold was exceeded"
                          >
                            <Bot className="h-3 w-3" />
                            AUTO
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-medium text-white">{inc.title}</p>
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-400">
                        {inc.description}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-slate-200">
                        {inc.server?.name || 'Deleted server'}
                      </p>
                      {inc.metricType && inc.metricType !== 'Manual' && (
                        <p className="font-mono text-[11px] text-slate-400">
                          {inc.metricType}
                          {inc.metricValue !== null ? `: ${inc.metricValue}%` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={inc.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={inc.status} showDot />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {inc.assignedTo?.name || (
                        <span className="italic text-slate-500">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatDateTime(inc.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatDateTime(inc.resolvedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(inc)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-elevated hover:text-amber-300"
                          title="Update / Assign / Resolve"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(inc)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/15 hover:text-red-400"
                            title="Delete Incident"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      {/* Create Manual Incident Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Report Manual Incident"
        subtitle="Log an infrastructure issue and optionally assign it to an engineer."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label-dark">Incident Title *</label>
            <input
              type="text"
              className="input-dark"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              placeholder="Intermittent 502 errors on API gateway"
              required
            />
          </div>
          <div>
            <label className="label-dark">Description *</label>
            <textarea
              rows={3}
              className="input-dark"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Describe impact, symptoms, and initial observations..."
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-dark">Affected Server *</label>
              <select
                className="select-dark w-full"
                value={createForm.server}
                onChange={(e) => setCreateForm({ ...createForm, server: e.target.value })}
                required
              >
                <option value="">Select server...</option>
                {servers.map((srv) => (
                  <option key={srv._id} value={srv._id}>
                    {srv.name} ({srv.serverId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-dark">Severity *</label>
              <select
                className="select-dark w-full"
                value={createForm.severity}
                onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value })}
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-dark">Assign To</label>
            <select
              className="select-dark w-full"
              value={createForm.assignedTo}
              onChange={(e) => setCreateForm({ ...createForm, assignedTo: e.target.value })}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 border-t border-borderline pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update / Triage Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Manage ${editing.incidentId}` : ''}
        subtitle={editing?.title}
      >
        {editing && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-dark">Status</label>
                <select
                  className="select-dark w-full"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                >
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="label-dark">Severity</label>
                <select
                  className="select-dark w-full"
                  value={editForm.severity}
                  onChange={(e) => setEditForm({ ...editForm, severity: e.target.value })}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label-dark">Assigned Engineer</label>
              <select
                className="select-dark w-full"
                value={editForm.assignedTo}
                onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-dark">Resolution Notes</label>
              <textarea
                rows={3}
                className="input-dark"
                value={editForm.resolutionNotes}
                onChange={(e) => setEditForm({ ...editForm, resolutionNotes: e.target.value })}
                placeholder="Document root cause and mitigation steps..."
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-borderline pt-4">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Updating...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default IncidentsPage;
