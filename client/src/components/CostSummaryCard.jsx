import { useCallback, useEffect, useState } from 'react';
import { DollarSign, TrendingUp, PiggyBank, FlaskConical, RefreshCw, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from './StatusBadge';

const ENV_COLORS = {
  Production: '#a855f7',
  Testing: '#06b6d4',
  Development: '#6366f1',
};

const formatCurrency = (amount, currency = 'USD') => {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '$0.00';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `$${numeric.toFixed(2)}`;
  }
};

const CostTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-borderline bg-[#0c1324] px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-medium text-slate-300">{label}</p>}
      <p className="font-mono font-semibold text-emerald-300">
        {formatCurrency(payload[0].value, currency)} / mo
      </p>
    </div>
  );
};

const CostSummaryCard = () => {
  const [costData, setCostData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/costs');
      setCostData(res.data.data || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load simulated cloud cost estimates.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCosts();
  }, [fetchCosts]);

  const currency = costData?.currency || 'USD';
  const byEnvironment = costData?.byEnvironment || [];
  const recommendations = costData?.recommendations || [];

  return (
    <section className="panel p-5">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-white">Cloud Cost Summary</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
              <FlaskConical className="h-3 w-3" />
              Simulated Estimate
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Estimated monthly cloud spend by environment and right-sizing recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchCosts}
          disabled={loading}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Costs
        </button>
      </div>

      {loading && !costData ? (
        <div className="py-10 text-center text-xs text-slate-400">
          Loading simulated cost analytics...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-5 text-center text-xs text-amber-200">
          <p>{error}</p>
          <p className="mt-1 text-[11px] text-amber-200/70">
            Requires the <code>GET /api/dashboard/costs</code> endpoint from the cloud monitoring module.
          </p>
        </div>
      ) : !costData ? (
        <div className="py-8 text-center text-xs text-slate-500">
          No simulated cost data available yet.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Cost KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-borderline bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Monthly Cost</span>
                <DollarSign className="h-4 w-4 text-blue-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {formatCurrency(costData.totalMonthlyCost, currency)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Current simulated run rate</p>
            </div>

            <div className="rounded-xl border border-borderline bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Projected Annual Cost</span>
                <TrendingUp className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {formatCurrency(costData.projectedAnnualCost, currency)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">12-month linear projection</p>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-300/90">
                <span>Potential Monthly Savings</span>
                <PiggyBank className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-300">
                {formatCurrency(costData.potentialMonthlySavings, currency)}
              </p>
              <p className="mt-1 text-[11px] text-emerald-200/70">
                {recommendations.length} right-sizing opportunit
                {recommendations.length === 1 ? 'y' : 'ies'}
              </p>
            </div>
          </div>

          {/* Environment Chart + Recommendations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-borderline bg-surface p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
                Cost Breakdown by Environment
              </h3>
              <div className="h-56">
                {byEnvironment.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-500">
                    No environment cost records found.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byEnvironment}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2a45" />
                      <XAxis dataKey="environment" stroke="#64748b" tick={{ fontSize: 11 }} />
                      <YAxis
                        stroke="#64748b"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(val) => `$${val}`}
                      />
                      <Tooltip content={<CostTooltip currency={currency} />} />
                      <Bar dataKey="monthlyCost" name="Monthly Cost" radius={[4, 4, 0, 0]}>
                        {byEnvironment.map((entry) => (
                          <Cell
                            key={entry.environment}
                            fill={ENV_COLORS[entry.environment] || '#3b82f6'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-borderline bg-surface p-4">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Right-Sizing Recommendations
                </h3>
              </div>
              {recommendations.length === 0 ? (
                <div className="flex h-56 items-center justify-center text-xs text-slate-500">
                  All servers appear appropriately sized right now.
                </div>
              ) : (
                <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {recommendations.map((rec) => (
                    <div
                      key={`${rec.serverId}-${rec.currentTier}`}
                      className="rounded-lg border border-borderline bg-card/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-xs font-semibold text-white">
                              {rec.name}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {rec.serverId}
                            </span>
                            {rec.environment && <StatusBadge value={rec.environment} />}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400">{rec.reason}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-xs font-semibold text-emerald-300">
                            Save {formatCurrency(rec.estimatedMonthlySavings, currency)}/mo
                          </p>
                          <p className="font-mono text-[10px] text-slate-500">{rec.currentTier}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default CostSummaryCard;
