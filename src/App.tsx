import { AgentConsole } from './components/agent/AgentConsole'
import { ConceptTag } from './components/ConceptTag'
import { Header } from './components/Header'
import { ScaledStage } from './components/ScaledStage'
import { PassengerApp } from './components/passenger/PassengerApp'
import { PhoneFrame } from './components/passenger/PhoneFrame'
import { fmt } from './logic/time'
import { DemoProvider, useDemo } from './state/store'
import { useShortcuts } from './state/useShortcuts'

function Stage() {
  useShortcuts()
  const { runId, stage, timeline } = useDemo()
  // phone clock follows the latest event on the case timeline
  const clock = fmt(Math.max(...timeline.map((e) => e.time))).split(' ')[0]

  return (
    <div className="flex h-full flex-col">
      <Header />
      {/* keyed by runId: a reset remounts everything, so no leftover local state or animations */}
      <main key={runId} className="grid min-h-0 flex-1 grid-cols-[36fr_64fr]">
        <section className="flex min-h-0 flex-col items-center gap-3 px-5 pb-4 pt-6">
          <div className="flex min-h-0 w-full flex-1 justify-center">
            <PhoneFrame clock={clock} dark={stage === 'notification'}>
              <PassengerApp />
            </PhoneFrame>
          </div>
          <ConceptTag className="text-center" />
        </section>
        <section className="min-h-0 border-l border-divider bg-white/60">
          <AgentConsole />
        </section>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <DemoProvider>
      <ScaledStage>
        <Stage />
      </ScaledStage>
    </DemoProvider>
  )
}
