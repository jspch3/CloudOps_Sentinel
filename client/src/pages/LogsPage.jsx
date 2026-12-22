import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ArrowUpDown, Search, Download } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { formatDateTime } from '../utils/formatters';
import { exportToCsv, exportToJson } from '../utils/exportData';

const PAGE_SIZE = 20;

const LogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All');
  const [server, setServer] = useState('All');
  const [sort, setSort] = useState('desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/logs', {
        params: { search, level, server, sort, page, limit: PAGE_SIZE },
      });
      const nextTotalPages = res.data.totalPages || 1;
      if (page > nextTotalPages) {
        setPage(nextTotalPages);
        return;
      }
      setLogs(res.data.data || []);
      setTotal(res.data.total ?? (res.data.data?.length || 0));
      setTotalPages(nextTotalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch logs.'));
    } finally {
      setLoading(false);
    }
  }, [search, level, server, sort, page]);

  useEffect(() => {
    const t = setTimeout(fetchLogs, 200);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  useEffect(() => {
    api
      .get('/servers', { params: { limit: 100 } })
      .then((res) => setServers(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleExportCsv = () => {
    exportToCsv(
      logs,
      [
        { header: 'Timestamp', accessor: (log) => log.timestamp || '' },
        { header: 'Level', accessor: (log) => log.level || '' },
        { header: 'Server', accessor: (log) => log.server?.name || log.serverName || 'Global' },
        { header: 'Application', accessor: (log) => log.appName || '' },
        { header: 'Source', accessor: (log) => log.source || '' },
        { header: 'Simulated', accessor: (log) => Boolean(log.isSimulated) },
        { header: 'Message', accessor: (log) => log.message || '' },
        { header: 'Metadata', accessor: (log) => log.metadata || '' },
      ],
      'cloudops-logs.csv'
    );
  };

  const handleExportJson = () => {
    exportToJson(logs, 'cloudops-logs.json');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Centralized Logs</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search and filter simulated application, monitoring, deployment, and incident logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={logs.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={logs.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button type="button" onClick={fetchLogs} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search log message, app name, or server..."
            className="input-dark pl-9"
          />
        </div>

        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setPage(1);
          }}
          className="select-dark"
        >
          <option value="All">All Levels</option>
          <option value="ERROR">ERROR</option>
          <option value="WARNING">WARNING</option>
          <option value="INFO">INFO</option>
          <option value="DEBUG">DEBUG</option>
        </select>

        <select
          value={server}
          onChange={(e) => {
            setServer(e.target.value);
            setPage(1);
          }}
          className="select-dark"
        >
          <option value="All">All Servers</option>
          {servers.map((srv) => (
            <option key={srv._id} value={srv._id}>
              {srv.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setSort((prev) => (prev === 'desc' ? 'asc' : 'desc'));
            setPage(1);
          }}
          className="btn-secondary whitespace-nowrap"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sort === 'desc' ? 'Newest First' : 'Oldest First'}
        </button>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        {loading ? (
          <LoadingState message="Querying centralized logs..." />
        ) : error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={fetchLogs} />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState title="No log entries found" description="Try broadening your search filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-borderline bg-surface/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Server</th>
                  <th className="px-4 py-3">Application</th>
                  <th className="px-4 py-3">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {logs.map((log) => (
                  <tr
                    key={log._id}
                    onClick={() => setSelectedLog(log)}
                    className="cursor-pointer transition hover:bg-elevated/60"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-400">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge value={log.level} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-300">
                      {log.server?.name || log.serverName || 'Global'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-cyan-300">
                      {log.appName}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-200">
                      <span className="line-clamp-1">{log.message}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && logs.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={PAGE_SIZE}
            count={logs.length}
            onPageChange={setPage}
            itemLabel="logs"
          />
        )}
      </div>

      {/* Log Detail Modal */}
      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Log Entry Details"
        subtitle={selectedLog ? formatDateTime(selectedLog.timestamp) : ''}
        maxWidth="max-w-xl"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={selectedLog.level} />
              <span className="rounded-full border border-borderline bg-surface px-2.5 py-0.5 text-slate-300">
                Source: {selectedLog.source}
              </span>
              {selectedLog.isSimulated && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-300">
                  Simulated
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-borderline bg-surface p-3.5">
              <div>
                <p className="text-slate-500">Server</p>
                <p className="mt-0.5 font-medium text-slate-200">
                  {selectedLog.server?.name || selectedLog.serverName || 'Global'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Application</p>
                <p className="mt-0.5 font-mono text-cyan-300">{selectedLog.appName}</p>
              </div>
            </div>

            <div>
              <p className="label-dark">Message</p>
              <pre className="whitespace-pre-wrap rounded-xl border border-borderline bg-[#060a14] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
                {selectedLog.message}
              </pre>
            </div>

            {selectedLog.metadata && (
              <div>
                <p className="label-dark">Metadata</p>
                <pre className="overflow-x-auto rounded-xl border border-borderline bg-[#060a14] p-3.5 font-mono text-xs text-slate-300">
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LogsPage;
