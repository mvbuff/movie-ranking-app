'use client';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/context/user-context';
import { useToast } from '@/context/toast-context';
import { useDebounce } from '@/hooks/useDebounce';
import { Users, Sliders, CheckSquare, Square } from 'lucide-react';
import { RestaurantCalculateScoresButton } from './restaurant-score-components';

interface RestaurantFriendListProps {
  onCalculationComplete: () => void;
  onClose?: () => void;
}

interface RestaurantFriend {
  id: string;
  name: string;
  status: 'PENDING' | 'ACTIVE';
  isFriend: boolean;
  weight: number;
}

interface UserData {
  id: string;
  name: string;
  status: 'PENDING' | 'ACTIVE';
}

interface WeightPreference {
  friendId: string;
  weight: number;
}

const getWeightBadgeStyle = (weight: number) => {
  if (weight < 0.5) return 'text-rose-300 bg-rose-500/15 border-rose-400/30';
  if (weight < 1.5) return 'text-sky-300 bg-sky-500/15 border-sky-400/30';
  return 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30';
};

function RestaurantFriendList({ onCalculationComplete, onClose }: RestaurantFriendListProps) {
  const { currentUser } = useUser();
  const { showToast } = useToast();
  const [friends, setFriends] = useState<RestaurantFriend[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCalculationComplete = () => {
    onCalculationComplete?.();
    onClose?.();
  };

  const fetchFriendData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);

    try {
      const [usersRes, preferencesRes] = await Promise.all([
        fetch('/api/users'),
        fetch(`/api/restaurant-weight-preferences?userId=${currentUser.id}`),
      ]);

      const allUsers = await usersRes.json();
      const preferences = await preferencesRes.json();

      const prefsMap = new Map(preferences.map((p: WeightPreference) => [p.friendId, p.weight]));
      const friendData = allUsers
        .filter((user: UserData) => user.id !== currentUser.id)
        .map((user: UserData) => ({
          ...user,
          isFriend: prefsMap.has(user.id),
          weight: prefsMap.get(user.id) ?? 1.0,
        }));

      if (preferences.length === 0 && friendData.length > 0) {
        const autoSelectedFriends = friendData.map((friend: RestaurantFriend) => ({
          ...friend,
          isFriend: true,
          weight: 1.0,
        }));

        setFriends(autoSelectedFriends);

        try {
          await fetch('/api/restaurant-weight-preferences/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: currentUser.id,
              friendIds: friendData.map((f: RestaurantFriend) => f.id),
              isFriend: true,
            }),
          });
          onCalculationComplete?.();
        } catch (error) {
          console.error('Failed to save default restaurant friend weights:', error);
          setFriends(friendData);
        }
      } else {
        setFriends(friendData);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, onCalculationComplete]);

  useEffect(() => {
    fetchFriendData();
  }, [fetchFriendData]);

  const [weightChange, setWeightChange] = useState<{ friendId: string; weight: number } | null>(
    null
  );
  const [debouncedWeightChange] = useDebounce(weightChange, 500);

  const handleToggleFriend = async (friendId: string, isCurrentlyFriend: boolean) => {
    try {
      if (isCurrentlyFriend) {
        await fetch('/api/restaurant-weight-preferences', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser?.id, friendId }),
        });
        setFriends((prev) =>
          prev.map((f) => (f.id === friendId ? { ...f, isFriend: false, weight: 1.0 } : f))
        );
        showToast('Friend removed from restaurant scoring', 'success');
      } else {
        await fetch('/api/restaurant-weight-preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser?.id, friendId, weight: 1.0 }),
        });
        setFriends((prev) =>
          prev.map((f) => (f.id === friendId ? { ...f, isFriend: true, weight: 1.0 } : f))
        );
        showToast('Friend added to restaurant scoring', 'success');
      }
    } catch (error) {
      console.error('Failed to toggle friend:', error);
      showToast('Failed to update friend status', 'error');
    }
  };

  const handleWeightChange = (friendId: string, weight: number) => {
    setFriends((prev) => prev.map((f) => (f.id === friendId ? { ...f, weight } : f)));
    setWeightChange({ friendId, weight });
  };

  useEffect(() => {
    if (debouncedWeightChange && currentUser) {
      const { friendId, weight } = debouncedWeightChange;
      fetch('/api/restaurant-weight-preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, friendId, weight }),
      }).catch((error) => {
        console.error('Failed to update weight:', error);
        showToast('Failed to update weight', 'error');
      });
    }
  }, [debouncedWeightChange, currentUser, showToast]);

  const handleSelectAll = async (selectAll: boolean) => {
    try {
      const friendIds = friends.map((f) => f.id);
      await fetch('/api/restaurant-weight-preferences/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id,
          friendIds,
          isFriend: selectAll,
        }),
      });

      setFriends((prev) =>
        prev.map((f) => ({ ...f, isFriend: selectAll, weight: selectAll ? 1.0 : f.weight }))
      );
      showToast(
        selectAll
          ? 'All friends selected for restaurant scoring'
          : 'All friends unselected from restaurant scoring',
        'success'
      );
    } catch (error) {
      console.error('Failed to select/unselect all:', error);
      showToast('Failed to update friends', 'error');
    }
  };

  const activeCount = friends.filter((f) => f.isFriend).length;

  return (
    <div className="glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/40 animate-fade-in-down">
      <div className="px-5 py-4 border-b border-white/[0.07] bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center">
            <Sliders size={17} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">Dining Taste Weights</h2>
            <p className="text-xs text-zinc-400">
              {activeCount} of {friends.length} friends active • Weight whose food taste you trust
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleSelectAll(true)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
          >
            Select All
          </button>
          <button
            onClick={() => handleSelectAll(false)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
          >
            Clear
          </button>
          <RestaurantCalculateScoresButton
            onCalculationComplete={handleCalculationComplete}
            compact={true}
          />
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-zinc-400">Loading dining friends...</div>
      ) : friends.length === 0 ? (
        <div className="p-8 text-center">
          <Users size={28} className="mx-auto text-zinc-600 mb-2" />
          <p className="text-sm text-zinc-400">No other users found to manage.</p>
        </div>
      ) : (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto">
          {friends.map((friend) => (
            <div
              key={friend.id}
              className={`p-3.5 rounded-xl border transition-all ${
                friend.isFriend
                  ? 'bg-white/[0.035] border-white/[0.09]'
                  : 'bg-black/25 border-white/[0.04] opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <button
                  onClick={() => handleToggleFriend(friend.id, friend.isFriend)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                >
                  {friend.isFriend ? (
                    <CheckSquare size={17} className="text-emerald-400 shrink-0" />
                  ) : (
                    <Square size={17} className="text-zinc-600 group-hover:text-zinc-400 shrink-0" />
                  )}
                  <div className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-xs font-bold text-zinc-200 shrink-0">
                    {friend.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-zinc-100 truncate">
                    {friend.name}
                  </span>
                </button>

                {friend.isFriend && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-mono-num font-bold border shrink-0 ${getWeightBadgeStyle(
                      friend.weight
                    )}`}
                  >
                    {Math.round(friend.weight * 100)}%
                  </span>
                )}
              </div>

              {friend.isFriend && (
                <div className="pl-1">
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.05"
                    value={friend.weight}
                    onChange={(e) => handleWeightChange(friend.id, parseFloat(e.target.value))}
                    className="weight-slider w-full cursor-pointer"
                    style={{
                      background:
                        'linear-gradient(to right, rgba(244,63,94,0.8) 0%, rgba(244,63,94,0.8) 25%, rgba(56,189,248,0.8) 25%, rgba(56,189,248,0.8) 75%, rgba(16,185,129,0.85) 75%, rgba(16,185,129,0.85) 100%)',
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RestaurantFriendList;
