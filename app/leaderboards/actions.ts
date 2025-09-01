"use server"

import { DbMatch } from "@/types/Match"
import { Leaderboards } from "@/types/Leaderboard"
import clientPromise from "@/lib/mongodb"

type MetricSpec = {
  // Expression that yields a sortable value
  sortExpr: any
  // OPTIONAL display expression (e.g., formatted mm:ss)
  displayExpr?: any
  // Name of the field to sort by inside the base $project
  sortField: string
  // Optional override for the leaderboard key
  boardKey?: keyof Leaderboards | string
  // What category is this leaderboard grouped into
  group?: "pings"
}

export async function getRankings(limitPerBoard = 15): Promise<Leaderboards> {
  const mongodb = await clientPromise
  const matches = mongodb.db("match_service").collection<DbMatch>("matches")

  // Define metrics that are being leaderboarded
  const METRICS: Record<string, MetricSpec> = {
    kills: { sortExpr: "$participants.kills", sortField: "m_kills" },
    assists: { sortExpr: "$participants.assists", sortField: "m_assists" },
    damage: { sortExpr: "$participants.totalDamageDealtToChampions", sortField: "m_damage" },
    CS: {
      sortExpr: {
        $add: [{ $ifNull: ["$participants.totalMinionsKilled", 0] }, { $ifNull: ["$participants.neutralMinionsKilled", 0] }],
      },
      sortField: "m_cs",
      boardKey: "CS",
    },
    vision_score: { sortExpr: "$participants.visionScore", sortField: "m_vision" },

    assist_pings: { sortExpr: "$participants.pings.assistMePings", sortField: "m_assistPings", group: "pings" },
    enemy_vision_pings: { sortExpr: "$participants.pings.enemyVisionPings", sortField: "m_enemyVisionPings", group: "pings" },
    missing_pings: { sortExpr: "$participants.pings.enemyMissingPings", sortField: "m_missingPings", group: "pings" },
    on_my_way_pings: { sortExpr: "$participants.pings.onMyWayPings", sortField: "m_onMyWayPings", group: "pings" },

    ability_uses: { sortExpr: "$participants.fun.abilityUses", sortField: "m_abilityUses" },
    largest_crit: { sortExpr: "$participants.fun.largestCriticalStrike", sortField: "m_largestCrit" },
    longest_time_alive: {
      sortExpr: "$participants.fun.longestTimeSpentLiving",
      sortField: "m_longestAliveSecs",
      displayExpr: {
        $dateToString: {
          format: "%M:%S",
          date: {
            $dateAdd: { startDate: new Date(0), unit: "second", amount: "$m_longestAliveSecs" },
          },
          timezone: "UTC",
        },
      },
    },
    buffs_stolen: { sortExpr: "$participants.fun.buffsStolen", sortField: "m_buffsStolen" },
    heals_on_teammates: { sortExpr: "$participants.utility.totalHealsOnTeammates", sortField: "m_healsOnTeammates" },
    self_mitigated_damage: { sortExpr: "$participants.damage.damageSelfMitigated", sortField: "m_selfMitigated" },
    turret_damage: { sortExpr: "$participants.structures.damageDealtToTurrets", sortField: "m_turretDamage" },
    turret_plates: { sortExpr: "$participants.structures.turretPlatesTaken", sortField: "m_turretPlates" },
  }

  // Add the base field and compute others
  const baseProject: Record<string, any> = {
    _id: 0,
    puuid: "$participants.puuid",
    matchId: "$matchId",
    riotIdGameName: "$participants.riotIdGameName",
    riotIdTagline: "$participants.riotIdTagline",
    profileIcon: "$participants.profileIcon",
    championName: "$participants.championName",
    summonerLevel: "$participants.summonerLevel",
    createdAt: "$timestamps.gameEndTimestamp",
  }
  for (const key of Object.keys(METRICS)) {
    const spec = METRICS[key]
    baseProject[spec.sortField] = spec.sortExpr
  }

  // helper function for building facets
  const boardFacet = (spec: MetricSpec) => [
    { $sort: { [spec.sortField]: -1, createdAt: -1 } },
    { $limit: limitPerBoard },
    {
      $project: {
        _id: 0,
        puuid: 1,
        matchId: 1,
        riotIdGameName: 1,
        riotIdTagline: 1,
        profileIcon: 1,
        championName: 1,
        summonerLevel: 1,
        createdAt: 1,
        value: spec.displayExpr ?? `$${spec.sortField}`,
      },
    },
  ]

  // Build facets and collect grouping info
  const facetObj: Record<string, any[]> = {}
  const groups: Record<string, string[]> = {} // groupName -> [outKey]
  const topLevelKeys: string[] = [] // outKeys with no group

  for (const key of Object.keys(METRICS)) {
    const spec = METRICS[key]
    const outKey = (spec.boardKey ?? key) as string
    facetObj[outKey] = boardFacet(spec)

    if (spec.group) {
      if (!groups[spec.group]) groups[spec.group] = []
      groups[spec.group].push(outKey)
    } else {
      topLevelKeys.push(outKey)
    }
  }

  // Post process into groups/categories
  const postFacetProject: Record<string, any> = {}
  for (const k of topLevelKeys) postFacetProject[k] = `$${k}`
  for (const [groupName, keys] of Object.entries(groups)) {
    const obj: Record<string, any> = {}
    for (const k of keys) obj[k] = `$${k}`
    postFacetProject[groupName] = obj
  }

  const pipeline = [{ $unwind: "$participants" }, { $project: baseProject }, { $facet: facetObj }, { $project: postFacetProject }]

  const [result] = await matches.aggregate<Leaderboards>(pipeline).toArray()

  // Define a fallback with empty boards
  const emptyBoards = (() => {
    const top: any = {}
    for (const k of topLevelKeys) top[k] = []
    for (const [groupName, keys] of Object.entries(groups)) {
      const g: any = {}
      for (const k of keys) g[k] = []
      top[groupName] = g
    }
    return top as Leaderboards
  })()

  return (result as Leaderboards) ?? emptyBoards
}
