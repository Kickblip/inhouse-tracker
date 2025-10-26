import { NextResponse } from "next/server"
import { auth, clerkClient } from "@clerk/nextjs/server"
import { MatchMetadata } from "@/types/Match"
import { toMatchMetadata } from "./helpers"
import { fetchWithRetry } from "../import-match/helpers"

const RIOT_ROOT = "https://americas.api.riotgames.com/lol/rso-match/v1"

export async function GET(req: Request) {
  const { userId } = await auth()

  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const start = parseInt(searchParams.get("start") || "0", 10)
  const count = parseInt(searchParams.get("count") || "5", 10)

  const client = await clerkClient()

  const clerkResponse = await client.users.getUserOauthAccessToken(userId, "custom_riot_games")
  const accessToken = clerkResponse.data[0]?.token || ""

  const idsRes = await fetchWithRetry(`${RIOT_ROOT}/matches/ids?start=${start}&count=${count}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!idsRes.ok) {
    console.error("Failed to fetch match IDs:", idsRes.status, await idsRes.text())
    return NextResponse.json({ error: "Could not fetch match IDs" }, { status: idsRes.status })
  }
  const matchIds: string[] = await idsRes.json()

  const batchSize = 5
  const rawMatches = []
  
  for (let i = 0; i < matchIds.length; i += batchSize) {
    const batch = matchIds.slice(i, i + batchSize)
    const batchResults = await Promise.all(
      batch.map((id) =>
        fetchWithRetry(`${RIOT_ROOT}/matches/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }).then((r) => (r.ok ? r.json() : null)),
      ),
    )
    rawMatches.push(...batchResults)
  }

  const formatted: MatchMetadata[] = rawMatches.filter(Boolean).map(toMatchMetadata)

  return NextResponse.json({ matches: formatted }, { status: 200 })
}
