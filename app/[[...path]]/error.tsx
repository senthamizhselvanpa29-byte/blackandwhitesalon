'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap section">
      <h1>We couldn’t load this page.</h1>
      <button className="btn" onClick={reset}>
        Try again · மீண்டும் முயற்சிக்கவும்
      </button>
    </main>
  )
}
