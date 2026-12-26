import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { hash } from 'bcrypt';
import { z } from 'zod';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const resetSchema = z.object({
  token: z.string().min(16, 'Invalid reset token.'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters long.'),
});

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

// GET /api/auth/reset-password?token=... — validate link before user types a new password
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token')?.trim();

    if (!token) {
      return NextResponse.json({ valid: false, error: 'Missing reset token.' }, { status: 400 });
    }

    const tokenHash = hashToken(token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt < new Date()) {
      return NextResponse.json(
        { valid: false, error: 'This password reset link is invalid or has expired.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      userName: record.user.name,
    });
  } catch (error) {
    console.error('Validate reset token error:', error);
    return NextResponse.json({ valid: false, error: 'Failed to validate reset link.' }, { status: 500 });
  }
}

// POST /api/auth/reset-password — set the new password and invalidate the token
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request.' },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(parsed.data.token.trim());
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'This password reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const hashedPassword = await hash(parsed.data.newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: {
          password: hashedPassword,
          passwordResetRequired: false,
        },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.deleteMany({
        where: {
          userId: record.userId,
          id: { not: record.id },
        },
      }),
    ]);

    return NextResponse.json({
      message: 'Your password has been updated successfully.',
      userName: record.user.name,
      email: record.user.email,
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: 'Failed to reset password. Please try again.' },
      { status: 500 }
    );
  }
}
