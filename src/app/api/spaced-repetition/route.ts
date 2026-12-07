import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import {
  calculateSM2,
  getInitialSM2,
  getReviewSchedule,
  calculateRetentionStats,
  predictWorkload,
  generateReviewSession,
  exportSM2Data,
  importSM2Data,
  type SM2Input,
} from '@/lib/spaced-repetition';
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
    const action = searchParams.get('action') || 'schedule';
    const days = parseInt(searchParams.get('days') || '30');
    const maxItems = parseInt(searchParams.get('maxItems') || '20');

    // Get user's spaced repetition items
    const srItems = await prisma.spacedRepetitionItem.findMany({
      where: { userId },
      include: {
        question: {
          select: {
            id: true,
            question: true,
            type: true,
            difficulty: true,
            bloomLevel: true,
            relatedConcepts: true,
          },
        },
      },
      orderBy: { nextReview: 'asc' },
    });

    // Transform to include question data
    const items = srItems.map(item => ({
      id: item.id,
      questionId: item.questionId,
      easeFactor: item.easeFactor,
      interval: item.interval,
      repetitions: item.repetitions,
      nextReview: item.nextReview,
      lastReview: item.lastReview ?? undefined,
      status: item.status,
      createdAt: item.createdAt,
      question: item.question,
    }));

    switch (action) {
      case 'schedule': {
        const schedule = getReviewSchedule(items, days);
        return NextResponse.json({ success: true, schedule, days });
      }

      case 'stats': {
        const stats = calculateRetentionStats(items);
        return NextResponse.json({ success: true, stats });
      }

      case 'workload': {
        const workload = predictWorkload(items, days);
        return NextResponse.json({ success: true, workload, days });
      }

      case 'session': {
        // Filter items due for review (including overdue)
        const now = new Date();
        const dueItems = items.filter(item => item.nextReview <= now || item.status === 'NEW' || item.status === 'LEARNING');
        const session = generateReviewSession(dueItems, maxItems);
        return NextResponse.json({ success: true, session, count: session.length });
      }

      case 'due': {
        const now = new Date();
        const dueItems = items.filter(item => item.nextReview <= now);
        return NextResponse.json({
          success: true,
          items: dueItems.map(item => ({
            id: item.id,
            questionId: item.questionId,
            question: item.question?.question,
            type: item.question?.type,
            easeFactor: item.easeFactor,
            interval: item.interval,
            repetitions: item.repetitions,
            daysOverdue: Math.ceil((now.getTime() - item.nextReview.getTime()) / (1000 * 60 * 60 * 24)),
          })),
          count: dueItems.length,
        });
      }

      case 'export': {
        const exportData = exportSM2Data(items);
        return NextResponse.json({ success: true, data: exportData });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action', actions: ['schedule', 'stats', 'workload', 'session', 'due', 'export'] },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Spaced repetition API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, ...params } = body;

    switch (action) {
      case 'review': {
        const { itemId, quality } = params;
        if (!itemId || quality === undefined) {
          return NextResponse.json(
            { error: 'itemId and quality (0-5) are required' },
            { status: 400 }
          );
        }

        // Get the item
        const item = await prisma.spacedRepetitionItem.findUnique({
          where: { id: itemId },
        });

        if (!item) {
          return NextResponse.json({ error: 'Item not found' }, { status: 404 });
        }

        // Calculate new SM-2 values
        const input: SM2Input = {
          easeFactor: item.easeFactor,
          interval: item.interval,
          repetitions: item.repetitions,
          quality,
        };

        const result = calculateSM2(input);

        // Update in database
        const updated = await prisma.spacedRepetitionItem.update({
          where: { id: itemId },
          data: {
            easeFactor: result.easeFactor,
            interval: result.interval,
            repetitions: result.repetitions,
            nextReview: result.nextReview,
            lastReview: new Date(),
            status: result.status,
          },
        });

        return NextResponse.json({
          success: true,
          item: updated,
          result: {
            success: result.success,
            newInterval: result.interval,
            newEaseFactor: result.easeFactor,
            nextReview: result.nextReview,
            status: result.status,
          },
        });
      }

      case 'add': {
        const { questionId } = params;
        if (!questionId) {
          return NextResponse.json({ error: 'questionId required' }, { status: 400 });
        }

        // Check if already exists
        const existing = await prisma.spacedRepetitionItem.findUnique({
          where: { userId_questionId: { userId, questionId } },
        });

        if (existing) {
          return NextResponse.json({ error: 'Item already exists', item: existing }, { status: 409 });
        }

        const initial = getInitialSM2();
        const item = await prisma.spacedRepetitionItem.create({
          data: {
            userId,
            questionId,
            easeFactor: initial.easeFactor,
            interval: initial.interval,
            repetitions: initial.repetitions,
            nextReview: initial.nextReview,
            status: initial.status,
          },
        });

        return NextResponse.json({ success: true, item });
      }

      case 'batch-add': {
        const { questionIds } = params;
        if (!questionIds || !Array.isArray(questionIds)) {
          return NextResponse.json({ error: 'questionIds array required' }, { status: 400 });
        }

        const initial = getInitialSM2();
        const items = await Promise.all(
          questionIds.map(questionId =>
            prisma.spacedRepetitionItem.upsert({
              where: { userId_questionId: { userId, questionId } },
              update: {},
              create: {
                userId,
                questionId,
                easeFactor: initial.easeFactor,
                interval: initial.interval,
                repetitions: initial.repetitions,
                nextReview: initial.nextReview,
                status: initial.status,
              },
            })
          )
        );

        return NextResponse.json({ success: true, count: items.length, items });
      }

      case 'import': {
        const { data } = params;
        if (!data) {
          return NextResponse.json({ error: 'data required' }, { status: 400 });
        }

        const imported = importSM2Data(data);
        const results = await Promise.all(
          imported.map(item =>
            prisma.spacedRepetitionItem.upsert({
              where: { userId_questionId: { userId, questionId: item.questionId } },
              update: {
                easeFactor: item.easeFactor,
                interval: item.interval,
                repetitions: item.repetitions,
                nextReview: item.nextReview,
                lastReview: item.lastReview,
                status: item.status as any,
              },
              create: {
                userId,
                questionId: item.questionId,
                easeFactor: item.easeFactor,
                interval: item.interval,
                repetitions: item.repetitions,
                nextReview: item.nextReview,
                lastReview: item.lastReview,
                status: item.status as any,
              },
            })
          )
        );

        return NextResponse.json({ success: true, count: results.length });
      }

      case 'reset': {
        const { itemId } = params;
        if (!itemId) {
          return NextResponse.json({ error: 'itemId required' }, { status: 400 });
        }

        const initial = getInitialSM2();
        const updated = await prisma.spacedRepetitionItem.update({
          where: { id: itemId },
          data: {
            easeFactor: initial.easeFactor,
            interval: initial.interval,
            repetitions: initial.repetitions,
            nextReview: initial.nextReview,
            lastReview: null,
            status: initial.status,
          },
        });

        return NextResponse.json({ success: true, item: updated });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action', actions: ['review', 'add', 'batch-add', 'import', 'reset'] },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Spaced repetition API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}