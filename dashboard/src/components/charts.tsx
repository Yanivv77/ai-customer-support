import { useState, type CSSProperties } from "react"

import { formatDay, formatWeekday, sectionLabel } from "@/lib/format"
import type { DayBucket } from "@/lib/metrics"
import type { TopicCount } from "@/lib/types"
import { cn } from "@/lib/utils"

function niceMax(value: number) {
  const steps = [4, 6, 8, 10, 12, 16, 20, 30, 40, 50, 60, 80, 100]
  return steps.find((step) => step >= value) ?? Math.ceil(value / 50) * 50
}

/** How many emails one cell stands for, so a busy inbox still reads as cells and not as noise. */
function cellUnit(max: number, mostCells: number) {
  return [1, 2, 5, 10, 20, 50].find((unit) => max / unit <= mostCells && max % unit === 0) ?? max / 10
}

const cells = (count: number) => ({ "--cells": count }) as CSSProperties

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn("h-2 w-3 rounded-[1px]", className)} aria-hidden />
      {label}
    </span>
  )
}

// One pixel short, so rounding never lights a sliver of the next cell. The gap between cells hides it.
const extent = (value: number, max: number) => (value > 0 ? `calc(${(value / max) * 100}% - 1px)` : "0px")

/** Emails per day as charge cells: answered by the AI at the base, handed to a person on top. */
export function VolumeChart({ days }: { days: DayBucket[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(1, ...days.map((day) => day.answered + day.escalated)))
  const unit = cellUnit(max, 20)
  const ticks = [max, max / 2, 0]
  const share = (value: number) => `${(value / max) * 100}%`

  return (
    <figure className="px-5 pt-5 pb-5">
      <div className="relative h-60" onMouseLeave={() => setActive(null)}>
        {ticks.map((tick, index) => (
          <span
            key={tick}
            className="absolute left-0 w-5 -translate-y-1/2 text-right font-mono text-[11px] text-muted-foreground tabular-nums"
            style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
            aria-hidden
          >
            {tick}
          </span>
        ))}

        <div className="absolute inset-y-0 right-0 left-8 flex">
          {days.map((day, index) => {
            const total = day.answered + day.escalated
            const edge = index < 2 ? "left-0" : index > days.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2"
            return (
              <button
                key={day.date.toISOString()}
                type="button"
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                aria-label={`${formatWeekday(day.date)}: ${day.answered} answered by AI, ${day.escalated} handed to a person`}
                className="group relative h-full flex-1 cursor-default px-[1.5px] outline-none"
              >
                <span
                  className={cn(
                    "relative block h-full cells-y transition-opacity duration-150",
                    active !== null && active !== index && "opacity-45"
                  )}
                  style={cells(max / unit)}
                >
                  <span className="absolute inset-0 bg-cell" />
                  <span
                    className="absolute inset-0 origin-bottom animate-grow"
                    style={{ animationDelay: `${index * 25}ms` }}
                  >
                    <span className="absolute inset-x-0 bottom-0 bg-chart-1" style={{ height: extent(day.answered, max) }} />
                    <span
                      className="absolute inset-x-0 bg-chart-2"
                      style={{ bottom: extent(day.answered, max), height: extent(day.escalated, max) }}
                    />
                  </span>
                </span>
                <span className="pointer-events-none absolute -inset-y-1 inset-x-0 rounded-sm group-focus-visible:ring-2 group-focus-visible:ring-ring" />

                {active === index && (
                  <span
                    role="tooltip"
                    className={cn(
                      "pointer-events-none absolute z-10 mb-2 w-max rounded-lg border bg-popover px-3 py-2.5 text-left text-xs shadow-float",
                      edge
                    )}
                    style={{ bottom: `min(${share(total)}, calc(100% - 5rem))` }}
                  >
                    <span className="block font-medium text-foreground">{formatWeekday(day.date)}</span>
                    <span className="mt-2 flex items-center justify-between gap-6 text-muted-foreground">
                      <LegendItem className="bg-chart-1" label="Answered by AI" />
                      <span className="font-mono text-foreground tabular-nums">{day.answered}</span>
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-6 text-muted-foreground">
                      <LegendItem className="bg-chart-2" label="Handed to a person" />
                      <span className="font-mono text-foreground tabular-nums">{day.escalated}</span>
                    </span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex pl-8" aria-hidden>
        {days.map((day, index) => (
          <span key={day.date.toISOString()} className="flex w-0 flex-1 justify-center text-[11px] whitespace-nowrap text-muted-foreground">
            {(days.length - 1 - index) % 3 === 0 ? formatDay(day.date) : ""}
          </span>
        ))}
      </div>

      <figcaption className="mt-4 flex flex-wrap gap-x-5 gap-y-1 pl-8 text-xs text-muted-foreground">
        <LegendItem className="bg-chart-1" label="Answered by AI" />
        <LegendItem className="bg-chart-2" label="Handed to a person" />
        <span className="sm:ml-auto">{unit === 1 ? "1 cell is 1 email" : `1 cell is ${unit} emails`}</span>
      </figcaption>
    </figure>
  )
}

/** One row of charge cells: answered by the AI, then handed to a person. The text next to it says the numbers. */
export function CellStrip({ answered, escalated }: { answered: number; escalated: number }) {
  const total = answered + escalated
  const unit = [1, 2, 5, 10, 20, 50].find((size) => total / size <= 60) ?? total / 60
  return (
    <div className="relative h-4 w-full cells-x" style={cells(total / unit)} aria-hidden>
      <span className="absolute inset-0 origin-left animate-[grow-x_0.9s_var(--ease-out)_both]">
        <span className="absolute inset-y-0 left-0 bg-chart-1" style={{ width: extent(answered, total) }} />
        <span className="absolute inset-y-0 bg-chart-2" style={{ left: extent(answered, total), width: extent(escalated, total) }} />
      </span>
    </div>
  )
}

/** Tickets per topic, in the same cells and colours as the volume chart. */
export function TopicBars({ topics }: { topics: TopicCount[] }) {
  const max = Math.max(1, ...topics.map((topic) => topic.total))
  const unit = [1, 2, 5, 10, 20, 50].find((size) => max / size <= 40) ?? max / 40
  return (
    <ul className="flex flex-col gap-5 px-5 pt-5 pb-5">
      {topics.map((topic, index) => (
        <li key={topic.section}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{sectionLabel(topic.section)}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {Math.round((topic.answered / topic.total) * 100)}% by AI
              <span className="ml-3 inline-block min-w-5 text-right text-sm font-medium text-foreground">{topic.total}</span>
            </span>
          </div>
          <div className="relative mt-2 h-3 cells-x" style={cells(max / unit)}>
            <span className="absolute inset-0 bg-cell" />
            <span
              className="absolute inset-0 origin-left animate-[grow-x_0.6s_var(--ease-out)_both]"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <span className="absolute inset-y-0 left-0 bg-chart-1" style={{ width: extent(topic.answered, max) }} />
              <span
                className="absolute inset-y-0 bg-chart-2"
                style={{ left: extent(topic.answered, max), width: extent(topic.total - topic.answered, max) }}
              />
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}
