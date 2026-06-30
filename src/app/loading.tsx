export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 animate-pulse">
      <header className="bg-white border-b border-slate-200 h-16" />
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-slate-200 rounded-xl h-20" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-slate-200 rounded-xl h-52" />
          ))}
        </div>
      </main>
    </div>
  )
}
