// A page for recording the demo videos: a scene, full width, and a Replay
// button outside the stage. Open /stage/ on the dashboard's dev server.
// ?clean hides the button while recording. ?scene=support-demo opens the older, inbox scene.
import "@fontsource-variable/geist"
import { StrictMode, useState, type ComponentType } from "react"
import { createRoot } from "react-dom/client"

import "./page.css"

const query = new URLSearchParams(location.search)
const older = query.get("scene") === "support-demo"

// Loaded on demand: the night shift brings the dashboard's own styles with it
const { default: Scene }: { default: ComponentType } = await (older ? import("./support-demo") : import("./night-shift"))
document.documentElement.toggleAttribute("data-night", !older)

function Page() {
  const [run, setRun] = useState(0)
  return (
    <main className="page">
      <div className="page__scene" id="scene">
        <Scene key={run} />
      </div>
      {!query.has("clean") && (
        <button type="button" className="page__replay" onClick={() => setRun((n) => n + 1)}>
          Replay
        </button>
      )}
    </main>
  )
}

// The kit measures text to animate it, so the font must be in before the first measure
await Promise.all([
  document.fonts.load("400 13px 'Geist Variable'"),
  document.fonts.load("600 13px 'Geist Variable'"),
]).catch(() => undefined)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>
)
