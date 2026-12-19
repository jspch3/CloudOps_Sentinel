import { useCallback, useEffect, useState } from 'react';
import { Shield, Users, Sliders, Check, FlaskConical } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import { LoadingState } from '../components/StateViews';

const SettingsPage = () => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [thresholds, setThresholds] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const loadSettingsData = useCallback(async () => {
    try {
      const statsRes = await api.get('/dashboard/stats');
      setThresholds(statsRes.data.data?.thresholds || null);
    } catch {
      // Ignore if dashboard endpoint temporarily fails
    }

    if (isAdmin) {
      setLoadingUsers(true);
      try {
        const res = await api.get('/auth/users');
        setUsers(res.data.data || []);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load user list.'), 'error');
      } finally {
        setLoadingUsers(false);
      }
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  const handleRoleToggle = async (targetUser) => {
    const nextRole = targetUser.role === 'ADMIN' ? 'ENGINEER' : 'ADMIN';
    try {
      await api.put(`/auth/users/${targetUser._id}/role`, { role: nextRole });
      showToast(`Updated ${targetUser.name}'s role to ${nextRole}.`, 'success');
      await loadSettingsData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update role.'), 'error');
    }
  };

  const permissions = [
    { label: 'View infrastructure, deployments, incidents & logs', admin: true, engineer: true },
    { label: 'Create simulated deployments', admin: true, engineer: true },
    { label: 'Create, assign, and resolve incidents', admin: true, engineer: true },
    { label: 'Register, edit, and delete servers', admin: true, engineer: false },
    { label: 'Delete incidents', admin: true, engineer: false },
    { label: 'Manage user roles & access', admin: true, engineer: false },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Settings &amp; Access</h1>
        <p className="mt-1 text-sm text-slate-400">
          Review your profile, monitoring alert thresholds, and role-based permissions.
        </p>
      </div>

      {/* Profile + Thresholds */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Shield className="h-4 w-4 text-blue-400" />
            Account Profile
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-borderline pb-2.5">
              <span className="text-slate-400">Full Name</span>
              <span className="font-medium text-white">{user?.name}</span>
            </div>
            <div className="flex items-center justify-between border-b border-borderline pb-2.5">
              <span className="text-slate-400">Email</span>
              <span className="font-mono text-xs text-slate-200">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between border-b border-borderline pb-2.5">
              <span className="text-slate-400">Job Title</span>
              <span className="text-slate-200">{user?.jobTitle || 'DevOps Engineer'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Assigned Role</span>
              <StatusBadge value={user?.role} />
            </div>
          </div>
        </div>

        <div className="panel p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Sliders className="h-4 w-4 text-cyan-400" />
            Configured Alert Thresholds
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Configured on the backend via environment variables in <code>server/.env</code>.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {['cpu', 'memory', 'disk'].map((metric) => (
              <div key={metric} className="rounded-xl border border-borderline bg-surface p-3.5">
                <p className="text-xs font-semibold uppercase text-slate-400">{metric}</p>
                <p className="mt-2 font-mono text-xs text-amber-300">
                  Warn &gt; {thresholds?.[metric]?.warning ?? (metric === 'disk' ? 80 : 75)}%
                </p>
                <p className="mt-1 font-mono text-xs text-red-400">
                  Crit &gt; {thresholds?.[metric]?.critical ?? 90}%
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="panel p-5">
        <h2 className="text-sm font-semibold text-white">Role-Based Access Control (RBAC)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="border-b border-borderline text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="pb-2.5">Capability</th>
                <th className="pb-2.5 text-center">ADMIN</th>
                <th className="pb-2.5 text-center">ENGINEER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {permissions.map((perm) => (
                <tr key={perm.label}>
                  <td className="py-2.5 text-slate-200">{perm.label}</td>
                  <td className="py-2.5 text-center">
                    {perm.admin ? (
                      <Check className="mx-auto h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-2.5 text-center">
                    {perm.engineer ? (
                      <Check className="mx-auto h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin User Management */}
      {isAdmin && (
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-borderline px-5 py-4 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-cyan-400" />
            User Management (Admin Only)
          </div>
          {loadingUsers ? (
            <LoadingState message="Loading registered accounts..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-borderline bg-surface/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-elevated/40">
                      <td className="px-5 py-3 font-medium text-white">{u.name}</td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-300">{u.email}</td>
                      <td className="px-5 py-3">
                        <StatusBadge value={u.role} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {u._id === user?._id ? (
                          <span className="text-xs text-slate-500">Current user</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRoleToggle(u)}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            Switch to {u.role === 'ADMIN' ? 'ENGINEER' : 'ADMIN'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Honest Simulation Disclaimer */}
      <div className="panel border-amber-500/25 bg-amber-500/5 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
          <FlaskConical className="h-4 w-4" />
          Educational Simulation Notice
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-amber-100/80">
          CloudOps Sentinel is a simulated DevOps monitoring platform built for educational and
          technical assessment purposes. It does not connect to AWS, Azure, GCP, Kubernetes, or
          real CI/CD runners. All server metrics, health changes, and deployment pipeline logs are
          generated safely within this application and persisted in MongoDB.
        </p>
      </div>
    </div>
  );
};

export default SettingsPage;
