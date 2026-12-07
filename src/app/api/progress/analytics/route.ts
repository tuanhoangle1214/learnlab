import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subjectId');
    const timeRange = searchParams.get('timeRange') || '30d'; // 7d, 30d, 90d, 1y, all
    const action = searchParams.get('action') || 'overview';

    // Calculate date range
    const now = new Date();
    let startDate: Date | null = null;
    switch (timeRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
      default:
        startDate = null;
    }

    // Build where clause
    const whereClause: any = { userId };
    if (subjectId) whereClause.subjectId = subjectId;
    if (startDate) whereClause.createdAt = { gte: startDate };

    switch (action) {
      case 'overview': {
        // Get progress data
        const progress = await prisma.progressData.findUnique({
          where: { userId },
          include: {
            topics: true,
            subject: true,
          },
        });

        // Get recent practice sessions
        const sessions = await prisma.practiceSession.findMany({
          where: whereClause,
          orderBy: { startedAt: 'desc' },
          take: 20,
        });

        // Get tutor sessions
        const tutorSessions = await prisma.tutorSession.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: 10,
        });

        // Calculate streak
        const streakData = await calculateStreak(userId);

        // Get achievements
        const achievements = await prisma.achievement.findMany({
          where: { userId },
          orderBy: { earnedAt: 'desc' },
        });

        return NextResponse.json({
          success: true,
          overview: {
            progress: progress ? {
              totalStudyTime: progress.totalStudyTime,
              sessionsCount: progress.sessionsCount,
              averageScore: progress.averageScore,
              streakDays: progress.streakDays,
              lastStudyDate: progress.lastStudyDate,
              strengths: progress.strengths,
              weaknesses: progress.weaknesses,
            } : null,
            topics: progress?.topics || [],
            recentSessions: sessions,
            tutorSessions,
            streak: streakData,
            achievements,
            timeRange,
          },
        });
      }

      case 'mastery': {
        const progress = await prisma.progressData.findUnique({
          where: { userId },
          include: { topics: true },
        });

        if (!progress) {
          return NextResponse.json({ success: true, mastery: [] });
        }

        // Group by subject if no subjectId filter
        const topics = progress.topics.map(topic => ({
          topicId: topic.topicId,
          topicTitle: topic.topicTitle,
          status: topic.status,
          masteryLevel: topic.masteryLevel,
          timeSpent: topic.timeSpent,
          questionsAttempted: topic.questionsAttempted,
          questionsCorrect: topic.questionsCorrect,
          accuracy: topic.questionsAttempted > 0
            ? Math.round((topic.questionsCorrect / topic.questionsAttempted) * 100)
            : 0,
          lastReviewed: topic.lastReviewed,
          nextReviewDate: topic.nextReviewDate,
          reviewCount: topic.reviewCount,
        }));

        // Sort by mastery level
        topics.sort((a, b) => b.masteryLevel - a.masteryLevel);

        return NextResponse.json({ success: true, mastery: topics });
      }

      case 'study-time': {
        // Get daily study time for chart
        const sessions = await prisma.practiceSession.findMany({
          where: whereClause,
          orderBy: { startedAt: 'asc' },
        });

        const tutorSessions = await prisma.tutorSession.findMany({
          where: whereClause,
          orderBy: { createdAt: 'asc' },
        });

        // Aggregate by day
        const dailyTime = new Map<string, { practice: number; tutor: number; total: number }>();

        for (const session of sessions) {
          if (!session.startedAt) continue;
          const day = session.startedAt.toISOString().split('T')[0];
          const existing = dailyTime.get(day) || { practice: 0, tutor: 0, total: 0 };
          existing.practice += session.timeSpent || 0;
          existing.total += session.timeSpent || 0;
          dailyTime.set(day, existing);
        }

        for (const session of tutorSessions) {
          // Estimate tutor session time (could be tracked separately)
          const day = session.createdAt.toISOString().split('T')[0];
          const existing = dailyTime.get(day) || { practice: 0, tutor: 0, total: 0 };
          existing.tutor += 15 * 60; // Estimate 15 min per tutor session
          existing.total += 15 * 60;
          dailyTime.set(day, existing);
        }

        // Fill missing days with 0
        const chartData = [];
        if (startDate) {
          const current = new Date(startDate);
          current.setHours(0, 0, 0, 0);
          while (current <= now) {
            const day = current.toISOString().split('T')[0];
            const data = dailyTime.get(day) || { practice: 0, tutor: 0, total: 0 };
            chartData.push({
              date: day,
              practiceMinutes: Math.round(data.practice / 60),
              tutorMinutes: Math.round(data.tutor / 60),
              totalMinutes: Math.round(data.total / 60),
            });
            current.setDate(current.getDate() + 1);
          }
        }

        return NextResponse.json({ success: true, studyTime: chartData, timeRange });
      }

      case 'performance': {
        // Get performance by question type, difficulty, bloom level
        const sessions = await prisma.practiceSession.findMany({
          where: whereClause,
          select: {
            answers: true,
            questions: true,
          },
        });

        // Parse session answers
        let totalQuestions = 0;
        let totalCorrect = 0;
        const byType: Record<string, { attempted: number; correct: number }> = {};
        const byDifficulty: Record<string, { attempted: number; correct: number }> = {};
        const byBloom: Record<string, { attempted: number; correct: number }> = {};

        for (const session of sessions) {
          const answers = session.answers as any[] || [];
          const questions = session.questions as any[] || [];

          for (let i = 0; i < answers.length; i++) {
            const answer = answers[i];
            const question = questions[i];
            if (!question) continue;

            totalQuestions++;
            if (answer.isCorrect) totalCorrect++;

            // By type
            const type = question.type || 'UNKNOWN';
            if (!byType[type]) byType[type] = { attempted: 0, correct: 0 };
            byType[type].attempted++;
            if (answer.isCorrect) byType[type].correct++;

            // By difficulty
            const diff = question.difficulty || 'UNKNOWN';
            if (!byDifficulty[diff]) byDifficulty[diff] = { attempted: 0, correct: 0 };
            byDifficulty[diff].attempted++;
            if (answer.isCorrect) byDifficulty[diff].correct++;

            // By bloom
            const bloom = question.bloomLevel || 'UNKNOWN';
            if (!byBloom[bloom]) byBloom[bloom] = { attempted: 0, correct: 0 };
            byBloom[bloom].attempted++;
            if (answer.isCorrect) byBloom[bloom].correct++;
          }
        }

        return NextResponse.json({
          success: true,
          performance: {
            overall: {
              totalQuestions,
              totalCorrect,
              accuracy: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
            },
            byType: Object.entries(byType).map(([type, data]) => ({
              type,
              attempted: data.attempted,
              correct: data.correct,
              accuracy: data.attempted > 0 ? Math.round((data.correct / data.attempted) * 100) : 0,
            })),
            byDifficulty: Object.entries(byDifficulty).map(([difficulty, data]) => ({
              difficulty,
              attempted: data.attempted,
              correct: data.correct,
              accuracy: data.attempted > 0 ? Math.round((data.correct / data.attempted) * 100) : 0,
            })),
            byBloom: Object.entries(byBloom).map(([bloom, data]) => ({
              bloom,
              attempted: data.attempted,
              correct: data.correct,
              accuracy: data.attempted > 0 ? Math.round((data.correct / data.attempted) * 100) : 0,
            })),
          },
          timeRange,
        });
      }

      case 'weak-areas': {
        // Identify weak areas from practice sessions and topic progress
        const progress = await prisma.progressData.findUnique({
          where: { userId },
          include: { topics: true },
        });

        const sessions = await prisma.practiceSession.findMany({
          where: whereClause,
        });

        // Collect incorrect answers by concept
        const conceptErrors = new Map<string, { count: number; questions: string[] }>();

        for (const session of sessions) {
          const answers = session.answers as any[] || [];
          const questions = session.questions as any[] || [];

          for (let i = 0; i < answers.length; i++) {
            const answer = answers[i];
            const question = questions[i];
            if (!question || answer.isCorrect) continue;

            const concepts = question.relatedConcepts || [];
            for (const concept of concepts) {
              const existing = conceptErrors.get(concept) || { count: 0, questions: [] };
              existing.count++;
              if (!existing.questions.includes(question.question)) {
                existing.questions.push(question.question);
              }
              conceptErrors.set(concept, existing);
            }
          }
        }

        // Convert to sorted array
        const weakAreas = Array.from(conceptErrors.entries())
          .map(([concept, data]) => ({
            concept,
            errorCount: data.count,
            sampleQuestions: data.questions.slice(0, 3),
            masteryLevel: progress?.topics.find(t => t.topicId === concept)?.masteryLevel || 0,
          }))
          .sort((a, b) => b.errorCount - a.errorCount)
          .slice(0, 10);

        return NextResponse.json({ success: true, weakAreas, timeRange });
      }

      case 'recommendations': {
        // Generate personalized recommendations
        const progress = await prisma.progressData.findUnique({
          where: { userId },
          include: { topics: true },
        });

        const weakAreasResponse = await fetch(
          `${request.nextUrl.origin}/api/progress/analytics?userId=${userId}&timeRange=${timeRange}&action=weak-areas`
        );
        const { weakAreas } = await weakAreasResponse.json();

        const recommendations = [];

        // 1. Review weak areas
        for (const area of weakAreas.slice(0, 3)) {
          recommendations.push({
            type: 'review',
            priority: 'high',
            title: `Ôn tập: ${area.concept}`,
            description: `Bạn sai ${area.errorCount} lần về chủ đề này. Hãy ôn tập lại khái niệm và làm thêm bài tập.`,
            actionUrl: `/dashboard/practice?concept=${encodeURIComponent(area.concept)}`,
            estimatedTime: 15,
          });
        }

        // 2. Spaced repetition due
        const srResponse = await fetch(
          `${request.nextUrl.origin}/api/spaced-repetition?userId=${userId}&action=due`
        );
        const { count: dueCount } = await srResponse.json();

        if (dueCount > 0) {
          recommendations.push({
            type: 'spaced_repetition',
            priority: 'high',
            title: `${dueCount} thẻ cần ôn tập hôm nay`,
            description: 'Hệ thống lặp lại ngắt quãng gợi ý bạn ôn tập các thẻ đến hạn.',
            actionUrl: '/dashboard/practice?mode=spaced_repetition',
            estimatedTime: dueCount * 2,
          });
        }

        // 3. Continue learning path
        if (progress?.topics) {
          const inProgress = progress.topics.filter(t => t.status === 'IN_PROGRESS').sort((a, b) => a.masteryLevel - b.masteryLevel);
          if (inProgress.length > 0) {
            const topic = inProgress[0];
            recommendations.push({
              type: 'continue',
              priority: 'medium',
              title: `Tiếp tục: ${topic.topicTitle}`,
              description: `Bạn đã hoàn thành ${topic.masteryLevel}%. Hãy học tiếp để đạt thành thạo.`,
              actionUrl: `/dashboard/learning?topic=${topic.topicId}`,
              estimatedTime: 30,
            });
          }
        }

        // 4. New topic suggestion
        if (progress?.topics) {
          const notStarted = progress.topics.filter(t => t.status === 'NOT_STARTED');
          if (notStarted.length > 0) {
            const topic = notStarted[0];
            recommendations.push({
              type: 'new_topic',
              priority: 'low',
              title: `Bắt đầu: ${topic.topicTitle}`,
              description: 'Chủ đề mới để mở rộng kiến thức.',
              actionUrl: `/dashboard/learning?topic=${topic.topicId}`,
              estimatedTime: 45,
            });
          }
        }

        // 5. Achievement progress
        const achievements = await prisma.achievement.findMany({ where: { userId } });
        const streakAchieved = achievements.some(a => a.type === 'STREAK' && a.metadata && (a.metadata as any).streakDays >= 7);
        if (!streakAchieved && progress && progress.streakDays >= 5) {
          recommendations.push({
            type: 'achievement',
            priority: 'medium',
            title: 'Gần đạt thành tựu "Người kiên trì 7 ngày"',
            description: `Bạn đã học liên tục ${progress.streakDays} ngày. Còn ${7 - progress.streakDays} ngày nữa!`,
            actionUrl: '/dashboard/progress',
            estimatedTime: 0,
          });
        }

        return NextResponse.json({ success: true, recommendations });
      }

      case 'heatmap': {
        // Generate activity heatmap (GitHub style)
        const sessions = await prisma.practiceSession.findMany({
          where: { userId },
          orderBy: { startedAt: 'asc' },
        });

        const tutorSessions = await prisma.tutorSession.findMany({
          where: { userId },
          orderBy: { createdAt: 'asc' },
        });

        const activity = new Map<string, number>();

        for (const session of sessions) {
          if (session.startedAt) {
            const day = session.startedAt.toISOString().split('T')[0];
            activity.set(day, (activity.get(day) || 0) + (session.timeSpent || 0));
          }
        }

        for (const session of tutorSessions) {
          const day = session.createdAt.toISOString().split('T')[0];
          activity.set(day, (activity.get(day) || 0) + 15 * 60);
        }

        // Generate last 365 days
        const heatmap = [];
        const end = new Date();
        end.setHours(0, 0, 0, 0);
        const start = new Date(end.getTime() - 364 * 24 * 60 * 60 * 1000);

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const day = d.toISOString().split('T')[0];
          const seconds = activity.get(day) || 0;
          let level = 0;
          if (seconds > 0) level = 1;
          if (seconds > 30 * 60) level = 2;
          if (seconds > 60 * 60) level = 3;
          if (seconds > 2 * 60 * 60) level = 4;

          heatmap.push({ date: day, seconds, level });
        }

        return NextResponse.json({ success: true, heatmap });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action', actions: ['overview', 'mastery', 'study-time', 'performance', 'weak-areas', 'recommendations', 'heatmap'] },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Progress analytics error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

async function calculateStreak(userId: string): Promise<{ current: number; longest: number; lastStudyDate: Date | null }> {
  const sessions = await prisma.practiceSession.findMany({
    where: { userId, completedAt: { not: null } },
    select: { completedAt: true },
    orderBy: { completedAt: 'desc' },
  });

  if (sessions.length === 0) {
    return { current: 0, longest: 0, lastStudyDate: null };
  }

  const studyDates = new Set(
    sessions.map(s => s.completedAt!.toISOString().split('T')[0])
  );

  // Calculate current streak
  let currentStreak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = new Date(today); ; d.setDate(d.getDate() - 1)) {
    const day = d.toISOString().split('T')[0];
    if (studyDates.has(day)) {
      currentStreak++;
    } else {
      // If today has no study, check yesterday
      if (d.getTime() === today.getTime()) {
        // Check yesterday
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        if (studyDates.has(yesterday.toISOString().split('T')[0])) {
          continue; // Will be caught in next iteration
        }
      }
      break;
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  const sortedDates = Array.from(studyDates).sort();

  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  return {
    current: currentStreak,
    longest: longestStreak,
    lastStudyDate: sessions[0].completedAt,
  };
}