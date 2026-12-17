'use client';

import React from 'react';
import { Calendar, Check, Pencil, RotateCcw, Trash2, X } from 'lucide-react';
import { isTaskOverdue, type TaskItem, type TaskPriority, type TaskStatus } from '@/lib/tasks';

interface TaskDetailModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => Promise<void>;
}

const PRIORITY_TEXT: Record<TaskPriority, string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
};

const STATUS_TEXT: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Completed',
};

export function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onDelete,
  onToggleComplete,
}: TaskDetailModalProps) {
  if (!task) return null;

  const isDone = task.status === 'done';
  const overdue = isTaskOverdue(task);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>{task.category || 'Personal'}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                isDone
                  ? 'text-emerald-700'
                  : overdue
                  ? 'text-red-600'
                  : 'text-slate-700'
              }
            >
              {isDone ? 'Completed' : overdue ? 'Overdue' : STATUS_TEXT[task.status]}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h2
              id="task-detail-title"
              className={`font-display text-xl font-semibold leading-snug ${
                isDone ? 'line-through text-slate-400' : 'text-slate-900'
              }`}
            >
              {task.title}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 py-3.5 border-y border-slate-200 text-xs">
            <div>
              <p className="text-slate-400 mb-1">Priority</p>
              <p
                className={`font-medium ${
                  task.priority === 'high'
                    ? 'text-red-600'
                    : task.priority === 'medium'
                    ? 'text-amber-700'
                    : 'text-slate-700'
                }`}
              >
                {PRIORITY_TEXT[task.priority]}
              </p>
            </div>
            <div>
              <p className="text-slate-400 mb-1">Due Date &amp; Time</p>
              <p
                className={`font-mono tabular-nums flex items-center gap-1.5 ${
                  overdue ? 'text-red-600 font-medium' : 'text-slate-700'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {task.dueDate
                    ? task.dueTime
                      ? `${task.dueDate} at ${task.dueTime}`
                      : task.dueDate
                    : 'No due date'}
                </span>
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">Description</p>
            {task.notes ? (
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                {task.notes}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">No description added.</p>
            )}
          </div>

          {(task.createdAt || task.updatedAt) && (
            <div className="text-xs text-slate-400 font-mono tabular-nums flex flex-wrap gap-x-4 gap-y-1">
              {task.createdAt && (
                <span>Created {task.createdAt.toLocaleDateString()}</span>
              )}
              {task.updatedAt && (
                <span>Updated {task.updatedAt.toLocaleDateString()}</span>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={async () => {
                await onToggleComplete(task);
                onClose();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isDone
                  ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                  : 'text-white bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {isDone ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reopen Task</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark Complete</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(task);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(task);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
