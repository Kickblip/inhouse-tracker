import { Leaderboards } from "@/types/Leaderboard"
import { getRankings } from "../actions"
import PodiumPosition from "../components/PodiumPosition"
import LeaderboardRow from "../components/LeaderboardRow"
import Error from "../../shared/Error"
import Link from "next/link"

export async function generateStaticParams() {
  const rankings = (await getRankings()) as Leaderboards
  const leaves: string[] = []
  for (const [key, val] of Object.entries(rankings)) {
    if (Array.isArray(val)) {
      leaves.push(key)
    } else if (val && typeof val === "object") {
      for (const sub of Object.keys(val as Record<string, unknown>)) {
        leaves.push(sub)
      }
    }
  }
  return leaves.map((category) => ({ category }))
}

export default async function Leaderboard({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const rankings = (await getRankings()) as Leaderboards

  const rows = (rankings as any)[category] ?? (rankings.pings as any)?.[category] ?? []

  const topLevelCats = Object.entries(rankings).filter(([, v]) => Array.isArray(v)) as [string, any[]][]
  const nestedGroups = Object.entries(rankings).filter(([, v]) => v && typeof v === "object" && !Array.isArray(v)) as [
    string,
    Record<string, any[]>,
  ][]

  const isActive = (cat: string) => category === cat

  return (
    <div className="max-w-7xl w-full mx-auto font-[family-name:var(--font-geist-sans)] min-h-screen">
      <div className="w-full grid grid-cols-1 md:grid-cols-[20%_80%] gap-2">
        <div className="w-full rounded-lg bg-slate-950/50 flex flex-col p-2 gap-2">
          <h1 className="font-semibold text-white/90 px-1 py-2">Leaderboards</h1>

          {topLevelCats.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold uppercase text-white/60 px-2 pt-1">General</p>
              {topLevelCats.map(([cat]) => (
                <Link
                  href={`/leaderboards/${cat}`}
                  key={cat}
                  className={`text-sm w-full text-left px-4 py-2 font-semibold capitalize hover:bg-slate-950/70 transition duration-300 rounded-lg cursor-pointer ${
                    isActive(cat) ? "bg-slate-950/70" : ""
                  }`}
                >
                  {cat.replace(/_/g, " ")}
                </Link>
              ))}
            </div>
          )}

          {nestedGroups.map(([groupKey, groupObj]) => (
            <div key={groupKey} className="flex flex-col gap-1">
              <p className="text-xs font-bold uppercase text-white/60 px-2 pt-1">{groupKey.replace(/_/g, " ")}</p>
              {Object.keys(groupObj).map((sub) => (
                <Link
                  href={`/leaderboards/${sub}`}
                  key={sub}
                  className={`text-sm w-full text-left px-4 py-2 font-semibold capitalize hover:bg-slate-950/70 transition duration-300 rounded-lg cursor-pointer ${
                    isActive(sub) ? "bg-slate-950/70" : ""
                  }`}
                >
                  {sub.replace(/_/g, " ")}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col md:flex-row items-center gap-2">
            <PodiumPosition rank={1} entry={rows[0]} statLabel={category.replace(/_/g, " ")} />
            <PodiumPosition rank={2} entry={rows[1]} statLabel={category.replace(/_/g, " ")} />
            <PodiumPosition rank={3} entry={rows[2]} statLabel={category.replace(/_/g, " ")} />
          </div>

          <ul className="w-full flex flex-col gap-1.5">
            {rows.slice(3).map((entry: any, idx: number) => (
              <LeaderboardRow key={idx} rank={idx + 4} entry={entry} statLabel={category.replace(/_/g, " ")} />
            ))}

            {rows.length === 0 && <Error error={null} />}
          </ul>
        </div>
      </div>
    </div>
  )
}
