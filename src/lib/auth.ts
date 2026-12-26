import { AuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';
import { compare } from 'bcrypt';

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        name: { label: 'Email or Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const identifier = credentials?.name?.trim();
        const password = credentials?.password;

        if (!identifier || !password) {
          return null;
        }

        // Look up by email (case-insensitive) or username
        const user = await prisma.user.findFirst({
          where: identifier.includes('@')
            ? {
                OR: [
                  { email: { equals: identifier.toLowerCase(), mode: 'insensitive' } },
                  { name: identifier },
                ],
              }
            : {
                OR: [
                  { name: identifier },
                  { email: { equals: identifier.toLowerCase(), mode: 'insensitive' } },
                ],
              },
        });

        if (!user || !user.password) {
          return null;
        }

        if (user.status !== 'ACTIVE' && !user.passwordResetRequired) {
          throw new Error('Your account is pending approval.');
        }

        const isValidPassword = await compare(password, user.password);

        if (!isValidPassword) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          passwordResetRequired: user.passwordResetRequired,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.email = user.email ?? null;
        token.role = user.role;
        token.passwordResetRequired = user.passwordResetRequired;
      }
      if (trigger === 'update' && session?.email !== undefined) {
        token.email = session.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = (token.email as string | null) ?? null;
        session.user.role = token.role as string;
        session.user.passwordResetRequired = token.passwordResetRequired as boolean;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
};
