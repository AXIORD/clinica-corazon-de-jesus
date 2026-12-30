import type { CSSProperties } from 'react'
import { STATS } from './data'

export function Stats() {
  return (
    <section aria-label="La clínica en cifras" className="relative pb-2 pt-8 sm:pt-10 lg:pt-12">
      <div className="landing-container">
        <dl className="landing-reveal landing-glass grid grid-cols-2 gap-x-5 gap-y-8 rounded-[28px] px-6 py-8 sm:rounded-[34px] sm:px-8 sm:py-9 lg:grid-cols-4 lg:gap-x-0 lg:gap-y-0" data-reveal>
          {STATS.map((stat, index) => (
            <div
              key={stat.label}
              className="landing-reveal flex flex-col border-brand-900/10 lg:border-l lg:px-7 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
              data-reveal
              style={{ '--reveal-delay': `${index * 70}ms` } as CSSProperties}
            >
              <dt className="order-2 mt-2.5 max-w-[24ch] text-[12.5px] font-medium leading-[1.45] text-ink-soft">
                {stat.label}
              </dt>
              <dd className="order-1 font-display text-[40px] font-bold leading-none tracking-[-0.05em] text-brand-950 tabular-nums sm:text-[48px]">
                {stat.value}
                {stat.unit && (
                  <span className="ml-1 text-[0.52em] font-semibold tracking-[-0.02em] text-coral-500">
                    {stat.unit}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
