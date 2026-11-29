export const GEO_DATA = Object.fromEntries(
  Object.entries(COUNTRY_NAMES).map(([code, data]) => [
    code,
    {
      code,
      ...data,
      estimated_audience: 0,
      market_opportunity: "Unknown",
      demand_signals: { trend: "Unavailable" },
      estimated_monthly_potential_inr: "N/A"
    }
  ])
);
