import type { CSSProperties } from 'react'
import { STATS } from './data'

export function Stats() {
  return (
    <section aria-label="La clínica en cifras" className="relative pb-0 pt-6 sm:pt-9">
      <div className="landing-container">
        <dl
          className="landing-reveal landing-glass grid grid-cols-2 gap-x-5 gap-y-6 rounded-[26px] px-5 py-6 sm:rounded-[34px] sm:px-8 sm:py-9 lg:grid-cols-4 lg:gap-x-0 lg:gap-y-0"
          data-reveal
        >
          {STATS.map((stat, index) => (
            <div
              key={stat.label}
              className="landing-reveal flex flex-col border-brand-900/10 lg:border-l lg:px-7 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
              data-reveal
              style={{ '--reveal-delay': `${index * 70}ms` } as CSSProperties}
            >
              <dt className="order-2 mt-2 max-w-[24ch] text-[12px] font-medium leading-[1.4] text-ink-soft sm:mt-2.5 sm:text-[12.5px] sm:leading-[1.45]">
                {stat.label}
              </dt>
              <dd className="order-1 font-display text-[34px] font-bold leading-none tracking-[-0.05em] text-brand-950 tabular-nums sm:text-[46px]">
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
