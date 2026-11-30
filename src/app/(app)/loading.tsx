export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Yükleniyor" className="pt-2">
      <div className="flex gap-3.5 overflow-hidden px-3 py-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <div className="skeleton size-[68px] rounded-full" />
            <div className="skeleton h-2.5 w-12 rounded" />
          </div>
        ))}
      </div>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="mt-3">
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            <div className="skeleton size-8 rounded-full" />
            <div className="skeleton h-3 w-28 rounded" />
          </div>
          <div className="skeleton aspect-[4/5] w-full" />
          <div className="space-y-2 px-3 pt-3">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton h-3 w-64 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
