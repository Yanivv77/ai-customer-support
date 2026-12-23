import { CircleAlert, Eye, EyeOff, Zap } from "lucide-react"
import { useState } from "react"

import { BayScene } from "@/components/bay-scene"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { confirmLogin, DEMO_ONLY, logout, saveLogin, startDemo } from "@/lib/api"
import { api } from "@/lib/api"

const STEPS = ["Read the email", "Checked the safety rules", "Looked up C1 frame sizes"]

/** Seconds after load. The bike's headlight comes on as the reply lands. */
const QUESTION_AT = 0.4
const STEPS_AT = 1.1
const REPLY_AT = 2.6

const at = (seconds: number) => ({ animationDelay: `${seconds}s` })

/** The product's one job, played once in the sky over the bike: a question comes in, a grounded reply goes out. */
function Exchange() {
  return (
    <div className="flex flex-col gap-4 text-[15px] leading-relaxed 2xl:text-[17px]" aria-hidden>
      <div className="max-w-[86%] animate-rise self-start" style={at(QUESTION_AT)}>
        <p className="mb-1.5 px-1 text-xs text-white/95">Noa, 21:47</p>
        <p className="rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-balance text-[#18181b] shadow-[0_12px_32px_rgb(4_12_28/35%)]">
          I'm 172 cm tall. Which Carmel C1 size should I pick?
        </p>
      </div>
      <ol className="flex flex-wrap gap-x-5 gap-y-1.5 px-1 text-[13px] text-white 2xl:text-[15px]">
        {STEPS.map((step, index) => (
          <li key={step} className="flex animate-charge items-center gap-2" style={at(STEPS_AT + index * 0.45)}>
            <span className="h-3.5 w-1.5 shrink-0 rounded-[1px] bg-[#6aa5ec]" />
            {step}
          </li>
        ))}
      </ol>
      <div className="max-w-[86%] animate-rise self-end" style={at(REPLY_AT)}>
        <p className="mb-1.5 flex items-center justify-end gap-1.5 px-1 text-xs text-white/95">
          <Zap className="size-3.5 fill-current text-white" /> AI reply, 9 seconds later
        </p>
        <p className="rounded-2xl rounded-tr-sm bg-[#256abf] px-4 py-3 text-balance text-white shadow-[0_12px_32px_rgb(4_12_28/35%)]">
          Size M. It fits riders from 165 to 179 cm.
        </p>
      </div>
    </div>
  )
}

function LoginForm() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError("")
    saveLogin(username, password)
    try {
      await api("/login")
      confirmLogin()
    } catch (cause) {
      logout()
      const wrong = cause instanceof Error && cause.message.includes("Wrong username")
      setError(wrong ? "Wrong username or password. Check both and try again." : "Could not reach the server. Is the API running?")
      setPending(false)
    }
  }

  return (
    <>
      <form onSubmit={submit} aria-label="Log in" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
            className="h-10"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-error" : undefined}
              className="h-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
          {error && (
            <p id="login-error" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={pending} className="mt-2 h-10">
          {pending ? "Logging in" : "Log in"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button type="button" variant="outline" onClick={startDemo} className="h-10 w-full">
        Explore with sample data
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">No account needed, the customers and emails are invented</p>
    </>
  )
}

/** The public demo has no server behind it, so it never asks for a password. */
function DemoEntry() {
  return (
    <>
      <Button type="button" onClick={startDemo} className="h-12 w-full px-7 text-base sm:w-auto">
        Open the demo
      </Button>
      <p className="mt-4 text-sm leading-relaxed text-balance text-white/75">
        The customers and emails are invented, and nothing you type leaves your browser. The shop's real dashboard is private.
      </p>
    </>
  )
}

/** Always dark, whatever the theme: the page is one photo of the shop's bike after closing time. */
export function LoginPage() {
  return (
    <div className="dark relative isolate flex min-h-dvh flex-col overflow-hidden bg-night text-white [color-scheme:dark]">
      <div className="absolute inset-x-0 top-0 -z-10 h-[42svh] md:h-[50svh] wide:h-full">
        <BayScene
          eager
          lightAt={REPLY_AT}
          sizes="max(100vw, 178vh)"
          className="size-full animate-settle"
          imageClassName="object-[93%_86%] wide:object-[100%_100%]"
        />
        {/* Calm ground for the text: from the left on a wide screen, from below on a narrow one. */}
        <div className="absolute inset-0 bg-linear-to-t from-night to-transparent to-45% wide:bg-linear-to-r wide:from-night/90 wide:via-night/65 wide:via-30% wide:to-58% wide:mask-b-from-82% wide:mask-b-to-120%" />
        <div className="absolute inset-x-0 top-0 hidden h-1/2 bg-linear-to-b from-night/45 from-30% to-transparent wide:block" />
      </div>

      <header className="flex items-center gap-2.5 px-6 pt-6 md:px-10 wide:px-16 wide:pt-10">
        <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#143f78]">
          <Zap className="size-4 fill-current" aria-hidden />
        </span>
        <span className="text-sm font-medium">EBikes IL</span>
      </header>

      <main className="mt-[calc(42svh-5rem)] flex flex-1 flex-col px-6 pb-10 md:mt-[calc(50svh-5rem)] md:flex-row md:items-start md:justify-between md:gap-10 md:px-10 wide:mt-0 wide:items-center wide:px-16 wide:py-6">
        <div className="[--background:#06101f] [--muted-foreground:#d6deea] wide:w-[40vw] wide:max-w-2xl">
          <h1 className="text-[clamp(2.25rem,3.9vw,5rem)] leading-[1.04] font-medium tracking-[-0.03em]">
            <span className="block">The shop is closed.</span> <span className="block">Support is open.</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-pretty text-white/80 tall:mt-5 tall:text-lg tall:leading-relaxed">
            Bike questions get answered in seconds from your own knowledge base. Anything risky waits for a person, with a
            suggested next step.
          </p>
          <div className="mt-6 max-w-sm tall:mt-8">{DEMO_ONLY ? <DemoEntry /> : <LoginForm />}</div>
        </div>
        <div className="hidden w-80 md:block wide:absolute wide:top-[6vh] wide:right-[5vw] wide:w-[clamp(33rem,31vw,38rem)] tall:top-[9vh]">
          <Exchange />
        </div>
      </main>
    </div>
  )
}
