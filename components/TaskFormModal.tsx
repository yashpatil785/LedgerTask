'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  TASK_LIMITS,
  type TaskInput,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/tasks';

interface TaskFormModalProps {
  editingTask: TaskItem | null;
  availableCategories: string[];
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
}

export function TaskFormModal({
  editingTask,
  availableCategories,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [notes, setNotes] = useState(editingTask?.notes ?? '');
  const [status, setStatus] = useState<TaskStatus>(editingTask?.status ?? 'todo');
  const [priority, setPriority] = useState<TaskPriority>(editingTask?.priority ?? 'medium');
  const [category, setCategory] = useState(editingTask?.category || 'Personal');
  const [dueDate, setDueDate] = useState(editingTask?.dueDate ?? '');
  const [dueTime, setDueTime] = useState(editingTask?.dueTime ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...availableCategories])
  ).slice(0, 8);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Please enter a task title.');
      return;
    }
    if (trimmedTitle.length > TASK_LIMITS.TITLE_MAX) {
      setFormError(`Title must be ${TASK_LIMITS.TITLE_MAX} characters or fewer.`);
      return;
    }
    if (notes.trim().length > TASK_LIMITS.NOTES_MAX) {
      setFormError(`Description must be ${TASK_LIMITS.NOTES_MAX} characters or fewer.`);
      return;
    }
    const trimmedCategory = category.trim() || 'Personal';
    if (trimmedCategory.length > TASK_LIMITS.CATEGORY_MAX) {
      setFormError(`Category must be ${TASK_LIMITS.CATEGORY_MAX} characters or fewer.`);
      return;
    }
    if (dueDate && !TASK_LIMITS.DUE_DATE_REGEX.test(dueDate)) {
      setFormError('Due date must use YYYY-MM-DD format.');
      return;
    }
    if (dueTime && !dueDate) {
      setFormError('Please select a due date before setting a due time.');
      return;
    }
    if (dueTime && !TASK_LIMITS.DUE_TIME_REGEX.test(dueTime)) {
      setFormError('Due time must use HH:MM format.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmit({
        title: trimmedTitle,
        notes: notes.trim(),
        status,
        priority,
        category: trimmedCategory,
        dueDate,
        dueTime: dueDate ? dueTime : '',
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="task-modal-title" className="font-display text-base font-semibold text-slate-900">
            {editingTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {formError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              {formError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="task-title" className="text-xs font-medium text-slate-700">
                Title
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {title.length}/{TASK_LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              id="task-title"
              type="text"
              required
              autoFocus
              maxLength={TASK_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Finalize quarterly budget review"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="task-notes" className="text-xs font-medium text-slate-700">
                Description
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {notes.length}/{TASK_LIMITS.NOTES_MAX}
              </span>
            </div>
            <textarea
              id="task-notes"
              rows={3}
              maxLength={TASK_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add details, context, or checklist steps..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="task-due-date" className="text-xs font-medium text-slate-700">
                  Due Date
                </label>
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => {
                      setDueDate('');
                      setDueTime('');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueDate(val);
                  if (!val) setDueTime('');
                }}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="task-due-time" className="text-xs font-medium text-slate-700">
                  Due Time
                </label>
                {dueTime && (
                  <button
                    type="button"
                    onClick={() => setDueTime('')}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="task-due-time"
                type="time"
                disabled={!dueDate}
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="task-category" className="block text-xs font-medium text-slate-700 mb-1.5">
              Category
            </label>
            <input
              id="task-category"
              type="text"
              maxLength={TASK_LIMITS.CATEGORY_MAX}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Personal"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {categorySuggestions.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    category === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {submitting ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
