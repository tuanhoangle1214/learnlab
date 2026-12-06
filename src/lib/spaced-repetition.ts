/**
 * SM-2 Spaced Repetition Algorithm Implementation
 * Based on SuperMemo 2 algorithm for optimal review scheduling
 */

export interface SM2Input {
  /** Current ease factor (default: 2.5) */
  easeFactor: number;
  /** Current interval in days */
  interval: number;
  /** Number of successful repetitions */
  repetitions: number;
  /** Quality of recall (0-5) */
  quality: number;
  /** Previous interval (for reference) */
  previousInterval?: number;
}

export interface SM2Output {
  /** Updated ease factor */
  easeFactor: number;
  /** Next interval in days */
  interval: number;
  /** Updated repetition count */
  repetitions: number;
  /** Next review date */
  nextReview: Date;
  /** Status of the item */
  status: 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED';
  /** Whether the review was successful (quality >= 3) */
  success: boolean;
}

/**
 * SM-2 Algorithm Core
 *
 * Quality scale (0-5):
 * 0 - Complete blackout
 * 1 - Incorrect, but remembered after seeing answer
 * 2 - Incorrect, but seemed familiar
 * 3 - Correct, but with significant difficulty
 * 4 - Correct, with some hesitation
 * 5 - Perfect recall, effortless
 */
export function calculateSM2(input: SM2Input): SM2Output {
  const { easeFactor, interval, repetitions, quality } = input;

  // Validate quality
  const q = Math.max(0, Math.min(5, Math.round(quality)));

  let newEaseFactor = easeFactor;
  let newInterval = interval;
  let newRepetitions = repetitions;
  let success = q >= 3;

  // Update ease factor based on quality
  // EF' = EF + (0.1 - (5-q)*(0.08 + (5-q)*0.02))
  newEaseFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));

  // Minimum ease factor is 1.3
  if (newEaseFactor < 1.3) {
    newEaseFactor = 1.3;
  }

  // Calculate next interval
  if (q < 3) {
    // Failed recall - reset to learning phase
    newRepetitions = 0;
    newInterval = 1;
  } else {
    // Successful recall
    newRepetitions = repetitions + 1;

    if (newRepetitions === 1) {
      newInterval = 1;
    } else if (newRepetitions === 2) {
      newInterval = 6;
    } else {
      // Interval = previous_interval * ease_factor
      newInterval = Math.round(interval * newEaseFactor);
    }
  }

  // Cap maximum interval at 365 days (1 year)
  if (newInterval > 365) {
    newInterval = 365;
  }

  // Determine status
  let status: SM2Output['status'];
  if (newRepetitions === 0) {
    status = 'NEW';
  } else if (newRepetitions < 2) {
    status = 'LEARNING';
  } else if (newInterval < 21) {
    status = 'REVIEW';
  } else {
    status = 'MASTERED';
  }

  // Calculate next review date
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + newInterval);
  nextReview.setHours(9, 0, 0, 0); // 9 AM local time

  return {
    easeFactor: Number(newEaseFactor.toFixed(2)),
    interval: newInterval,
    repetitions: newRepetitions,
    nextReview,
    status,
    success,
  };
}

/**
 * Calculate initial SM-2 values for a new item
 */
export function getInitialSM2(): Omit<SM2Output, 'nextReview'> & { nextReview: Date } {
  const nextReview = new Date();
  nextReview.setHours(9, 0, 0, 0);

  return {
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReview,
    status: 'NEW',
    success: false,
  };
}

/**
 * Get review schedule for a period (for calendar view)
 */
export function getReviewSchedule(
  items: Array<{ id: string; nextReview: Date; interval: number; easeFactor: number }>,
  days: number = 30
): Array<{ date: Date; count: number; items: string[] }> {
  const schedule = new Map<string, { date: Date; count: number; items: string[] }>();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const key = date.toISOString().split('T')[0];
    schedule.set(key, { date, count: 0, items: [] });
  }

  for (const item of items) {
    const reviewDate = new Date(item.nextReview);
    reviewDate.setHours(0, 0, 0, 0);
    const key = reviewDate.toISOString().split('T')[0];

    if (schedule.has(key)) {
      const entry = schedule.get(key)!;
      entry.count++;
      entry.items.push(item.id);
    } else if (reviewDate >= today) {
      // Future date beyond schedule range
      const futureKey = reviewDate.toISOString().split('T')[0];
      if (!schedule.has(futureKey)) {
        schedule.set(futureKey, { date: reviewDate, count: 1, items: [item.id] });
      }
    }
  }

  return Array.from(schedule.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Calculate retention statistics
 */
export interface RetentionStats {
  totalReviews: number;
  successfulReviews: number;
  retentionRate: number;
  averageEaseFactor: number;
  averageInterval: number;
  itemsByStatus: Record<string, number>;
  upcomingReviews: number;
  overdueReviews: number;
}

export function calculateRetentionStats(
  items: Array<{
    easeFactor: number;
    interval: number;
    repetitions: number;
    nextReview: Date;
    status: string;
    lastReview?: Date;
  }>
): RetentionStats {
  const now = new Date();
  let totalReviews = 0;
  let successfulReviews = 0;
  let sumEaseFactor = 0;
  let sumInterval = 0;
  const itemsByStatus: Record<string, number> = {};
  let upcomingReviews = 0;
  let overdueReviews = 0;

  for (const item of items) {
    totalReviews += item.repetitions;
    // Assume success rate based on ease factor (rough approximation)
    successfulReviews += Math.round(item.repetitions * (item.easeFactor / 3));
    sumEaseFactor += item.easeFactor;
    sumInterval += item.interval;

    itemsByStatus[item.status] = (itemsByStatus[item.status] || 0) + 1;

    if (item.nextReview <= now) {
      overdueReviews++;
    } else {
      upcomingReviews++;
    }
  }

  return {
    totalReviews,
    successfulReviews,
    retentionRate: totalReviews > 0 ? successfulReviews / totalReviews : 0,
    averageEaseFactor: items.length > 0 ? sumEaseFactor / items.length : 2.5,
    averageInterval: items.length > 0 ? sumInterval / items.length : 0,
    itemsByStatus,
    upcomingReviews,
    overdueReviews,
  };
}

/**
 * Get optimal review time based on user's history
 */
export function getOptimalReviewTime(
  reviews: Array<{ quality: number; timestamp: Date; interval: number }>
): { hour: number; minute: number } {
  if (reviews.length === 0) {
    return { hour: 9, minute: 0 }; // Default 9 AM
  }

  // Group by hour and calculate average quality
  const hourlyQuality = new Map<number, { sum: number; count: number }>();

  for (const review of reviews) {
    const hour = review.timestamp.getHours();
    const existing = hourlyQuality.get(hour) || { sum: 0, count: 0 };
    existing.sum += review.quality;
    existing.count++;
    hourlyQuality.set(hour, existing);
  }

  let bestHour = 9;
  let bestAvgQuality = 0;

  hourlyQuality.forEach(({ sum, count }, hour) => {
    const avg = sum / count;
    if (avg > bestAvgQuality) {
      bestAvgQuality = avg;
      bestHour = hour;
    }
  });

  return { hour: bestHour, minute: 0 };
}

/**
 * Predict workload for upcoming days
 */
export function predictWorkload(
  items: Array<{ nextReview: Date; interval: number; easeFactor: number }>,
  days: number = 14
): Array<{ date: Date; estimatedReviews: number; estimatedMinutes: number }> {
  const workload = new Map<string, { date: Date; count: number }>();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const key = date.toISOString().split('T')[0];
    workload.set(key, { date, count: 0 });
  }

  for (const item of items) {
    const reviewDate = new Date(item.nextReview);
    reviewDate.setHours(0, 0, 0, 0);
    const key = reviewDate.toISOString().split('T')[0];

    if (workload.has(key)) {
      workload.get(key)!.count++;
    }
  }

  return Array.from(workload.values())
    .map(w => ({
      date: w.date,
      estimatedReviews: w.count,
      estimatedMinutes: w.count * 2, // ~2 minutes per review
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Generate review session with mixed difficulty (Leitner-style)
 */
export function generateReviewSession(
  items: Array<{
    id: string;
    nextReview: Date;
    easeFactor: number;
    interval: number;
    repetitions: number;
    status: string;
  }>,
  maxItems: number = 20
): Array<{ id: string; priority: number; reason: string }> {
  const now = new Date();

  // Score items by priority
  const scored = items.map(item => {
    const daysOverdue = Math.max(0, (now.getTime() - item.nextReview.getTime()) / (1000 * 60 * 60 * 24));
    const easeFactorWeight = (3 - item.easeFactor) * 10; // Lower EF = higher priority
    const intervalWeight = item.interval < 7 ? 5 : item.interval < 30 ? 2 : 0;
    const statusWeight = item.status === 'NEW' ? 10 : item.status === 'LEARNING' ? 5 : 0;

    let priority = daysOverdue * 2 + easeFactorWeight + intervalWeight + statusWeight;

    let reason = '';
    if (daysOverdue > 0) reason += `Quá hạn ${Math.round(daysOverdue)} ngày. `;
    if (item.easeFactor < 2.0) reason += 'Độ dễ thấp (cần ôn tập nhiều). ';
    if (item.status === 'NEW') reason += 'Thẻ mới. ';
    if (item.status === 'LEARNING') reason += 'Đang học. ';

    return { id: item.id, priority, reason: reason.trim() || 'Ôn tập định kỳ' };
  });

  // Sort by priority descending
  scored.sort((a, b) => b.priority - a.priority);

  return scored.slice(0, maxItems);
}

/**
 * Export/import SM-2 data for backup/sync
 */
export interface SM2ExportData {
  version: number;
  exportDate: string;
  items: Array<{
    id: string;
    questionId: string;
    easeFactor: number;
    interval: number;
    repetitions: number;
    nextReview: string;
    lastReview?: string;
    status: string;
    createdAt: string;
  }>;
}

export function exportSM2Data(
  items: Array<{
    id: string;
    questionId: string;
    easeFactor: number;
    interval: number;
    repetitions: number;
    nextReview: Date;
    lastReview?: Date;
    status: string;
    createdAt: Date;
  }>
): SM2ExportData {
  return {
    version: 1,
    exportDate: new Date().toISOString(),
    items: items.map(item => ({
      id: item.id,
      questionId: item.questionId,
      easeFactor: item.easeFactor,
      interval: item.interval,
      repetitions: item.repetitions,
      nextReview: item.nextReview.toISOString(),
      lastReview: item.lastReview?.toISOString(),
      status: item.status,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export function importSM2Data(data: SM2ExportData): Array<{
  id: string;
  questionId: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: Date;
  lastReview?: Date;
  status: string;
  createdAt: Date;
}> {
  if (data.version !== 1) {
    throw new Error(`Unsupported version: ${data.version}`);
  }

  return data.items.map(item => ({
    id: item.id,
    questionId: item.questionId,
    easeFactor: item.easeFactor,
    interval: item.interval,
    repetitions: item.repetitions,
    nextReview: new Date(item.nextReview),
    lastReview: item.lastReview ? new Date(item.lastReview) : undefined,
    status: item.status,
    createdAt: new Date(item.createdAt),
  }));
}