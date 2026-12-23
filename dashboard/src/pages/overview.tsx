import { ArrowRight, CircleCheck, Inbox, Mail } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"

import { BayScene } from "@/components/bay-scene"
import { CellStrip, TopicBars, VolumeChart } from "@/components/charts"
import { CheckInboxButton, EmptyState, ErrorState, Page, Panel, PanelHeader, Skeleton, Stat, StatGroup } from "@/components/primitives"
import { StatusIcon } from "@/components/status-badge"
import { formatDuration, sectionLabel, timeAgo } from "@/lib/format"
import { fillDays, summarise } from "@/lib/metrics"
import { useEvents, useStats, useTicketList } from "@/lib/queries"
import { outcomeOf, type SupportEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

const DAYS = 14
const WAITING = { status: "escalated", q: "", limit: 5 } as const

/** Counts up to the value once, so a number landing reads as a result, not a jump. */
function useCountUp(target: number) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 700
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, now - start) / duration)
      setValue(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

type Trend = { text: string; good: boolean }

function CountUp({ value, format }: { value: number | null; format: (value: number) => string }) {
  const shown = useCountUp(value ?? 0)
  return value === null ? "–" : format(shown)
}

function Change({ trend }: { trend: Trend | null }) {
  if (!trend) return null
  return <span className={cn("mr-1.5 font-medium", trend.good ? "text-success" : "text-warning")}>{trend.text}</span>
}

function compare(current: number | null, previous: number | null, unit: "%" | "pts", higherIsBetter: boolean): Trend | null {
  if (current === null || previous === null || previous === 0) return null
  const change = unit === "%" ? ((current - previous) / previous) * 100 : (current - previous) * 100
  const rounded = Math.round(change)
  if (rounded === 0) return null
  return {
    text: `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}${unit === "%" ? "%" : " pts"}`,
    good: rounded > 0 === higherIsBetter,
  }
}

const FEED_TITLE = {
  answered: "Replied to the customer",
  escalated: "Handed to a person",
  skipped: "Skipped",
  failed: "Could not process",
  processing: "Working on a reply",
}

function FeedRow({ event }: { event: SupportEvent }) {
  const outcome = outcomeOf(event)
  return (
    <li className="flex gap-3 px-5 py-3">
      <StatusIcon status={outcome} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-3 text-sm">
          <span className="truncate font-medium">
            {FEED_TITLE[outcome]}
            {event.result?.section && <span className="font-normal text-muted-foreground"> · {sectionLabel(event.result.section)}</span>}
          </span>
          <time className="shrink-0 text-xs text-muted-foreground" dateTime={event.created_at}>
            {timeAgo(event.created_at)}
          </time>
        </p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">{event.error ?? event.result?.reason ?? ""}</p>
      </div>
    </li>
  )
}

type Week = { answered: number; handled: number }

function headline({ answered, handled }: Week) {
  if (handled === 0) return "No emails came in"
  return `The AI answered ${answered} of ${handled} ${handled === 1 ? "email" : "emails"}`
}

/** The last 7 days in one sentence. Keeps its size while `week` is loading, so nothing below it jumps. */
function Lead({ week }: { week?: Week }) {
  return (
    <header className="dark relative isolate flex min-h-56 flex-col justify-between gap-6 overflow-hidden rounded-xl bg-night p-5 text-white sm:p-6">
      <BayScene
        sizes="700px"
        className="absolute inset-y-0 right-0 -z-10 w-full max-w-[43rem] mask-l-from-45% opacity-35 sm:opacity-100"
        imageClassName="object-[50%_86%]"
      />
      <div className="max-w-xs xl:max-w-md">
        <div className="flex items-baseline gap-2 text-sm">
          <h1 className="font-medium">Overview</h1>
          <span className="text-white/75">Last 7 days</span>
        </div>
        <p className="mt-2 min-h-[2.2em] text-[1.75rem] leading-[1.1] font-medium tracking-[-0.02em] text-balance sm:text-[2rem]">
          {week && headline(week)}
        </p>
      </div>
      <div className="flex flex-col items-start gap-5 sm:max-w-xs xl:max-w-md">
        {week && week.handled > 0 && <CellStrip answered={week.answered} escalated={week.handled - week.answered} />}
        <CheckInboxButton />
      </div>
    </header>
  )
}

const viewAll =
  "flex shrink-0 items-center gap-1 rounded text-sm font-medium text-primary outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"

export function OverviewPage() {
  const stats = useStats()
  const events = useEvents(5)
  const waiting = useTicketList(WAITING)

  const volume = useMemo(() => (stats.data ? fillDays(stats.data.days, DAYS) : []), [stats.data])

  if (stats.error) {
    return (
      <Page>
        <Lead />
        <Panel>
          <ErrorState error={stats.error} onRetry={stats.refetch} />
        </Panel>
      </Page>
    )
  }

  if (!stats.data) {
    return (
      <Page>
        <Lead />
        <Skeleton className="h-[33rem] rounded-xl sm:h-66 xl:h-33" />
        <div className="grid gap-5 xl:grid-cols-3">
          <Skeleton className="h-96 rounded-xl xl:col-span-2" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Page>
    )
  }

  const current = summarise(stats.data.current)
  const previous = summarise(stats.data.previous)
  const hasVolume = volume.some((day) => day.answered + day.escalated > 0)
  const waitingCount = stats.data.waiting

  return (
    <Page>
      <Lead week={current} />

      <StatGroup className="sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Emails handled"
          value={<CountUp value={current.handled} format={(value) => Math.round(value).toString()} />}
          note={
            <>
              <Change trend={compare(current.handled, previous.handled, "%", true)} />
              vs the 7 days before
            </>
          }
        />
        <Stat
          label="Answered without a person"
          value={<CountUp value={current.automationRate} format={(value) => `${Math.round(value * 100)}%`} />}
          note={
            <>
              <Change trend={compare(current.automationRate, previous.automationRate, "pts", true)} />
              vs the 7 days before, {current.answered} of {current.handled} emails
            </>
          }
        />
        <Stat
          label="Median time to reply"
          value={<CountUp value={current.medianSeconds} format={formatDuration} />}
          note="from email in to reply sent"
        />
        <Stat
          label="Waiting for a person"
          value={<CountUp value={waitingCount} format={(value) => Math.round(value).toString()} />}
          urgent={waitingCount > 0}
          note={waitingCount ? "tickets to answer now" : "nothing needs you right now"}
        />
      </StatGroup>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Emails per day" description={`Last ${DAYS} days`} />
          {hasVolume ? (
            <VolumeChart days={volume} />
          ) : (
            <EmptyState icon={Mail} title="No emails yet">
              The chart fills in as customers write to your support address.
            </EmptyState>
          )}
        </Panel>
        <Panel>
          <PanelHeader title="What customers ask about" description={`Tickets by topic, last ${DAYS} days`} />
          {stats.data.topics.length ? <TopicBars topics={stats.data.topics} /> : <EmptyState icon={Inbox} title="No tickets yet" />}
        </Panel>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Waiting for a person"
            description="The AI stepped back and suggested what to do next"
            action={
              <Link to="/tickets" className={viewAll}>
                View all <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
          {waiting.error ? (
            <ErrorState error={waiting.error} onRetry={waiting.refetch} />
          ) : !waiting.data ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : waiting.data.items.length ? (
            <ul className="mt-4 divide-y border-t">
              {waiting.data.items.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="group flex items-start gap-3 px-5 py-3 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate font-medium" dir="auto">
                          {ticket.subject || "(no subject)"}
                        </span>
                        <time className="shrink-0 text-xs text-muted-foreground" dateTime={ticket.updated_at}>
                          {timeAgo(ticket.updated_at)}
                        </time>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{ticket.customer_email}</p>
                      {ticket.proposed_action && (
                        <p className="mt-1.5 line-clamp-2 text-sm text-foreground/80">
                          <span className="font-medium text-warning">Next step: </span>
                          {ticket.proposed_action}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CircleCheck} title="All clear">
              No ticket is waiting for a person.
            </EmptyState>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Latest activity"
            description="Every email, and why the AI decided what it did"
            action={
              <Link to="/activity" className={viewAll}>
                View all <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
          {events.error ? (
            <ErrorState error={events.error} onRetry={events.refetch} />
          ) : !events.data ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : events.data.length ? (
            <ul className="mt-4 divide-y border-t">
              {events.data.map((event) => (
                <FeedRow key={event.id} event={event} />
              ))}
            </ul>
          ) : (
            <EmptyState icon={Mail} title="No activity yet">
              Press "Check inbox now" to look for new emails.
            </EmptyState>
          )}
        </Panel>
      </div>
    </Page>
  )
}
