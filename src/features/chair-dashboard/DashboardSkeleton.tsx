/** Shown while the dashboard loads. */
export default function DashboardSkeleton() {
  return (
    <div className="stack g24" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton" style={{ height: 36, width: 380 }} />
      <div className="skeleton" style={{ height: 180 }} />
      <div className="grid cols-6" style={{ gap: 16 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton" style={{ height: 120 }} />
        ))}
      </div>
      <div className="grid cols-8-4">
        <div className="skeleton" style={{ height: 360 }} />
        <div className="skeleton" style={{ height: 360 }} />
      </div>
    </div>
  );
}
