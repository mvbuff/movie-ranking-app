'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import AppNavbar from '@/components/app-navbar';
import { useToast } from '@/context/toast-context';
import { useUser } from '@/context/user-context';
import {
  ArrowLeft,
  Pin,
  Lock,
  Heart,
  MessageSquare,
  Pencil,
  Trash2,
  Eye,
} from 'lucide-react';

interface Author {
  id: string;
  name: string;
}

interface ForumPost {
  id: string;
  content: string;
  isFirstPost: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  author: Author;
  parentId?: string;
  replies?: ForumPost[];
  postLikes?: { userId: string }[];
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
}

export default function ThreadPage() {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const { currentUser, isAdmin } = useUser();
  const params = useParams();
  const threadId = params.id as string;

  const [thread, setThread] = useState<ForumThread | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPostContent, setNewPostContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [deletingPost, setDeletingPost] = useState<string | null>(null);
  const [deletingThread, setDeletingThread] = useState(false);

  useEffect(() => {
    if (threadId) {
      fetchThreadData();
      fetchPosts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId]);

  const fetchThreadData = async () => {
    try {
      const response = await fetch(`/api/forum/threads?threadId=${threadId}`);
      if (response.ok) {
        const threads = await response.json();
        if (threads.length > 0) setThread(threads[0]);
      }
    } catch (error) {
      console.error('Failed to fetch thread:', error);
    }
  };

  const fetchPosts = async () => {
    try {
      const response = await fetch(`/api/forum/posts?threadId=${threadId}`);
      if (response.ok) {
        const data = await response.json();
        setPosts(data);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      showToast('Failed to load posts', 'error');
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (content: string, parentId?: string) => {
    if (!session || !currentUser) {
      showToast('Please sign in to post', 'error');
      return;
    }

    if (!content.trim()) {
      showToast('Please enter a message', 'error');
      return;
    }

    try {
      const response = await fetch('/api/forum/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: content.trim(),
          threadId,
          parentId,
          userId: currentUser.id,
        }),
      });

      if (response.ok) {
        showToast('Reply posted!', 'success');
        setNewPostContent('');
        setReplyContent('');
        setReplyingTo(null);
        setEditingPost(null);
        setEditContent('');
        fetchPosts();
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to create post', 'error');
      }
    } catch (error) {
      console.error('Failed to create post:', error);
      showToast('Failed to create post', 'error');
    }
  };

  const editPost = async (postId: string, content: string) => {
    if (!session || !currentUser) {
      showToast('Please sign in to edit posts', 'error');
      return;
    }

    if (!content.trim()) {
      showToast('Please enter a message', 'error');
      return;
    }

    try {
      const response = await fetch('/api/forum/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          content: content.trim(),
          userId: currentUser.id,
        }),
      });

      if (response.ok) {
        showToast('Post updated!', 'success');
        setEditingPost(null);
        setEditContent('');
        fetchPosts();
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to edit post', 'error');
      }
    } catch (error) {
      console.error('Failed to edit post:', error);
      showToast('Failed to edit post', 'error');
    }
  };

  const deletePost = async (postId: string) => {
    if (!session || !currentUser) return;
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    setDeletingPost(postId);
    try {
      const response = await fetch('/api/forum/posts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, userId: currentUser.id }),
      });

      if (response.ok) {
        showToast('Post deleted!', 'success');
        fetchPosts();
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to delete post', 'error');
      }
    } catch (error) {
      console.error('Failed to delete post:', error);
      showToast('Failed to delete post', 'error');
    } finally {
      setDeletingPost(null);
    }
  };

  const likePost = async (postId: string) => {
    if (!session || !currentUser) {
      showToast('Please sign in to like posts', 'error');
      return;
    }

    const updatedPosts = posts.map((post) => {
      const updatePostLikes = (p: ForumPost): ForumPost => {
        if (p.id === postId) {
          const postLikes = p.postLikes || [];
          const hasLiked = postLikes.some((like) => like.userId === currentUser.id);
          return hasLiked
            ? {
                ...p,
                likes: p.likes - 1,
                postLikes: postLikes.filter((like) => like.userId !== currentUser.id),
              }
            : {
                ...p,
                likes: p.likes + 1,
                postLikes: [...postLikes, { userId: currentUser.id }],
              };
        }
        return {
          ...p,
          replies: p.replies ? p.replies.map(updatePostLikes) : [],
        };
      };
      return updatePostLikes(post);
    });

    setPosts(updatedPosts);

    try {
      const response = await fetch('/api/forum/posts/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, userId: currentUser.id }),
      });

      if (!response.ok) {
        const error = await response.json();
        showToast(error.error || 'Failed to like post', 'error');
        fetchPosts();
      }
    } catch {
      showToast('Failed to like post', 'error');
      fetchPosts();
    }
  };

  const deleteThreadFromPage = async () => {
    if (!session || !currentUser || !thread) return;
    if (
      !confirm(
        'Are you sure you want to delete this entire thread? This will delete all posts and cannot be undone.'
      )
    ) {
      return;
    }

    setDeletingThread(true);
    try {
      const response = await fetch('/api/forum/threads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, userId: currentUser.id }),
      });

      if (response.ok) {
        showToast('Thread deleted!', 'success');
        window.location.href = '/forum';
      } else {
        const error = await response.json();
        showToast(error.error || 'Failed to delete thread', 'error');
      }
    } catch {
      showToast('Failed to delete thread', 'error');
    } finally {
      setDeletingThread(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderPost = (post: ForumPost, isNested = false) => {
    const isLiked = (post.postLikes || []).some((like) => like.userId === currentUser?.id);

    return (
      <div
        key={post.id}
        className={`rounded-2xl p-5 transition-all ${
          isNested
            ? 'ml-5 sm:ml-9 mt-3 bg-black/30 border border-white/[0.06] border-l-2 border-l-purple-400/50'
            : post.isFirstPost
            ? 'glass-panel border-purple-400/25'
            : 'glass-panel'
        }`}
      >
        <div className="flex justify-between items-start gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-purple-200 font-bold text-xs">
              {post.author.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-zinc-100">{post.author.name}</span>
                {post.isFirstPost && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/15 text-purple-300 border border-purple-400/30">
                    OP
                  </span>
                )}
              </div>
              <div className="text-[11px] text-zinc-500 font-mono-num">
                {formatDate(post.createdAt)}
                {post.updatedAt &&
                  new Date(post.updatedAt).getTime() > new Date(post.createdAt).getTime() + 60000 && (
                    <span className="ml-1.5 text-purple-400">(edited)</span>
                  )}
              </div>
            </div>
          </div>

          {currentUser &&
            (post.author.id === currentUser.id || (!post.isFirstPost && isAdmin)) && (
              <div className="flex items-center gap-1">
                {post.author.id === currentUser.id && (
                  <button
                    onClick={() => {
                      setEditingPost(post.id);
                      setEditContent(post.content);
                      setReplyingTo(null);
                    }}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] cursor-pointer"
                    title="Edit post"
                  >
                    <Pencil size={14} />
                  </button>
                )}
                {!post.isFirstPost && (
                  <button
                    onClick={() => deletePost(post.id)}
                    disabled={deletingPost === post.id}
                    className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer"
                    title="Delete post"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            )}
        </div>

        {editingPost === post.id ? (
          <div className="space-y-3 my-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-3 rounded-xl bg-black/50 border border-amber-400/40 text-sm text-zinc-100 focus:outline-none resize-none"
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setEditingPost(null);
                  setEditContent('');
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => editPost(post.id, editContent)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap mb-4">
            {post.content}
          </p>
        )}

        <div className="flex items-center gap-3">
          {session && !thread?.isLocked && editingPost !== post.id && (
            <button
              onClick={() => {
                if (replyingTo === post.id) {
                  setReplyingTo(null);
                } else {
                  setReplyingTo(post.id);
                  setEditingPost(null);
                  setEditContent('');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 hover:text-purple-200 cursor-pointer"
            >
              <MessageSquare size={13} />
              <span>{replyingTo === post.id ? 'Cancel Reply' : 'Reply'}</span>
            </button>
          )}

          {session ? (
            <button
              onClick={() => likePost(post.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                isLiked
                  ? 'bg-rose-500/20 text-rose-300 border-rose-400/35'
                  : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-rose-300'
              }`}
            >
              <Heart size={12} className={isLiked ? 'fill-current' : ''} />
              <span className="font-mono-num">{post.likes}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-500 font-mono-num">
              <Heart size={12} /> {post.likes}
            </span>
          )}
        </div>

        {replyingTo === post.id && (
          <div className="mt-4 p-4 rounded-xl bg-black/40 border border-white/[0.08] space-y-2.5">
            <p className="text-xs text-zinc-400">Replying to {post.author.name}</p>
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="w-full p-3 rounded-xl bg-black/50 border border-white/[0.1] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-purple-400/60 resize-none"
              rows={3}
              placeholder="Write your reply..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReplyingTo(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => createPost(replyContent, post.id)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 cursor-pointer"
              >
                Post Reply
              </button>
            </div>
          </div>
        )}

        {post.replies && post.replies.length > 0 && (
          <div className="mt-3">{post.replies.map((reply) => renderPost(reply, true))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-forum-atmosphere">
      <AppNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 space-y-5">
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-9 w-9 border-2 border-purple-400/20 border-t-purple-400 mx-auto" />
          </div>
        ) : !thread ? (
          <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
            <h1 className="font-display text-3xl text-zinc-100">Thread Not Found</h1>
            <Link href="/forum" className="text-sm text-purple-300 hover:text-purple-200">
              ← Back to Forum
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/forum"
                className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
              >
                <ArrowLeft size={16} /> Back to Forum
              </Link>

              {currentUser && (thread.author.id === currentUser.id || isAdmin) && (
                <button
                  onClick={deleteThreadFromPage}
                  disabled={deletingThread}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/30 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                  {deletingThread ? 'Deleting...' : 'Delete Thread'}
                </button>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {thread.isSticky && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    <Pin size={11} /> Pinned
                  </span>
                )}
                {thread.isLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-rose-500/15 text-rose-300 border border-rose-400/30">
                    <Lock size={11} /> Locked
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs bg-white/[0.06] text-zinc-200 border border-white/[0.08]">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: thread.category.color || '#a855f7' }}
                  />
                  {thread.category.name}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl text-zinc-50 leading-tight">
                {thread.title}
              </h1>

              <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono-num">
                <span>Started by {thread.author.name}</span>
                <span>•</span>
                <span>{formatDate(thread.createdAt)}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Eye size={12} /> {thread.views}
                </span>
              </div>
            </div>

            <div className="space-y-3">{posts.map((post) => renderPost(post))}</div>

            {session && !thread.isLocked ? (
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-zinc-100">Add a Reply</h3>
                <textarea
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-black/45 border border-white/[0.1] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-purple-400/60 resize-none"
                  rows={4}
                  placeholder="Share your thoughts..."
                />
                <div className="flex justify-end">
                  <button
                    onClick={() => createPost(newPostContent)}
                    className="px-5 py-2 rounded-xl text-sm font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 transition-colors cursor-pointer"
                  >
                    Post Reply
                  </button>
                </div>
              </div>
            ) : !session ? (
              <div className="glass-panel rounded-2xl p-6 text-center space-y-3">
                <p className="text-sm text-zinc-400">Sign in to join the discussion.</p>
                <Link
                  href="/login"
                  className="inline-block px-5 py-2 rounded-xl text-sm font-semibold bg-purple-500 hover:bg-purple-400 text-zinc-950 transition-colors"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-6 text-center">
                <p className="text-sm text-zinc-400">
                  This thread is locked and no longer accepting replies.
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
