'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  Clock,
  Folder,
  Inbox,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';
import { TaskFormModal } from './TaskFormModal';
import { TaskDetailModal } from './TaskDetailModal';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { ProfileModal } from './ProfileModal';
import {
  createUserTask,
  DEFAULT_CATEGORIES,
  deleteUserTask,
  fetchUserTasks,
  getLocalDateAndTime,
  isTaskOverdue,
  isTaskUpcoming,
  TASK_LIMITS,
  updateUserTaskDetails,
  updateUserTaskStatus,
  type TaskInput,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/tasks';

type SidebarView = 'all' | 'pending' | 'overdue' | 'upcoming' | 'done';
type StatusFilter = 'all' | TaskStatus;
type PriorityFilter = 'all' | TaskPriority;
type ScheduleFilter = 'all' | 'overdue' | 'upcoming' | 'no_date';
type SortOption = 'newest' | 'due_date' | 'priority' | 'title';

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

export function TaskWorkspace() {
  const { user, profile, authReady, logOut } = useFirebaseAuth();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Navigation & filter state
  const [activeView, setActiveView] = useState<SidebarView>('all');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quick add state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [viewingTask, setViewingTask] = useState<TaskItem | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<TaskItem | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Track which task IDs have an active mutation
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [avatarFailed, setAvatarFailed] = useState(false);

  const uid = user?.uid ?? null;
  const { dateIso: todayIso } = getLocalDateAndTime();

  const loadTasks = useCallback(async () => {
    if (!authReady || !uid) return;
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const items = await fetchUserTasks(uid);
      setTasks(items);
    } catch (err) {
      console.error('Error loading tasks:', err);
      setErrorMsg('Unable to load your tasks right now. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authReady, uid]);

  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    fetchUserTasks(uid)
      .then((items) => {
        if (!active) return;
        setTasks(items);
        setErrorMsg(null);
      })
      .catch((err) => {
        console.error('Error loading tasks:', err);
        if (active) {
          setErrorMsg('Unable to load your tasks right now. Please try again.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [authReady, uid]);

  const categoriesList = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of DEFAULT_CATEGORIES) {
      map.set(cat, 0);
    }
    for (const t of tasks) {
      const cat = t.category || 'Personal';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [tasks]);

  const counts = useMemo(() => {
    let pending = 0;
    let overdue = 0;
    let upcoming = 0;
    let done = 0;
    const now = new Date();

    for (const t of tasks) {
      if (t.status === 'done') {
        done += 1;
      } else {
        pending += 1;
        if (isTaskOverdue(t, now)) {
          overdue += 1;
        } else if (isTaskUpcoming(t, now)) {
          upcoming += 1;
        }
      }
    }

    return {
      total: tasks.length,
      pending,
      overdue,
      upcoming,
      done,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();

    const filtered = tasks.filter((task) => {
      if (activeCategory && task.category !== activeCategory) {
        return false;
      }

      if (!activeCategory) {
        if (activeView === 'pending') {
          if (task.status === 'done') return false;
        } else if (activeView === 'overdue') {
          if (!isTaskOverdue(task, now)) return false;
        } else if (activeView === 'upcoming') {
          if (!isTaskUpcoming(task, now)) return false;
        } else if (activeView === 'done') {
          if (task.status !== 'done') return false;
        }
      }

      if (statusFilter !== 'all' && task.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }

      if (scheduleFilter === 'overdue' && !isTaskOverdue(task, now)) {
        return false;
      }
      if (scheduleFilter === 'upcoming' && !isTaskUpcoming(task, now)) {
        return false;
      }
      if (scheduleFilter === 'no_date' && Boolean(task.dueDate)) {
        return false;
      }

      if (q) {
        const haystack = `${task.title} ${task.notes} ${task.category}`.toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'due_date') {
        const da = a.dueDate ? `${a.dueDate}T${a.dueTime || '23:59'}` : '9999-12-31T23:59';
        const db = b.dueDate ? `${b.dueDate}T${b.dueTime || '23:59'}` : '9999-12-31T23:59';
        if (da !== db) return da.localeCompare(db);
      } else if (sortBy === 'priority') {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (diff !== 0) return diff;
      } else if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      const ta = a.createdAt ? a.createdAt.getTime() : 0;
      const tb = b.createdAt ? b.createdAt.getTime() : 0;
      return tb - ta;
    });

    return sorted;
  }, [
    tasks,
    activeCategory,
    activeView,
    statusFilter,
    priorityFilter,
    scheduleFilter,
    searchQuery,
    sortBy,
  ]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    const trimmed = quickTitle.trim().slice(0, TASK_LIMITS.TITLE_MAX);
    if (!trimmed) return;

    setQuickSaving(true);
    setErrorMsg(null);
    try {
      const created = await createUserTask(uid, {
        title: trimmed,
        notes: '',
        status: 'todo',
        priority: 'medium',
        category: activeCategory ?? 'Personal',
        dueDate: activeView === 'upcoming' ? todayIso : '',
        dueTime: '',
      });
      setTasks((prev) => [created, ...prev]);
      setQuickTitle('');
    } catch {
      setErrorMsg('Failed to create task. Please try again.');
    } finally {
      setQuickSaving(false);
    }
  };

  const handleModalSave = async (input: TaskInput) => {
    if (!uid) return;
    if (editingTask) {
      const updated = await updateUserTaskDetails(uid, editingTask.id, input);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id ? { ...t, ...updated, updatedAt: new Date() } : t
        )
      );
    } else {
      const created = await createUserTask(uid, input);
      setTasks((prev) => [created, ...prev]);
    }
  };

  const handleStatusChange = async (task: TaskItem, nextStatus: TaskStatus) => {
    if (!uid || task.status === nextStatus) return;
    const previousStatus = task.status;

    setBusyIds((prev) => ({ ...prev, [task.id]: true }));
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus, updatedAt: new Date() } : t))
    );
    setErrorMsg(null);

    try {
      await updateUserTaskStatus(uid, task.id, nextStatus);
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: previousStatus } : t))
      );
      setErrorMsg('Could not update task status. Please try again.');
    } finally {
      setBusyIds((prev) => ({ ...prev, [task.id]: false }));
    }
  };

  const handleDeleteConfirm = async (task: TaskItem) => {
    if (!uid) return;
    setErrorMsg(null);
    try {
      await deleteUserTask(uid, task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setTaskToDelete(null);
    } catch {
      setErrorMsg('Could not delete task. Please try again.');
      setTaskToDelete(null);
    }
  };

  const selectOverviewView = (view: SidebarView) => {
    setActiveCategory(null);
    setActiveView(view);
    setStatusFilter('all');
    setScheduleFilter('all');
    setMobileMenuOpen(false);
  };

  const resetFilters = () => {
    setActiveCategory(null);
    setActiveView('all');
    setStatusFilter('all');
    setPriorityFilter('all');
    setScheduleFilter('all');
    setSearchQuery('');
  };

  const currentBreadcrumb = activeCategory
    ? activeCategory
    : activeView === 'all'
    ? 'All Tasks'
    : activeView === 'pending'
    ? 'Pending Tasks'
    : activeView === 'overdue'
    ? 'Overdue Tasks'
    : activeView === 'upcoming'
    ? 'Upcoming Tasks'
    : 'Completed Tasks';

  const displayName = profile?.displayName || user?.displayName || 'Personal Account';
  const email = profile?.email || user?.email || '';
  const photoURL = profile?.photoURL || user?.photoURL || '';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const hasActiveFilters =
    Boolean(activeCategory) ||
    activeView !== 'all' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    scheduleFilter !== 'all' ||
    Boolean(searchQuery.trim());

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Noty
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-slate-400">Overview</p>
          <nav className="space-y-1" aria-label="Task Views">
            <button
              type="button"
              onClick={() => selectOverviewView('all')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                !activeCategory && activeView === 'all'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Inbox className="w-4 h-4 shrink-0" />
                <span className="truncate">All Tasks</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">{counts.total}</span>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('pending')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                !activeCategory && activeView === 'pending'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Clock className="w-4 h-4 shrink-0" />
                <span className="truncate">Pending</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">{counts.pending}</span>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('overdue')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                !activeCategory && activeView === 'overdue'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">Overdue</span>
              </span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  !activeCategory && activeView === 'overdue'
                    ? 'opacity-90'
                    : counts.overdue > 0
                    ? 'text-red-600 font-semibold'
                    : 'opacity-75'
                }`}
              >
                {counts.overdue}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('upcoming')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                !activeCategory && activeView === 'upcoming'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span className="truncate">Upcoming</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">{counts.upcoming}</span>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('done')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                !activeCategory && activeView === 'done'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Check className="w-4 h-4 shrink-0" />
                <span className="truncate">Completed</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">{counts.done}</span>
            </button>
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-slate-400">Categories</p>
          <div className="space-y-1">
            {categoriesList.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setActiveView('all');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">{cat}</span>
                </span>
                <span className="font-mono text-xs tabular-nums opacity-75">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 shrink-0 space-y-2.5">
        <div className="flex items-center gap-3">
          {photoURL && !avatarFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials || 'U'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{displayName}</p>
            <p className="text-xs text-slate-500 truncate">{email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setProfileModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span>Profile</span>
          </button>

          <button
            type="button"
            onClick={logOut}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Workspace</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentBreadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative hidden md:block w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
          {/* Mobile Search */}
          <div className="md:hidden relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>

          {/* Interactive Task Overview Strip */}
          <section
            aria-label="Task Overview"
            className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => selectOverviewView('pending')}
              className={`px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                !activeCategory && activeView === 'pending' ? 'bg-slate-50' : ''
              }`}
            >
              <p className="text-xs font-medium text-slate-500 mb-1">Pending</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {counts.pending}
              </p>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('overdue')}
              className={`px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                !activeCategory && activeView === 'overdue' ? 'bg-slate-50' : ''
              }`}
            >
              <p className="text-xs font-medium text-slate-500 mb-1">Overdue</p>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  counts.overdue > 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {counts.overdue}
              </p>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('upcoming')}
              className={`px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                !activeCategory && activeView === 'upcoming' ? 'bg-slate-50' : ''
              }`}
            >
              <p className="text-xs font-medium text-slate-500 mb-1">Upcoming</p>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  counts.upcoming > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {counts.upcoming}
              </p>
            </button>

            <button
              type="button"
              onClick={() => selectOverviewView('done')}
              className={`px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                !activeCategory && activeView === 'done' ? 'bg-slate-50' : ''
              }`}
            >
              <p className="text-xs font-medium text-slate-500 mb-1">Completed</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                {counts.done}
              </p>
            </button>
          </section>

          {/* Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4"
            >
              <p className="text-sm text-red-800">{errorMsg}</p>
              <button
                type="button"
                onClick={loadTasks}
                className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-white border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Filter & Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'todo', label: 'To Do' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'done', label: 'Done' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <select
                aria-label="Filter by schedule"
                value={scheduleFilter}
                onChange={(e) => setScheduleFilter(e.target.value as ScheduleFilter)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">All Schedules</option>
                <option value="overdue">Overdue</option>
                <option value="upcoming">Upcoming</option>
                <option value="no_date">No Due Date</option>
              </select>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>

              <select
                aria-label="Sort tasks"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="newest">Sort: Newest</option>
                <option value="due_date">Sort: Due Date &amp; Time</option>
                <option value="priority">Sort: Priority</option>
                <option value="title">Sort: Title</option>
              </select>

              <button
                type="button"
                onClick={loadTasks}
                disabled={refreshing || loading}
                aria-label="Refresh tasks"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Quick Add Task Bar */}
          <form
            onSubmit={handleQuickCreate}
            className="bg-white border border-slate-200 rounded-xl p-2 flex items-center gap-2"
          >
            <input
              type="text"
              value={quickTitle}
              maxLength={TASK_LIMITS.TITLE_MAX}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={`Quick add task${activeCategory ? ` to ${activeCategory}` : ''}...`}
              aria-label="Quick add task title"
              className="flex-1 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
            />
            <button
              type="submit"
              disabled={quickSaving || !quickTitle.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              {quickSaving ? 'Adding...' : 'Add Task'}
            </button>
          </form>

          {/* Task List Surface */}
          <section
            aria-label="Task List"
            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            {loading ? (
              <div className="divide-y divide-slate-200">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 flex-1">
                      <div className="w-5 h-5 rounded-md bg-slate-100 animate-pulse shrink-0" />
                      <div className="space-y-2 flex-1 max-w-md">
                        <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
                        <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
                      </div>
                    </div>
                    <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse" />
                  </div>
                ))}
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h2 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  {hasActiveFilters ? 'No tasks match your current filters' : 'Your task ledger is empty'}
                </h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                  {hasActiveFilters
                    ? 'Try clearing your search or switching back to all tasks.'
                    : 'Create your first task to start organizing priorities, due dates, and personal descriptions.'}
                </p>
                <div className="flex items-center justify-center gap-3">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setFormModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create First Task</span>
                  </button>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                <AnimatePresence initial={false}>
                  {filteredTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const overdue = isTaskOverdue(task);
                    const dueToday = !isDone && !overdue && task.dueDate === todayIso;
                    const isBusy = Boolean(busyIds[task.id]);
                    const formattedDue = task.dueDate
                      ? task.dueTime
                        ? `${task.dueDate} ${task.dueTime}`
                        : task.dueDate
                      : '';

                    return (
                      <motion.li
                        key={task.id}
                        layout="position"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="px-4 sm:px-5 py-3.5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(task, isDone ? 'todo' : 'done')
                            }
                            aria-label={
                              isDone
                                ? `Reopen "${task.title}"`
                                : `Mark "${task.title}" as complete`
                            }
                            className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 ${
                              isDone
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300 text-transparent hover:border-slate-500'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <button
                                type="button"
                                onClick={() => setViewingTask(task)}
                                className={`text-left text-sm font-medium leading-snug break-words hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded ${
                                  isDone ? 'line-through text-slate-400' : 'text-slate-900'
                                }`}
                              >
                                {task.title}
                              </button>
                            </div>

                            {task.notes && (
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                                {task.notes}
                              </p>
                            )}

                            {/* Clean Unboxed Metadata with Middot Separators */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                              <span>{task.category || 'Personal'}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  task.priority === 'high'
                                    ? 'text-red-600 font-medium'
                                    : task.priority === 'medium'
                                    ? 'text-amber-700 font-medium'
                                    : 'text-slate-500'
                                }
                              >
                                {PRIORITY_LABEL[task.priority]}
                              </span>

                              {formattedDue && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`font-mono tabular-nums ${
                                      overdue
                                        ? 'text-red-600 font-medium'
                                        : dueToday
                                        ? 'text-amber-700 font-medium'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {overdue
                                      ? `Overdue (${formattedDue})`
                                      : dueToday
                                      ? `Due today (${formattedDue})`
                                      : `Due ${formattedDue}`}
                                  </span>
                                </>
                              )}

                              {task.status === 'in_progress' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-slate-700 font-medium">
                                    {STATUS_LABEL[task.status]}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pl-9 sm:pl-0 shrink-0">
                          <select
                            aria-label={`Change status for ${task.title}`}
                            disabled={isBusy}
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task, e.target.value as TaskStatus)
                            }
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(task);
                              setFormModalOpen(true);
                            }}
                            aria-label={`Edit ${task.title}`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setTaskToDelete(task)}
                            aria-label={`Delete ${task.title}`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            )}
          </section>
        </main>
      </div>

      {formModalOpen && (
        <TaskFormModal
          key={editingTask?.id ?? 'new'}
          editingTask={editingTask}
          availableCategories={categoriesList.map(([cat]) => cat)}
          onClose={() => {
            setFormModalOpen(false);
            setEditingTask(null);
          }}
          onSubmit={handleModalSave}
        />
      )}

      <TaskDetailModal
        task={viewingTask}
        onClose={() => setViewingTask(null)}
        onEdit={(task) => {
          setEditingTask(task);
          setFormModalOpen(true);
        }}
        onDelete={(task) => setTaskToDelete(task)}
        onToggleComplete={(task) =>
          handleStatusChange(task, task.status === 'done' ? 'todo' : 'done')
        }
      />

      <DeleteConfirmModal
        task={taskToDelete}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />

      {profileModalOpen && (
        <ProfileModal onClose={() => setProfileModalOpen(false)} />
      )}
    </div>
  );
}
