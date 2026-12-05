import { PresenterControls } from './PresenterControls'

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between bg-primary-dark px-6 text-white">
      <div className="flex items-baseline gap-3">
        <h1 className="text-xl font-bold tracking-tight">Disruption Case Assistant</h1>
        <span className="text-[15px] text-white/80">Concept prototype · Demo data</span>
      </div>
      <PresenterControls />
    </header>
  )
}
