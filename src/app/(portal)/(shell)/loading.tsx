/** Route-level skeleton shown while a screen's data loads. */
export default function Loading() {
  return (
    <div className="stack g24" aria-busy="true" aria-label="Loading">
      <div className="stack g8">
        <span className="skeleton" style={{ width: 220, height: 32 }} />
        <span className="skeleton" style={{ width: 420, maxWidth: "100%", height: 18 }} />
      </div>
      <div className="grid cols-4">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="skeleton" style={{ height: 116, borderRadius: 12 }} />
        ))}
      </div>
      <span className="skeleton" style={{ height: 320, borderRadius: 12 }} />
    </div>
  );
}
