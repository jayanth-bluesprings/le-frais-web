import client from './client';

function buildParams(dateRange) {
  if (!dateRange) return {};
  const { start, end } = dateRange;
  return {
    startDate: start?.toISOString(),
    endDate:   end?.toISOString(),
  };
}

export const analyticsApi = {
  revenueSummary:    (dr) => client.get('/backoffice/analytics/revenue-summary',   { params: buildParams(dr) }).then(r => r.data.data),
  hourly:            (dr) => client.get('/backoffice/analytics/hourly',             { params: buildParams(dr) }).then(r => r.data.data),
  mealTime:          (dr) => client.get('/backoffice/analytics/meal-time',          { params: buildParams(dr) }).then(r => r.data.data),
  topItems:          (dr) => client.get('/backoffice/analytics/top-items',          { params: buildParams(dr) }).then(r => r.data.data),
  categoryBreakdown: (dr) => client.get('/backoffice/analytics/category-breakdown', { params: buildParams(dr) }).then(r => r.data.data),
  orderLifecycle:    (dr) => client.get('/backoffice/analytics/order-lifecycle',    { params: buildParams(dr) }).then(r => r.data.data),
  discountsTax:      (dr) => client.get('/backoffice/analytics/discounts-tax',      { params: buildParams(dr) }).then(r => r.data.data),
};
