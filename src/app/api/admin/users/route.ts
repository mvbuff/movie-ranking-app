import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { UserRole } from '@prisma/client';
import { z } from 'zod';

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.role === UserRole.ADMIN;
}

const emailValidator = z.string().trim().email('Please enter a valid email address.');

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(users);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { userId, status, email } = await request.json();
    if (!userId || (status === undefined && email === undefined)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const updateData: { status?: 'PENDING' | 'ACTIVE'; email?: string | null } = {};

    if (status !== undefined) {
      updateData.status = status;
    }

    if (email !== undefined) {
      const trimmed = typeof email === 'string' ? email.trim() : '';
      if (trimmed === '') {
        updateData.email = null;
      } else {
        const parsed = emailValidator.safeParse(trimmed);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || 'Invalid email address.' },
            { status: 400 }
          );
        }
        const normalizedEmail = parsed.data.toLowerCase();
        const conflict = await prisma.user.findFirst({
          where: {
            email: { equals: normalizedEmail, mode: 'insensitive' },
            id: { not: userId },
          },
          select: { id: true },
        });
        if (conflict) {
          return NextResponse.json(
            { error: 'That email address is already assigned to another user.' },
            { status: 409 }
          );
        }
        updateData.email = normalizedEmail;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return NextResponse.json(updatedUser);
  } catch {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  try {
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ message: 'User deleted successfully' }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
