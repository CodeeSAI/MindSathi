import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";

const COGNITIVE_REPORT_VERSION = "cognitive-report-v3";

export type CognitiveTrend = "improving" | "declining" | "stable" | "insufficient_data";

export interface CognitiveReportObservation {
  domain: string;
  observation: string;
}

export interface CognitiveDomainMetrics {
  domain: string;
  sessions: number;
  averageScore: number;
  averageAccuracy: number | null;
  trend: CognitiveTrend;
  difficultyLevels: number[];
}

export interface CognitiveRecentPerformance {
  recentSessionCount: number;
  recentAverageScore: number | null;
  previousAverageScore: number | null;
  scoreChange: number | null;
  averageAccuracy: number | null;
  averageDurationSeconds: number | null;
  averageHintsUsed: number | null;
  starsEarned: number;
  consistency: "consistent" | "some_variation" | "variable" | "insufficient_data";
}

export interface CognitiveAIReport {
  reportVersion: string;
  sourceFingerprint: string;
  sourceGameCount?: number;
  overallScore: number;
  totalSessions: number;
  completedSessions: number;
  completionRate: number | null;
  overallAccuracy: number | null;
  totalStars: number;
  trend: CognitiveTrend;
  trendExplanation: string;
  summary: string;
  strengths: CognitiveReportObservation[];
  areasToImprove: CognitiveReportObservation[];
  personalizedRecommendations: string[];
  recentPerformance: CognitiveRecentPerformance;
  domainInsights: (CognitiveDomainMetrics & { observation: string })[];
  encouragement: string;
}

interface CognitiveReportMetrics {
  overallScore: number;
  totalSessions: number;
  completedSessions: number;
  completionRate: number | null;
  overallAccuracy: number | null;
  totalStars: number;
  trend: CognitiveTrend;
  recentPerformance: CognitiveRecentPerformance;
  domainMetrics: CognitiveDomainMetrics[];
  strongestDomains: string[];
  practiceDomains: string[];
  recentSessions: {
    game: string;
    domain: string;
    score: number;
    accuracy: number | null;
    difficulty: number | null;
    durationSeconds: number | null;
    hintsUsed: number | null;
    starsEarned: number;
  }[];
}

interface CognitiveAIContent {
  summary: string;
  strengths: CognitiveReportObservation[];
  areasToImprove: CognitiveReportObservation[];
  personalizedRecommendations: string[];
  trendExplanation: string;
  domainInsights: CognitiveReportObservation[];
  encouragement: string;
}

export interface CognitiveGameHistoryEntry {
  id: string;
  gameName: string;
  score: number;
  maxScore: 100;
  cognitiveDomain: string;
  playedTime: string;
  duration: string;
  difficulty: string;
  completedAtMs?: number | null;
  accuracy?: number | null;
  difficultyLevel?: number | null;
  durationSeconds?: number | null;
  hintsUsed?: number | null;
  starsEarned?: number;
  completionStatus?: "completed" | "abandoned";
}

export function normalizeCognitiveGameResult(
  id: string,
  data: Record<string, any>
): CognitiveGameHistoryEntry {
  const gameName = String(data.gameName || data.gameType || "Cognitive Game");
  const completedAt = data.completedAt?.toDate?.()
    ?? (data.completedAt instanceof Date ? data.completedAt : null);
  const completedAtMs = typeof data.timestamp === "number" && Number.isFinite(data.timestamp)
    ? data.timestamp
    : completedAt?.getTime() ?? null;
  const rawAccuracy = Number(data.accuracy);
  const rawDifficultyLevel = Number(data.difficultyLevel);
  const rawDurationSeconds = Number(data.completionTimeSeconds ?? data.durationSeconds);
  const rawHintsUsed = Number(data.hintsUsed);
  let score = 0;

  if (data.normalizedScore !== undefined) {
    score = Number(data.normalizedScore);
  } else if (data.maxScore) {
    score = (Number(data.score || 0) / Number(data.maxScore)) * 100;
  } else if (gameName === "Memory Match") {
    score = (Number(data.score || 0) / 20) * 100;
  } else {
    score = (Number(data.score || 0) / 5) * 100;
  }

  const domainMap: Record<string, string> = {
    "Memory Match": "Memory",
    "Focus Finder": "Attention",
    "Daily Life Recall": "Routine Recall",
    "Pattern Path": "Pattern Recognition",
    "Familiar Place": "Memory",
    "Picture Recall": "Memory",
  };

  return {
    id,
    gameName,
    score: Math.max(0, Math.min(100, Math.round(score))),
    maxScore: 100,
    cognitiveDomain: String(data.cognitiveDomain || domainMap[gameName] || "Cognitive"),
    playedTime: completedAtMs !== null ? new Date(completedAtMs).toLocaleString() : "Recently",
    duration: data.completionTimeSeconds
      ? `${Math.round(data.completionTimeSeconds)}s`
      : data.durationSeconds
      ? `${data.durationSeconds}s`
      : "Completed",
    difficulty: data.difficultyLevel ? `Level ${data.difficultyLevel}` : "Adaptive",
    completedAtMs,
    accuracy: data.accuracy == null || !Number.isFinite(rawAccuracy)
      ? null
      : Math.max(0, Math.min(100, rawAccuracy)),
    difficultyLevel: Number.isFinite(rawDifficultyLevel) && rawDifficultyLevel > 0
      ? rawDifficultyLevel
      : null,
    durationSeconds: Number.isFinite(rawDurationSeconds) && rawDurationSeconds > 0
      ? rawDurationSeconds
      : null,
    hintsUsed: data.hintsUsed == null || !Number.isFinite(rawHintsUsed) || rawHintsUsed < 0
      ? null
      : rawHintsUsed,
    starsEarned: Number(data.starsEarned ?? data.stars ?? 0) || 0,
    completionStatus: data.completionStatus === "abandoned"
      ? "abandoned"
      : data.completionStatus === "completed"
      ? "completed"
      : undefined,
  };
}

export function calculateCognitiveOverallScore(
  games: readonly { score: number }[]
): number {
  if (games.length === 0) return 0;
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(games.reduce((total, game) => total + Number(game.score || 0), 0) / games.length)
    )
  );
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function calculateTrend(
  newestFirst: CognitiveGameHistoryEntry[]
): {
  trend: CognitiveTrend;
  scoreChange: number | null;
  recentAverage: number | null;
  previousAverage: number | null;
  recentSessionCount: number;
} {
  const windowSize = Math.min(5, Math.floor(newestFirst.length / 2));
  const recentSessionCount = windowSize >= 2 ? windowSize : Math.min(5, newestFirst.length);
  const recentAverage = average(newestFirst.slice(0, recentSessionCount).map((game) => game.score));

  if (windowSize < 2) {
    return {
      trend: "insufficient_data",
      scoreChange: null,
      recentAverage,
      previousAverage: null,
      recentSessionCount,
    };
  }

  const recentAverageForTrend = average(newestFirst.slice(0, windowSize).map((game) => game.score));
  const previousAverage = average(
    newestFirst.slice(windowSize, windowSize * 2).map((game) => game.score)
  );
  const scoreChange =
    recentAverageForTrend !== null && previousAverage !== null
      ? recentAverageForTrend - previousAverage
      : null;

  return {
    trend:
      scoreChange === null
        ? "insufficient_data"
        : scoreChange >= 5
        ? "improving"
        : scoreChange <= -5
        ? "declining"
        : "stable",
    scoreChange,
    recentAverage,
    previousAverage,
    recentSessionCount,
  };
}

function calculateConsistency(scores: number[]): CognitiveRecentPerformance["consistency"] {
  if (scores.length < 3) return "insufficient_data";
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const deviation = Math.sqrt(
    scores.reduce((sum, score) => sum + (score - mean) ** 2, 0) / scores.length
  );
  return deviation <= 8 ? "consistent" : deviation <= 15 ? "some_variation" : "variable";
}

export function calculateCognitiveReportMetrics(
  gameHistory: readonly CognitiveGameHistoryEntry[]
): CognitiveReportMetrics {
  const games = [...gameHistory];
  const datedNewestFirst = games
    .filter((game) => game.completedAtMs !== null && game.completedAtMs !== undefined)
    .sort((a, b) => (b.completedAtMs! - a.completedAtMs!) || a.id.localeCompare(b.id));
  const comparison = calculateTrend(datedNewestFirst);
  const recentGames = datedNewestFirst.slice(0, 5);
  const recentPerformanceGames = datedNewestFirst.slice(0, comparison.recentSessionCount);
  const knownAccuracies = games
    .map((game) => game.accuracy)
    .filter((accuracy): accuracy is number => typeof accuracy === "number");
  const statusKnown = games.filter((game) => game.completionStatus !== undefined);
  const completedSessions = games.filter((game) => game.completionStatus !== "abandoned").length;
  const domains = new Map<string, CognitiveGameHistoryEntry[]>();

  games.forEach((game) => {
    const domain = game.cognitiveDomain || game.gameName;
    domains.set(domain, [...(domains.get(domain) || []), game]);
  });

  const domainMetrics = Array.from(domains.entries())
    .map(([domain, sessions]) => {
      const domainComparison = calculateTrend(
        sessions
          .filter((game) => game.completedAtMs !== null && game.completedAtMs !== undefined)
          .sort((a, b) => (b.completedAtMs! - a.completedAtMs!) || a.id.localeCompare(b.id))
      );
      return {
        domain,
        sessions: sessions.length,
        averageScore: calculateCognitiveOverallScore(sessions),
        averageAccuracy: average(
          sessions
            .map((game) => game.accuracy)
            .filter((accuracy): accuracy is number => typeof accuracy === "number")
        ),
        trend: domainComparison.trend,
        difficultyLevels: Array.from(
          new Set(
            sessions
              .map((game) => game.difficultyLevel)
              .filter((level): level is number => typeof level === "number")
          )
        ).sort((a, b) => a - b),
      };
    })
    .sort((a, b) => a.domain.localeCompare(b.domain));

  const overallScore = calculateCognitiveOverallScore(games);
  const hasComparativeData = games.length >= 4 && domainMetrics.length >= 2;
  const strongestDomains = hasComparativeData
    ? domainMetrics
        .filter((domain) => domain.sessions >= 2 && domain.averageScore >= overallScore + 5)
        .map((domain) => domain.domain)
    : [];
  const practiceDomains = hasComparativeData
    ? domainMetrics
        .filter((domain) => domain.sessions >= 2 && domain.averageScore <= overallScore - 5)
        .map((domain) => domain.domain)
    : [];
  const recentAccuracy = recentPerformanceGames
    .map((game) => game.accuracy)
    .filter((accuracy): accuracy is number => typeof accuracy === "number");
  const recentDurations = recentPerformanceGames
    .map((game) => game.durationSeconds)
    .filter((duration): duration is number => typeof duration === "number");
  const recentHints = recentPerformanceGames
    .map((game) => game.hintsUsed)
    .filter((hints): hints is number => typeof hints === "number");

  return {
    overallScore,
    totalSessions: games.length,
    completedSessions,
    completionRate: statusKnown.length === games.length && games.length > 0
      ? Math.round((completedSessions / games.length) * 100)
      : null,
    overallAccuracy: average(knownAccuracies),
    totalStars: games.reduce((total, game) => total + game.starsEarned, 0),
    trend: comparison.trend,
    recentPerformance: {
      recentSessionCount: comparison.recentSessionCount,
      recentAverageScore: comparison.recentAverage,
      previousAverageScore: comparison.previousAverage,
      scoreChange: comparison.scoreChange,
      averageAccuracy: average(recentAccuracy),
      averageDurationSeconds: recentDurations.length
        ? Math.round(recentDurations.reduce((sum, duration) => sum + duration, 0) / recentDurations.length)
        : null,
      averageHintsUsed: recentHints.length
        ? Math.round((recentHints.reduce((sum, hints) => sum + hints, 0) / recentHints.length) * 10) / 10
        : null,
      starsEarned: recentPerformanceGames.reduce((total, game) => total + game.starsEarned, 0),
      consistency: calculateConsistency(games.map((game) => game.score)),
    },
    domainMetrics,
    strongestDomains,
    practiceDomains,
    recentSessions: recentGames.map((game) => ({
      game: game.gameName,
      domain: game.cognitiveDomain,
      score: game.score,
      accuracy: game.accuracy ?? null,
      difficulty: game.difficultyLevel ?? null,
      durationSeconds: game.durationSeconds ?? null,
      hintsUsed: game.hintsUsed ?? null,
      starsEarned: game.starsEarned,
    })),
  };
}

function buildCognitiveReportContent(metrics: CognitiveReportMetrics): CognitiveAIContent {
  const trendExplanation = {
    improving: "Recent game scores are higher than earlier scores.",
    declining: "Recent game scores are lower than earlier scores.",
    stable: "Recent game scores are similar to earlier scores.",
    insufficient_data: "There is not enough dated activity to identify a game performance trend.",
  }[metrics.trend];
  return {
    summary: "This report summarizes the recorded game sessions, accuracy, and activity over time.",
    strengths: metrics.strongestDomains.slice(0, 3).map(domain => ({
      domain,
      observation: "This was among your highest-scoring game categories.",
    })),
    areasToImprove: metrics.practiceDomains.slice(0, 3).map(domain => ({
      domain,
      observation: "Try another activity in this category at a comfortable pace.",
    })),
    personalizedRecommendations: metrics.practiceDomains.length
      ? metrics.practiceDomains.slice(0, 3).map(domain => `Choose an activity in ${domain} to practice.`)
      : ["Revisit a game you enjoy when you feel ready."],
    trendExplanation,
    domainInsights: metrics.domainMetrics.map(({ domain, trend }) => ({
      domain,
      observation: trend === "insufficient_data" ? "More dated sessions are needed for a trend." : `Recorded scores show a ${trend === "stable" ? "steady" : trend === "improving" ? "rising" : "falling"} trend.`,
    })),
    encouragement: "Practice at your own pace and take breaks whenever you need them.",
  };
}

const pendingReportSyncs = new Map<string, Promise<void>>();
const latestReportFingerprints = new Map<string, string>();

function createSourceFingerprint(gameHistory: readonly CognitiveGameHistoryEntry[]): string {
  return JSON.stringify(
    gameHistory
      .map((game) => ({
        id: game.id,
        gameName: game.gameName,
        cognitiveDomain: game.cognitiveDomain,
        score: game.score,
        accuracy: game.accuracy ?? null,
        difficultyLevel: game.difficultyLevel ?? null,
        durationSeconds: game.durationSeconds ?? null,
        hintsUsed: game.hintsUsed ?? null,
        starsEarned: game.starsEarned,
        completionStatus: game.completionStatus,
        completedAtMs: game.completedAtMs ?? null,
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  );
}

export async function syncCanonicalCognitiveAIReport(
  patientId: string,
  gameHistory: readonly CognitiveGameHistoryEntry[]
): Promise<void> {
  if (!patientId || gameHistory.length === 0) return;

  const sourceFingerprint = createSourceFingerprint(gameHistory);
  latestReportFingerprints.set(patientId, sourceFingerprint);
  const requestKey = `${patientId}:${COGNITIVE_REPORT_VERSION}:${sourceFingerprint}`;
  const pending = pendingReportSyncs.get(requestKey);
  if (pending) return pending;

  const cachedFingerprintKey = `mindsathi_report_fp_${COGNITIVE_REPORT_VERSION}_${patientId}`;
  try {
    if (localStorage.getItem(cachedFingerprintKey) === sourceFingerprint) {
      return;
    }
  } catch {
    // Ignore storage error
  }

  const operation = (async () => {
    const patientRef = doc(db, "users", patientId);
    const patientSnapshot = await getDoc(patientRef);
    const existingReport = patientSnapshot.data()?.cognitiveReport;
    if (
      existingReport?.reportVersion === COGNITIVE_REPORT_VERSION &&
      existingReport?.sourceFingerprint === sourceFingerprint
    ) {
      try {
        localStorage.setItem(cachedFingerprintKey, sourceFingerprint);
      } catch {}
      return;
    }
    if (latestReportFingerprints.get(patientId) !== sourceFingerprint) return;

    const metrics = calculateCognitiveReportMetrics(gameHistory);
    const content = buildCognitiveReportContent(metrics);
    if (latestReportFingerprints.get(patientId) !== sourceFingerprint) return;

    const report: CognitiveAIReport = {
      reportVersion: COGNITIVE_REPORT_VERSION,
      sourceFingerprint,
      sourceGameCount: metrics.totalSessions,
      overallScore: metrics.overallScore,
      totalSessions: metrics.totalSessions,
      completedSessions: metrics.completedSessions,
      completionRate: metrics.completionRate,
      overallAccuracy: metrics.overallAccuracy,
      totalStars: metrics.totalStars,
      trend: metrics.trend,
      trendExplanation: content.trendExplanation,
      summary: content.summary,
      strengths: content.strengths,
      areasToImprove: content.areasToImprove,
      personalizedRecommendations: content.personalizedRecommendations,
      recentPerformance: metrics.recentPerformance,
      domainInsights: metrics.domainMetrics.map((domain) => ({
        ...domain,
        observation: content.domainInsights.find((item) => item.domain === domain.domain)!.observation,
      })),
      encouragement: content.encouragement,
    };

    await setDoc(
      patientRef,
      { cognitiveReport: report, cognitiveReportUpdatedAt: serverTimestamp() },
      { merge: true }
    );
    try {
      localStorage.setItem(cachedFingerprintKey, sourceFingerprint);
    } catch {}
  })();

  const trackedOperation = operation.finally(() => {
    if (pendingReportSyncs.get(requestKey) === trackedOperation) {
      pendingReportSyncs.delete(requestKey);
    }
  });
  pendingReportSyncs.set(requestKey, trackedOperation);
  return trackedOperation;
}
