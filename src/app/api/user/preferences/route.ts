import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { preferences: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Return default preferences if none exist
    const preferences = user.preferences || {
      theme: 'system',
      language: 'vi',
      learningMode: 'DEEP',
      notifications: true,
      spacedRepetition: true,
      studyReminderTime: null,
      dailyGoalMinutes: 30,
      autoPlayNext: false,
      soundEnabled: true,
    };

    return NextResponse.json({ success: true, preferences });
  } catch (error) {
    console.error('Get preferences error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      theme,
      language,
      learningMode,
      notifications,
      spacedRepetition,
      studyReminderTime,
      dailyGoalMinutes,
      autoPlayNext,
      soundEnabled,
    } = body;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Upsert preferences
    const preferences = await prisma.userPreferences.upsert({
      where: { userId: user.id },
      update: {
        theme,
        language,
        learningMode,
        notifications,
        spacedRepetition,
        studyReminderTime,
        dailyGoalMinutes,
        autoPlayNext,
        soundEnabled,
      },
      create: {
        userId: user.id,
        theme: theme || 'system',
        language: language || 'vi',
        learningMode: learningMode || 'DEEP',
        notifications: notifications ?? true,
        spacedRepetition: spacedRepetition ?? true,
        studyReminderTime,
        dailyGoalMinutes: dailyGoalMinutes || 30,
        autoPlayNext: autoPlayNext ?? false,
        soundEnabled: soundEnabled ?? true,
      },
    });

    return NextResponse.json({ success: true, preferences });
  } catch (error) {
    console.error('Update preferences error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}