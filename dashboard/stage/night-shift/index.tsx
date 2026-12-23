// The README film: one night of support, from "the shop is closed" to the week's numbers.
// Everything in it is the product's own: the login page's photo and exchange, two sample emails,
// and for the ending the real dashboard on sample data, mounted live under the photo.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { UserRound, Zap } from "lucide-react"
import { type CSSProperties, type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import "@/index.css"
import App from "@/App"
import bay from "@/assets/bay-2560.webp"
import light from "@/assets/bay-light-2560.webp"
import { ThemeProvider } from "@/components/theme-provider"
import { startDemo } from "@/lib/api"
import { type Script, Stage, Stream } from "../kit"
import "./night-shift.css"

export const WIDTH = 1440
export const HEIGHT = 810

const ANSWERED = 43
const HANDLED = 47

const CLOSED = "The shop is closed."
const OPEN = "Support is open."

type Step = { text: string; person?: boolean }

const NOA = {
  from: "Noa, 21:47",
  /** Bubble widths, so each breaks into two full lines */
  widths: [576, 408],
  email: "I'm 172 cm tall. Which Carmel C1 size should I pick?",
  steps: [{ text: "Read the email" }, { text: "Checked the safety rules" }, { text: "Looked up C1 frame sizes" }] as Step[],
  reply: "Size M. It fits riders from 165 to 179 cm.",
}

const AMIR = {
  from: "Amir, 23:12",
  widths: [604, 616],
  email: "My battery is swollen and very hot. Is it safe to keep using it?",
  steps: [{ text: "Read the email" }, { text: "Battery safety rule", person: true }] as Step[],
  reply: "Please stop using and charging the battery right away.",
  next: "Call the customer today and arrange collection.",
}

const words = (text: string) => text.split(" ").length

/** Where the photo sits: scale and offset from the stage's top left, and how much of it is solid before it fades to night. */
type Pose = { scale: number; x: number; y: number; solid: number }
const POSES = {
  far: { scale: 1.07, x: -84, y: -40, solid: 100 },
  wide: { scale: 1, x: 0, y: 0, solid: 100 },
  talk: { scale: 1.5, x: -205, y: -96, solid: 100 },
  drift: { scale: 1.58, x: -262, y: -130, solid: 100 },
  score: { scale: 1.25, x: 0, y: -30, solid: 45 },
} satisfies Record<string, Pose>

/** The dashboard's banner, measured from the live one, so the photo and headline land exactly on it. */
type Landing = { clip: string; photo: Pose; text: { x: number; y: number } }

type S = {
  night: boolean
  closed: number
  open: number
  headline: "in" | "out"
  pose: keyof typeof POSES | "banner"
  talk: 0 | 1 | 2 | 3
  steps: number
  asked: boolean
  replied: boolean
  reply: number
  lamp: boolean
  handed: boolean
  score: boolean
  count: number
  run: number
  landing: Landing | null
  landed: boolean
}

const initial: S = {
  night: true,
  closed: 0,
  open: 0,
  headline: "in",
  pose: "far",
  talk: 0,
  steps: 0,
  asked: false,
  replied: false,
  reply: 0,
  lamp: false,
  handed: false,
  score: false,
  count: 0,
  run: 0,
  landing: null,
  landed: false,
}

const poster: S = { ...initial, night: false, headline: "out", lamp: true, talk: 3, count: HANDLED, run: 1, landed: true }

const on = (value: boolean) => ({ "data-on": value || undefined })

function Exchange({ story, active, past, s, children }: { story: typeof NOA; active: boolean; past: boolean; s: S; children?: ReactNode }) {
  const show = active || past
  return (
    <div className="ns-talk" data-past={past || undefined}>
      <div className="ns-in ns-ask" {...on(past || (active && s.asked))}>
        <p className="ns-by">{story.from}</p>
        <p className="ns-bubble ns-bubble--ask" style={{ width: story.widths[0] }}>{story.email}</p>
      </div>
      <div className="ns-steps">
        {story.steps.map((step, index) => (
          <span key={step.text} className="ns-step" data-person={step.person || undefined} {...on(show && (past || s.steps > index))}>
            <span className="ns-cell" />
            {step.text}
          </span>
        ))}
      </div>
      <div className="ns-in ns-answer" {...on(past || (active && s.replied))}>
        <p className="ns-by ns-by--ai">
          <Zap size={20} fill="currentColor" aria-hidden /> AI reply, 9 seconds later
        </p>
        <p className="ns-bubble ns-bubble--ai" style={{ width: story.widths[1] }}>
          <Stream text={story.reply} count={past ? words(story.reply) : active ? s.reply : 0} />
        </p>
      </div>
      {children}
    </div>
  )
}

const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })

/** The real app on its sample data. Remounted as it is revealed, so its own charts grow in view. */
function Dashboard({ run }: { run: number }) {
  return (
    <div className="ns-dash dark" data-run={run || undefined} inert>
      <ThemeProvider defaultTheme="dark">
        <QueryClientProvider client={client}>
          <App key={run} />
        </QueryClientProvider>
      </ThemeProvider>
    </div>
  )
}

function measureLanding(root: HTMLElement): Landing {
  const stage = root.getBoundingClientRect()
  const scale = stage.width / WIDTH
  const box = (selector: string) => {
    const found = root.querySelector(`#main header${selector}`)
    if (!found) throw new Error(`The dashboard banner has changed: no #main header${selector}`)
    const r = found.getBoundingClientRect()
    return { x: (r.x - stage.x) / scale, y: (r.y - stage.y) / scale, w: r.width / scale, h: r.height / scale }
  }
  const banner = box("")
  const photo = box(" img")
  const label = box(" h1")
  const cover = photo.w / WIDTH
  return {
    clip: `inset(${banner.y}px ${WIDTH - banner.x - banner.w}px ${HEIGHT - banner.y - banner.h}px ${banner.x}px round 12px)`,
    // object-position 50% 86% in the banner
    photo: { scale: cover, x: photo.x, y: photo.y + (photo.h - HEIGHT * cover) * 0.86, solid: 45 },
    text: { x: label.x, y: label.y },
  }
}

export default function NightShift() {
  const frame = useRef<HTMLDivElement>(null)
  const [behind, setBehind] = useState<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)
  useState(startDemo)

  useLayoutEffect(() => {
    const el = frame.current!
    const fit = () => setScale(el.clientWidth / WIDTH)
    const watch = new ResizeObserver(fit)
    fit()
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const script = useMemo<Script<S>>(
    () => async (a) => {
      const stream = async (key: "closed" | "open" | "reply", text: string, every: number) => {
        for (let n = 1; n <= words(text); n++) {
          a.put({ [key]: n } as Partial<S>)
          await a.wait(every)
        }
      }

      // 1. After closing time
      await a.set({ night: false, pose: "wide" })
      await a.wait(500)
      a.mark("closed")
      await stream("closed", CLOSED, 110)
      await a.wait(700)
      await stream("open", OPEN, 130)
      await a.wait(1150)

      // 2. A question comes in, the answer goes out, and the bike's light comes on with it
      a.mark("question")
      await a.set({ headline: "out", pose: "talk", talk: 1 })
      await a.wait(320)
      await a.set({ asked: true })
      await a.wait(1150)
      for (const n of [1, 2, 3]) {
        await a.set({ steps: n })
        await a.wait(420)
      }
      a.mark("answer")
      await a.set({ replied: true, lamp: true })
      await a.wait(140)
      await stream("reply", NOA.reply, 70)
      await a.wait(1300)

      // 3. A risky one: safety steps at once, then a person
      a.mark("risk")
      await a.set({ talk: 2, asked: false, steps: 0, replied: false, reply: 0, pose: "drift" })
      await a.wait(260)
      await a.set({ asked: true })
      await a.wait(1250)
      await a.set({ steps: 1 })
      await a.wait(420)
      await a.set({ steps: 2 })
      await a.wait(560)
      await a.set({ replied: true })
      await a.wait(140)
      await stream("reply", AMIR.reply, 60)
      await a.wait(250)
      a.mark("person")
      await a.set({ handed: true })
      await a.wait(1900)

      // 4. The week, one cell per email
      a.mark("score")
      await a.set({ talk: 3, pose: "score" })
      await a.wait(280)
      await a.set({ score: true })
      await a.wait(620)
      for (let n = 1; n <= ANSWERED; n++) {
        a.put({ count: n })
        await a.wait(30)
      }
      await a.wait(260)
      for (let n = ANSWERED + 1; n <= HANDLED; n++) {
        a.put({ count: n })
        await a.wait(130)
      }
      await a.wait(1100)

      // 5. The photo becomes the dashboard's banner
      a.mark("dashboard")
      const landing = measureLanding(frame.current!.querySelector<HTMLElement>(".ns-behind")!)
      await a.set((s) => ({ run: s.run + 1, landing, pose: "banner" }))
      await a.wait(1450)
      a.mark("landed")
      await a.set({ landed: true })
      await a.wait(2900)
      a.mark("close")
      await a.set({ night: true })
      await a.wait(700)
    },
    []
  )

  return (
    <div ref={frame} className="ns">
      {/* The kit resets every tag inside its stage, so the real dashboard sits behind it and shows through */}
      <div ref={setBehind} className="ns-behind" style={{ transform: `scale(${scale})` }} />
      <Stage<S> width={WIDTH} height={HEIGHT} initial={initial} poster={poster} script={script} theme="dark" accent="#6aa5ec" fill>
        {(s) => {
          const photo = s.pose === "banner" ? (s.landing?.photo ?? POSES.score) : POSES[s.pose]
          const banner = s.pose === "banner" && s.landing
          const text = banner ? { ...banner.text, scale: 1 } : { x: 88, y: 118, scale: 1.85 }
          return (
            <>
              {behind && createPortal(<Dashboard run={s.run} />, behind)}

              <div className="ns-film" data-pose={s.pose} data-landed={s.landed || undefined} style={{ clipPath: banner ? banner.clip : "inset(0px 0px 0px 0px round 0px)" }}>
                <div
                  className="ns-photo"
                  style={{ transform: `translate(${photo.x}px, ${photo.y}px) scale(${photo.scale})`, "--ns-solid": `${photo.solid}%` } as CSSProperties}
                >
                  <img src={bay} alt="" />
                  <img src={light} alt="" className={s.lamp ? "animate-lamp" : "ns-unlit"} />
                </div>
                <div className="ns-shade" {...on(s.talk === 1 || s.talk === 2)} />

                <div className="ns-headline" data-out={s.headline === "out" || undefined}>
                  <p>
                    <Stream text={CLOSED} count={s.closed} />
                  </p>
                  <p>
                    <Stream text={OPEN} count={s.open} />
                  </p>
                </div>

                <Exchange story={NOA} active={s.talk === 1} past={s.talk > 1} s={s} />
                <Exchange story={AMIR} active={s.talk === 2} past={s.talk > 2} s={s}>
                  <div className="ns-in ns-person" {...on(s.handed)}>
                    <UserRound size={30} strokeWidth={1.75} aria-hidden />
                    <span>
                      <strong>Handed to a person</strong>
                      {AMIR.next}
                    </span>
                  </div>
                </Exchange>

                {/* The banner's own classes, so the big headline shrinks into the real one */}
                <div className="ns-score" {...on(s.score)} style={{ transform: `translate(${text.x}px, ${text.y}px) scale(${text.scale})` }}>
                  <div className="flex items-baseline gap-2 text-sm">
                    <span className="ns-overview font-medium" {...on(!!banner)}>
                      Overview
                    </span>
                    <span className="ns-week text-white/75" {...on(!!banner)}>
                      Last 7 days
                    </span>
                  </div>
                  <div className="mt-2 min-h-[2.2em] text-[2rem] leading-[1.1] font-medium tracking-[-0.02em]">
                    The AI answered
                    <br />
                    {Math.min(s.count, ANSWERED)} of {HANDLED} emails
                  </div>
                  <div className="ns-strip dark cells-x" style={{ "--cells": HANDLED } as CSSProperties}>
                    <span className="bg-white/12" />
                    <span className="bg-chart-1" style={{ clipPath: `inset(0 ${100 - (Math.min(s.count, ANSWERED) / HANDLED) * 100}% 0 0)` }} />
                    <span
                      className="bg-chart-2"
                      style={{ clipPath: `inset(0 ${100 - (s.count / HANDLED) * 100}% 0 ${(ANSWERED / HANDLED) * 100}%)` }}
                    />
                  </div>
                  <p className="ns-rest" {...on(s.count >= HANDLED && !banner)}>
                    The other 4 went to a person.
                  </p>
                </div>
              </div>

              <div className="ns-night" {...on(s.night)} />
            </>
          )
        }}
      </Stage>
    </div>
  )
}
