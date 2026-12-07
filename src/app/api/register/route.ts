import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();

    // Validate input
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Tên, email và mật khẩu là bắt buộc' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Mật khẩu phải có ít nhất 8 ký tự' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email đã được sử dụng' },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: 'USER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // Create default preferences
    await prisma.userPreferences.create({
      data: {
        userId: user.id,
        theme: 'system',
        language: 'vi',
        learningMode: 'DEEP',
        notifications: true,
        spacedRepetition: true,
        dailyGoalMinutes: 30,
      },
    });

    // Create default progress data
    await prisma.progressData.create({
      data: {
        userId: user.id,
        totalStudyTime: 0,
        sessionsCount: 0,
        averageScore: 0,
        streakDays: 0,
        strengths: [],
        weaknesses: [],
      },
    });

    return NextResponse.json({
      success: true,
      user,
      message: 'Tạo tài khoản thành công',
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Đăng ký thất bại. Vui lòng thử lại.' },
      { status: 500 }
    );
  }
}