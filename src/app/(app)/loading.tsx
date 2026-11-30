export default function AppLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[#272727]" />
          <div className="h-8 w-64 rounded-lg bg-[#181818]" />
          <div className="h-4 w-80 rounded bg-[#181818]" />
        </div>
        <div className="h-9 w-36 rounded-lg bg-[#272727]" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card h-24 animate-pulse p-4">
            <div className="h-3 w-20 rounded bg-[#272727]" />
            <div className="mt-3 h-7 w-12 rounded bg-[#272727]" />
            <div className="mt-2 h-3 w-24 rounded bg-[#1f1f1f]" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card h-64 animate-pulse p-6">
            <div className="h-4 w-40 rounded bg-[#272727]" />
            <div className="mt-2 h-3 w-52 rounded bg-[#1f1f1f]" />
            <div className="mt-6 h-36 rounded-xl bg-[#1f1f1f]" />
          </div>
        ))}
      </div>
    </div>
  );
}
