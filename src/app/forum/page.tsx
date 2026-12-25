'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AppNavbar from '@/components/app-navbar';
import { useToast } from '@/context/toast-context';
import { useUser } from '@/context/user-context';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
  Plus,
  Pin,
  Lock,
  MessageSquare,
  Eye,
  Trash2,
  X,
  Sparkles,
  Film,
} from 'lucide-react';

interface Movie {
  id: string;
  title: string;
  year: number;
}

interface ForumCategory {
  id: string;
  name: string;
  description?: string;
  color?: string;
  isMovieLink: boolean;
  movie?: Movie;
  _count: {
    threads: number;
  };
}

interface Author {
  id: string;
  name: string;
}

interface ForumThread {
  id: string;
  title: string;
  isSticky: boolean;
  isLocked: boolean;
  views: number;
  createdAt: string;
  author: Author;
  category: {
    id: string;
    name: string;
    color?: string;
  };
  _count: {
    posts: number;
  };
  posts: Array<{
    id: string;
    createdAt: string;
    author: Author;
  }>;
}

function ForumPageContent() {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const { currentUser, isAdmin } = useUser();
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState<ForumCategory[]>([]);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNewThreadForm, setShowNewThreadForm] = useState(false);
  const [deletingThread, setDeletingThread] = useState<string | null>(null);
  const [newThreadData, setNewThreadData] = useState({
    title: '',
    content: '',
    categoryId: '',
  });

  const newThreadModalRef = useClickOutside<HTMLDivElement>({
    onClickOutside: () => {
      setShowNewThreadForm(false);
      setNewThreadData({ title: '', content: '', categoryId: '' });
    },
    enabled: showNewThreadForm,
  });

  const movieId = searchParams.get('movie');
  const movieTitle = searchParams.get('title');

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/forum/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
        if (data.length === 0 && session) {
          showToast(
            'Forum needs to be initialized. Click "Seed Forum" to add default categories.',
            'info'
          );
        }
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      showToast('Failed to load forum categories', 'error');
    }
  };

  const fetchThreads = async (categoryId?: string) => {
    try {
      const url = categoryId
        ? `/api/forum/threads?categoryId=${categoryId}`
        : '/api/forum/threads';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setThreads(data);
      }
    } catch (error) {
      console.error('Failed to fetch threads:', error);
      showToast('Failed to load forum threads', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryFilter = (categoryId: string | null) => {
    setSelectedCategory(categoryId);
    fetchThreads(categoryId || undefined);
  };

  useEffect(() => {
    fetchCategories();
    fetchThreads();

    if (movieId && movieTitle && session) {
      setNewThreadData((prev) => ({
        ...prev,
        title: `Discussion: ${decodeURIComponent(movieTitle)}`,
        content: `What did you think about ${decodeURIComponent(movieTitle)}? Share your thoughts, analysis, and opinions!\n\n`,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, movieTitle, session]);

  const createThread = async () => {
    if (!session || !currentUser) {
      showToast('Please sign in to create threads', 'error');
      return;
    }

    if (categories.length === 0) {
      showToast('Please initialize the forum first by clicking "Seed Forum"', 'error');
      return;
    }

    if (!newThreadData.title || !newThreadData.content || !newThreadData.categoryId) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    try {
      const response = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newThreadData,
          userId: currentUser.id,
        }),
      });

      if (response.ok) {
        showToast('Thread created successfully!', 'success');
        setShowNewThreadForm(false);
        setNewThreadData({ title: '', content: '', categoryId: '' });
        fetchThreads(selectedCategory || undefined);
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to create thread', 'error');
      }
    } catch (error) {
      console.error('Failed to create thread:', error);
      showToast('Failed to create thread', 'error');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const deleteThread = async (threadId: string) => {
    if (!session || !currentUser) {
      showToast('Please sign in to delete threads', 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete this thread? This action cannot be undone.')) {
      return;
    }

    setDeletingThread(threadId);
    try {
      const response = await fetch('/api/forum/threads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, userId: currentUser.id }),
      });

      if (response.ok) {
        showToast('Thread deleted successfully!', 'success');
        fetchThreads(selectedCategory || undefined);
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to delete thread', 'error');
      }
    } catch (error) {
      console.error('Failed to delete thread:', error);
      showToast('Failed to delete thread', 'error');
    } finally {
      setDeletingThread(null);
    }
  };

  const seedForum = async () => {
    if (!session || !currentUser) {
      showToast('Please sign in to seed the forum', 'error');
      return;
    }

    try {
      const response = await fetch('/api/forum/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });

      if (response.ok) {
        const result = await response.json();
        showToast(
          `Forum seeded successfully! ${result.categoriesCreated} categories created.`,
          'success'
        );
        fetchCategories();
        fetchThreads();
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to seed forum', 'error');
      }
    } catch (error) {
      console.error('Failed to seed forum:', error);
      showToast('Failed to seed forum', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-forum-atmosphere">
      <AppNavbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 space-y-6">
        {/* Movie Context Banner */}
        {movieId && movieTitle && (
          <div className="glass-panel rounded-2xl p-4 sm:p-5 border-purple-400/30 bg-purple-500/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center shrink-0">
                <Film size={17} className="text-purple-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-purple-100">
                  Discussing: {decodeURIComponent(movieTitle)}
                </h2>
                <p className="text-xs text-purple-200/75 mt-0.5">
                  Browse existing threads or start a dedicated conversation.
                </p>
              </div>
            </div>
            {session && (
              <button
                onClick={() => setShowNewThreadForm(true)}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 transition-colors shrink-0 cursor-pointer"
              >
                Start Discussion
              </button>
            )}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-purple-400/90 font-semibold mb-1.5">
              Community Lounge
            </p>
            <h1 className="font-display text-4xl sm:text-5xl text-zinc-50 tracking-tight leading-[1.05]">
              Discussion <span className="italic text-purple-300">Forum</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 mt-1.5">
              Debate plot twists, trade hot takes, and swap recommendations.
            </p>
          </div>

          {session && !movieId && (
            <button
              onClick={() => setShowNewThreadForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 transition-all shadow-lg shadow-purple-500/25 w-fit cursor-pointer"
            >
              <Plus size={16} />
              New Thread
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.15em] font-semibold text-zinc-400">
              Channels
            </span>
            {categories.length === 0 && session && (
              <button
                onClick={seedForum}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer"
              >
                <Sparkles size={13} /> Seed Forum
              </button>
            )}
          </div>

          {categories.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-zinc-400 mb-3">
                No categories found. Initialize the forum with default channels.
              </p>
              {session ? (
                <button
                  onClick={seedForum}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer"
                >
                  Initialize Forum
                </button>
              ) : (
                <p className="text-xs text-zinc-500">Sign in to initialize the forum.</p>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleCategoryFilter(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  selectedCategory === null
                    ? 'bg-purple-500 text-zinc-950 border-purple-400 shadow-[0_0_16px_-4px_rgba(168,85,247,0.65)]'
                    : 'bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-zinc-100 hover:bg-white/[0.08]'
                }`}
              >
                All Channels ({threads.length})
              </button>
              {categories.map((category) => {
                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryFilter(category.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white/[0.14] text-zinc-50 border-white/25'
                        : 'bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-zinc-100 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: category.color || '#a855f7' }}
                    />
                    <span>{category.name}</span>
                    <span className="font-mono-num text-xs opacity-60">
                      {category._count.threads}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Threads List */}
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-100">
              {selectedCategory
                ? categories.find((c) => c.id === selectedCategory)?.name
                : 'All Discussions'}
            </h2>
            <span className="text-xs font-mono-num text-zinc-500">
              {threads.length} {threads.length === 1 ? 'thread' : 'threads'}
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-zinc-400">Loading discussions...</div>
          ) : threads.length === 0 ? (
            <div className="p-12 text-center">
              <MessageSquare size={32} className="mx-auto text-zinc-700 mb-3" />
              <p className="text-zinc-300 font-medium">No discussions yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                {session
                  ? 'Start a new thread to kick off the conversation.'
                  : 'Sign in to start a discussion.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  className="p-4 sm:p-5 hover:bg-white/[0.03] transition-colors flex items-start justify-between gap-4"
                >
                  <Link href={`/forum/thread/${thread.id}`} className="flex-1 min-w-0 group">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      {thread.isSticky && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                          <Pin size={10} /> Pinned
                        </span>
                      )}
                      {thread.isLocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-400/30">
                          <Lock size={10} /> Locked
                        </span>
                      )}
                      <span
                        className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full font-medium bg-white/[0.06] text-zinc-200 border border-white/[0.08]"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: thread.category.color || '#a855f7' }}
                        />
                        {thread.category.name}
                      </span>
                    </div>

                    <h3 className="font-semibold text-base sm:text-lg text-zinc-100 group-hover:text-purple-300 transition-colors leading-snug">
                      {thread.title}
                    </h3>

                    <div className="text-xs text-zinc-500 mt-1.5 flex items-center gap-2 flex-wrap">
                      <span>
                        by <span className="text-zinc-300">{thread.author.name}</span>
                      </span>
                      <span>•</span>
                      <span className="font-mono-num">{formatDate(thread.createdAt)}</span>
                      {thread.posts[0] && (
                        <>
                          <span className="hidden sm:inline">•</span>
                          <span className="hidden sm:inline">
                            Last reply by{' '}
                            <span className="text-zinc-300">{thread.posts[0].author.name}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-3 text-xs font-mono-num text-zinc-400">
                      <span className="inline-flex items-center gap-1" title="Posts">
                        <MessageSquare size={13} className="text-purple-400" />
                        {thread._count.posts}
                      </span>
                      <span className="inline-flex items-center gap-1" title="Views">
                        <Eye size={13} className="text-zinc-500" />
                        {thread.views}
                      </span>
                    </div>

                    {currentUser && (thread.author.id === currentUser.id || isAdmin) && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          deleteThread(thread.id);
                        }}
                        disabled={deletingThread === thread.id}
                        className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 transition-colors cursor-pointer"
                        title={`Delete thread${
                          isAdmin && thread.author.id !== currentUser.id ? ' (Admin)' : ''
                        }`}
                      >
                        {deletingThread === thread.id ? (
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-rose-400 border-t-transparent" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Thread Modal */}
        {showNewThreadForm && (
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50 modal-backdrop"
            data-modal-backdrop="true"
          >
            <div
              ref={newThreadModalRef}
              className="bg-[#13131c] border border-white/[0.1] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-white/[0.08] bg-white/[0.02]">
                <h2 className="font-display text-2xl text-zinc-50">Start a Discussion</h2>
                <button
                  onClick={() => setShowNewThreadForm(false)}
                  className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Channel</label>
                  {categories.length === 0 ? (
                    <div className="w-full p-3 rounded-xl bg-black/30 border border-white/[0.08] text-zinc-500 text-sm">
                      No categories available. Initialize the forum first.
                    </div>
                  ) : (
                    <select
                      value={newThreadData.categoryId}
                      onChange={(e) =>
                        setNewThreadData((prev) => ({ ...prev, categoryId: e.target.value }))
                      }
                      className="w-full p-3 rounded-xl bg-black/45 border border-white/[0.1] text-sm text-zinc-100 focus:outline-none focus:border-purple-400/60"
                    >
                      <option value="">Select a channel</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                          {category.isMovieLink && category.movie && ` - ${category.movie.title}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Thread Title
                  </label>
                  <input
                    type="text"
                    value={newThreadData.title}
                    onChange={(e) =>
                      setNewThreadData((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="w-full p-3 rounded-xl bg-black/45 border border-white/[0.1] text-sm placeholder:text-zinc-500 focus:outline-none focus:border-purple-400/60"
                    placeholder="What's on your mind?"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Message</label>
                  <textarea
                    value={newThreadData.content}
                    onChange={(e) =>
                      setNewThreadData((prev) => ({ ...prev, content: e.target.value }))
                    }
                    className="w-full p-3 rounded-xl bg-black/45 border border-white/[0.1] text-sm placeholder:text-zinc-500 focus:outline-none focus:border-purple-400/60 h-36 resize-none"
                    placeholder="Start the discussion..."
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    onClick={() => setShowNewThreadForm(false)}
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createThread}
                    disabled={categories.length === 0}
                    className="px-5 py-2 rounded-xl text-sm font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 disabled:opacity-45 cursor-pointer"
                  >
                    Publish Thread
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ForumPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-forum-atmosphere flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-purple-400/20 border-t-purple-400" />
        </div>
      }
    >
      <ForumPageContent />
    </Suspense>
  );
}
