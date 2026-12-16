export default function Home() {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-24 md:px-12">
      <section className="grid grid-cols-1 gap-16 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
            <span className="text-indigo-300">01</span> / Aura Flowing
          </p>
          <h1 className="mt-6 font-serif text-[clamp(3rem,9vw,7.5rem)] leading-[0.95] tracking-[-0.03em] text-ink-100">
            墨、藍、流、間
          </h1>
          <p className="mt-8 max-w-[65ch] text-[1.125rem] leading-relaxed text-ink-300">
            互動展示專案為核心的接案作品集。這個頁面是應用骨架的 smoke 頁：
            驗證 token、字體與 Workers runtime 都已接線。
          </p>
        </div>
        <div className="flex items-start justify-end md:col-span-5">
          <div
            className="seal flex h-[44px] w-[44px] rotate-[-3deg] flex-col items-center justify-center bg-vermilion font-mono text-[0.8125rem] font-semibold leading-none text-sumi-900"
            aria-label="AURA FLOWING seal"
          >
            <span>A</span>
            <span>F</span>
          </div>
        </div>
      </section>

      <hr className="mt-24 border-sumi-600" />

      <section className="mt-24" data-motion="permeate">
        <h2 className="font-serif text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.15] text-ink-100">
          色票
        </h2>
        <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['sumi-900', 'bg-sumi-900'],
            ['sumi-800', 'bg-sumi-800'],
            ['indigo-800', 'bg-indigo-800'],
            ['indigo-300', 'bg-indigo-300'],
            ['vermilion', 'bg-vermilion'],
            ['paper', 'bg-paper'],
          ].map(([label, className]) => (
            <li key={label} className="border border-sumi-600">
              <div className={`h-16 w-full ${className}`} />
              <p className="p-3 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
                {label}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24" data-motion="current">
        <h2 className="font-serif text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.15] text-ink-100">
          字級
        </h2>
        <dl className="mt-8 space-y-6">
          <div>
            <dt className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
              display
            </dt>
            <dd className="font-serif text-[clamp(3rem,9vw,7.5rem)] leading-[0.95] text-ink-100">
              Aa 墨
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
              body
            </dt>
            <dd className="font-sans text-[1rem] leading-relaxed text-ink-300">
              以互動展示專案為核心的接案作品集網站。
            </dd>
          </div>
        </dl>
      </section>

      <footer className="mt-24 border-t border-sumi-600 pt-8">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.16em] text-ink-500">
          skeleton · payload 3.x · opennext · workers
        </p>
      </footer>
    </main>
  )
}
