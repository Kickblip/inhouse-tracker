"use client"

import ErrorComp from "@/app/shared/Error"
import Loading from "@/app/shared/Loading"
import { MatchMetadata } from "@/types/Match"
import { useState, useEffect } from "react"
import RecentGame from "./RecentGame"
import ImportMatchButton from "./ImportMatchButton"
import { useRouter } from "next/navigation"

export default function RecentGameList() {
  const [matches, setMatches] = useState<null | MatchMetadata[]>(null)
  const [error, setError] = useState<null | string>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [selectedMatchId, setSelectedMatchId] = useState<null | string>(null)
  const [hasMore, setHasMore] = useState(true)

  const router = useRouter()

  useEffect(() => {
    async function loadGames() {
      try {
        const res = await fetch("/api/import/fetch-recent-matches?start=0&count=5")
        if (!res.ok) throw new Error(`Request failed: ${res.status}`)
        const data = await res.json()
        setMatches(data.matches)
        if (data.matches.length < 5) {
          setHasMore(false)
        }
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message)
        } else {
          setError(String(err))
        }
      } finally {
        setLoading(false)
      }
    }
    loadGames()
  }, [])

  async function loadMoreMatches() {
    if (!matches || loadingMore) return
    
    setLoadingMore(true)
    try {
      const res = await fetch(`/api/import/fetch-recent-matches?start=${matches.length}&count=5`)
      if (!res.ok) throw new Error(`Request failed: ${res.status}`)
      const data = await res.json()
      
      if (data.matches.length < 5) {
        setHasMore(false)
      }
      
      if (data.matches.length > 0) {
        setMatches([...matches, ...data.matches])
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError(String(err))
      }
    } finally {
      setLoadingMore(false)
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorComp error={error} />
  if (!matches?.length) return <ErrorComp error={error} />

  async function handleImport(matchId: string) {
    setLoading(true)
    try {
      const res = await fetch("/api/import/import-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId }),
      })
      if (!res.ok) throw new Error(`Import failed: ${res.status}`)

      router.push(`/m/${matchId}`)
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError(String(err))
      }
    } finally {
      if (error) {
        setLoading(false)
      }
      setLoading(true)
    }
  }

  return (
    <div className="w-full">
      <h1 className="text-3xl mb-4 font-bold">Your recent games</h1>

      <ul className="space-y-2">
        {matches.map((match) => (
          <li key={match.matchId}>
            <RecentGame
              match={match}
              selected={match.matchId === selectedMatchId}
              onSelect={() => setSelectedMatchId((prev) => (prev === match.matchId ? null : match.matchId))}
            />
          </li>
        ))}
      </ul>

      {hasMore && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={loadMoreMatches}
            disabled={loadingMore}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingMore ? "Loading..." : "Load 5 More Matches"}
          </button>
        </div>
      )}

      {selectedMatchId && <ImportMatchButton matchId={selectedMatchId} onImport={(id) => handleImport(id)} />}
    </div>
  )
}
