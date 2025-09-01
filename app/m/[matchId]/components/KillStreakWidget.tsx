import MultiplierIcon from "./MultiplierIcon"

export default function KillStreakWidget({
  doubles,
  triples,
  quadras,
  pentas,
}: {
  doubles: number
  triples: number
  quadras: number
  pentas: number
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2 bg-slate-950 rounded px-2 py-1">
        <MultiplierIcon value={2} color="indigo" /> <p className="font-semibold text-sm">{doubles}</p>
      </div>

      <div className="flex items-center gap-2 bg-slate-950 rounded px-2 py-1">
        <MultiplierIcon value={3} color="emerald" /> <p className="font-semibold text-sm">{triples}</p>
      </div>

      <div className="flex items-center gap-2 bg-slate-950 rounded px-2 py-1">
        <MultiplierIcon value={4} color="amber" /> <p className="font-semibold text-sm">{quadras}</p>
      </div>

      <div className="flex items-center gap-2 bg-slate-950 rounded px-2 py-1">
        <MultiplierIcon value={5} color="rose" /> <p className="font-semibold text-sm">{pentas}</p>
      </div>
    </div>
  )
}
