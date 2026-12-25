'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import type { User } from '@prisma/client';
import { useUser } from '@/context/user-context';

interface UserSwitcherProps {
  refreshTimestamp: number | null;
  onUserChange?: () => void;
}

export default function UserSwitcher({ refreshTimestamp, onUserChange }: UserSwitcherProps) {
  const [users, setUsers] = useState<User[]>([]);
  const { currentUser, setCurrentUser } = useUser();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);

  const lastUserCountRef = useRef(0);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      try {
        const response = await fetch('/api/users');
        if (!response.ok) throw new Error('Failed to fetch users');
        const data: User[] = await response.json();

        const userCountChanged = data.length !== lastUserCountRef.current;
        lastUserCountRef.current = data.length;
        setUsers(data);

        if (data.length > 0 && !hasInitializedRef.current) {
          let userToSelect = null;
          if (session?.user?.id) {
            userToSelect = data.find((user) => user.id === session.user.id) || null;
          }
          if (!userToSelect) {
            userToSelect = data[data.length - 1];
          }
          if (userToSelect && userToSelect.id !== currentUser?.id) {
            setCurrentUser(userToSelect);
            hasInitializedRef.current = true;
            if (onUserChange && userCountChanged && hasInitializedRef.current) {
              onUserChange();
            }
          } else {
            hasInitializedRef.current = true;
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTimestamp]);

  const handleUserChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedUserId = event.target.value;
    const user = users.find((u) => u.id === selectedUserId) || null;
    setCurrentUser(user);
    onUserChange?.();
  };

  if (loading) {
    return <div className="text-xs text-zinc-500">Loading users...</div>;
  }

  return (
    <div className="space-y-2">
      <label htmlFor="user-switcher" className="block text-xs font-medium text-zinc-400">
        Acting User Context
      </label>
      <select
        id="user-switcher"
        value={currentUser?.id || ''}
        onChange={handleUserChange}
        className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-black/45 border border-white/[0.1] text-zinc-100 focus:outline-none focus:border-amber-400/60 cursor-pointer"
      >
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
      {currentUser && (
        <p className="text-xs text-zinc-500">
          Viewing app data as{' '}
          <span className="font-semibold text-amber-300">{currentUser.name}</span>.
        </p>
      )}
    </div>
  );
}
