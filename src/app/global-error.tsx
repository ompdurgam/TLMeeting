"use client";

/** Last resort: the page frame itself failed, so nothing from the app's theme is available. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, padding: 16, textAlign: "center" }}>
        <main>
          <h1>Something went wrong</h1>
          <p>The portal could not be loaded. Try again, or call the help desk.</p>
          <p>Ref: {error.digest ?? "TL-GLOBAL-ERR"}</p>
          <button onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}
