import "./dashboard.css";

export default function DashboardLoading() {
  return <div className="dashboard-overview dashboard-loading" role="status" aria-busy="true">
    <span className="sr-only">Loading dashboard</span>
    <div className="dashboard-loading-heading" aria-hidden="true"/>
    <div className="dashboard-hero dashboard-loading-hero" aria-hidden="true"/>
    <div className="dashboard-widgets" aria-hidden="true">
      <div className="dashboard-widget dashboard-loading-card"/>
      <div className="dashboard-widget dashboard-loading-card"/>
    </div>
  </div>;
}
