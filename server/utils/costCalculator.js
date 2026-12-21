/**
 * Simulated cloud infrastructure cost calculator.
 * Estimates monthly USD spend using instance tier and region multipliers.
 *
 * IMPORTANT: Prices are fictional educational estimates and do NOT reflect
 * live AWS, Azure, or GCP billing APIs.
 */
const INSTANCE_HOURLY_USD = {
  't3.small': 0.024,
  't3.medium': 0.048,
  't3.large': 0.096,
  'm6i.xlarge': 0.192,
};

const REGION_MULTIPLIER = {
  'us-east-1': 1.0,
  'eu-west-1': 1.08,
  'ap-south-1': 1.05,
};

const HOURS_PER_MONTH = 730;
const ROUND_2 = (n) => Math.round(n * 100) / 100;

/**
 * Infers a reasonable default instance type from server environment when omitted.
 */
const inferInstanceType = (environment = 'Production') => {
  if (environment === 'Production') return 't3.large';
  if (environment === 'Testing') return 't3.medium';
  return 't3.small';
};

/**
 * Calculates estimated monthly cost (USD) for a single simulated server.
 * Offline servers only incur ~10% baseline storage retention cost.
 */
const estimateServerMonthlyCost = ({
  instanceType,
  environment = 'Production',
  region = 'ap-south-1',
  status = 'Healthy',
}) => {
  const tier = INSTANCE_HOURLY_USD[instanceType] ? instanceType : inferInstanceType(environment);
  const hourly = INSTANCE_HOURLY_USD[tier];
  const regionFactor = REGION_MULTIPLIER[region] || 1.0;
  const baseMonthly = hourly * HOURS_PER_MONTH * regionFactor;

  if (status === 'Offline') {
    return ROUND_2(baseMonthly * 0.1);
  }
  return ROUND_2(baseMonthly);
};

/**
 * Computes fleet-wide simulated cost breakdown and identifies right-sizing opportunities.
 */
const calculateFleetCostSummary = (servers = []) => {
  const byEnvironment = {
    Production: 0,
    Testing: 0,
    Development: 0,
  };
  const byRegion = {};
  const recommendations = [];
  let totalMonthlyCost = 0;

  for (const srv of servers) {
    const tier = srv.instanceType || inferInstanceType(srv.environment);
    const monthlyCost =
      typeof srv.estimatedMonthlyCost === 'number' && srv.estimatedMonthlyCost > 0
        ? srv.estimatedMonthlyCost
        : estimateServerMonthlyCost({
            instanceType: tier,
            environment: srv.environment,
            region: srv.region,
            status: srv.status,
          });

    totalMonthlyCost += monthlyCost;
    if (byEnvironment[srv.environment] !== undefined) {
      byEnvironment[srv.environment] += monthlyCost;
    }
    const regionKey = srv.region || 'ap-south-1';
    byRegion[regionKey] = (byRegion[regionKey] || 0) + monthlyCost;

    // Identify idle/underutilized online nodes suitable for downsizing
    const isUnderutilized =
      srv.status !== 'Offline' &&
      srv.cpuUtilization < 30 &&
      srv.memoryUtilization < 45 &&
      tier !== 't3.small';

    if (isUnderutilized) {
      recommendations.push({
        serverId: srv.serverId,
        name: srv.name,
        currentTier: tier,
        environment: srv.environment,
        reason: `Low simulated utilization (CPU ${srv.cpuUtilization}%, RAM ${srv.memoryUtilization}%)`,
        estimatedMonthlySavings: ROUND_2(monthlyCost * 0.4),
      });
    } else if (srv.status === 'Offline') {
      recommendations.push({
        serverId: srv.serverId,
        name: srv.name,
        currentTier: tier,
        environment: srv.environment,
        reason: 'Offline node still incurring simulated baseline storage retention cost',
        estimatedMonthlySavings: ROUND_2(monthlyCost),
      });
    }
  }

  const potentialMonthlySavings = ROUND_2(
    recommendations.reduce((sum, rec) => sum + rec.estimatedMonthlySavings, 0)
  );

  return {
    currency: 'USD',
    isSimulated: true,
    totalMonthlyCost: ROUND_2(totalMonthlyCost),
    projectedAnnualCost: ROUND_2(totalMonthlyCost * 12),
    potentialMonthlySavings,
    byEnvironment: Object.entries(byEnvironment).map(([environment, monthlyCost]) => ({
      environment,
      monthlyCost: ROUND_2(monthlyCost),
    })),
    byRegion: Object.entries(byRegion).map(([region, monthlyCost]) => ({
      region,
      monthlyCost: ROUND_2(monthlyCost),
    })),
    recommendations,
  };
};

module.exports = {
  INSTANCE_HOURLY_USD,
  REGION_MULTIPLIER,
  inferInstanceType,
  estimateServerMonthlyCost,
  calculateFleetCostSummary,
};
