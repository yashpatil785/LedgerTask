'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { updateProfile, type User } from 'firebase/auth';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export const TASK_LIMITS = {
  TITLE_MIN: 1,
  TITLE_MAX: 160,
  NOTES_MAX: 2000,
  CATEGORY_MIN: 1,
  CATEGORY_MAX: 40,
  DUE_DATE_MAX: 10,
  DUE_DATE_REGEX: /^$|^\d{4}-\d{2}-\d{2}$/,
  DUE_TIME_MAX: 5,
  DUE_TIME_REGEX: /^$|^([01]\d|2[0-3]):[0-5]\d$/,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 254,
  BIO_MAX: 200,
  PHOTO_URL_MAX: 1000,
} as const;

export const DEFAULT_CATEGORIES = ['Work', 'Personal', 'Errands', 'Health', 'Study'] as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  photoURL: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  dueTime: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface TaskInput {
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  dueTime: string;
}

export function getLocalDateAndTime(now: Date = new Date()): { dateIso: string; timeHm: string } {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return {
    dateIso: `${y}-${m}-${d}`,
    timeHm: `${hh}:${mm}`,
  };
}

export function isTaskOverdue(task: TaskItem, now: Date = new Date()): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  const { dateIso, timeHm } = getLocalDateAndTime(now);
  if (task.dueDate < dateIso) return true;
  if (task.dueDate > dateIso) return false;
  if (!task.dueTime) return false;
  return task.dueTime < timeHm;
}

export function isTaskUpcoming(task: TaskItem, now: Date = new Date()): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  return !isTaskOverdue(task, now);
}

function toDateOrNull(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  return null;
}

function sanitizeTaskFields(input: TaskInput): TaskInput {
  const title = input.title.trim().slice(0, TASK_LIMITS.TITLE_MAX);
  if (title.length < TASK_LIMITS.TITLE_MIN) {
    throw new Error('Task title is required.');
  }

  const notes = input.notes.trim().slice(0, TASK_LIMITS.NOTES_MAX);
  const category = (input.category.trim() || 'Personal').slice(0, TASK_LIMITS.CATEGORY_MAX);
  const rawDueDate = input.dueDate.trim().slice(0, TASK_LIMITS.DUE_DATE_MAX);
  const dueDate = TASK_LIMITS.DUE_DATE_REGEX.test(rawDueDate) ? rawDueDate : '';

  const rawDueTime = input.dueTime.trim().slice(0, TASK_LIMITS.DUE_TIME_MAX);
  const dueTime =
    dueDate && TASK_LIMITS.DUE_TIME_REGEX.test(rawDueTime) ? rawDueTime : '';

  const status: TaskStatus =
    input.status === 'todo' || input.status === 'in_progress' || input.status === 'done'
      ? input.status
      : 'todo';

  const priority: TaskPriority =
    input.priority === 'low' || input.priority === 'medium' || input.priority === 'high'
      ? input.priority
      : 'medium';

  return { title, notes, status, priority, category, dueDate, dueTime };
}

export async function syncUserProfile(
  user: User,
  overrideDisplayName?: string
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (
    overrideDisplayName?.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    'User'
  ).slice(0, TASK_LIMITS.DISPLAY_NAME_MAX);
  const email = (user.email?.trim() || 'user@example.com').slice(0, TASK_LIMITS.EMAIL_MAX);
  const photoURL = (user.photoURL?.trim() || '').slice(0, TASK_LIMITS.PHOTO_URL_MAX);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        bio: '',
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        displayName,
        email,
        bio: '',
        photoURL,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    const existingData = snap.data();
    const existingBio = typeof existingData.bio === 'string' ? existingData.bio : '';
    const resolvedName =
      typeof existingData.displayName === 'string' && existingData.displayName.trim()
        ? existingData.displayName
        : displayName;

    if (
      existingData.bio === undefined ||
      existingData.email !== email ||
      existingData.photoURL !== photoURL
    ) {
      await updateDoc(userRef, {
        displayName: resolvedName,
        email,
        bio: existingBio,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      uid: user.uid,
      displayName: resolvedName,
      email,
      bio: existingBio,
      photoURL,
      createdAt: toDateOrNull(existingData.createdAt),
      updatedAt: toDateOrNull(existingData.updatedAt) ?? new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDetails(
  user: User,
  updates: { displayName: string; bio: string }
): Promise<{ displayName: string; bio: string }> {
  const cleanName = updates.displayName.trim().slice(0, TASK_LIMITS.DISPLAY_NAME_MAX);
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }
  const cleanBio = updates.bio.trim().slice(0, TASK_LIMITS.BIO_MAX);

  if (auth.currentUser && auth.currentUser.uid === user.uid) {
    await updateProfile(auth.currentUser, { displayName: cleanName });
  }

  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: cleanName,
      bio: cleanBio,
      updatedAt: serverTimestamp(),
    });
    return { displayName: cleanName, bio: cleanBio };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserTasks(uid: string): Promise<TaskItem[]> {
  const path = `users/${uid}/tasks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'tasks'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        notes: String(data.notes ?? ''),
        status: (data.status as TaskStatus) ?? 'todo',
        priority: (data.priority as TaskPriority) ?? 'medium',
        category: String(data.category ?? 'Personal'),
        dueDate: String(data.dueDate ?? ''),
        dueTime: String(data.dueTime ?? ''),
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserTask(uid: string, input: TaskInput): Promise<TaskItem> {
  const clean = sanitizeTaskFields(input);
  const path = `users/${uid}/tasks`;
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'tasks'), {
      ownerId: uid,
      title: clean.title,
      notes: clean.notes,
      status: clean.status,
      priority: clean.priority,
      category: clean.category,
      dueDate: clean.dueDate,
      dueTime: clean.dueTime,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date();
    return {
      id: docRef.id,
      ownerId: uid,
      ...clean,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserTaskStatus(
  uid: string,
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserTaskDetails(
  uid: string,
  taskId: string,
  input: TaskInput
): Promise<TaskInput> {
  const clean = sanitizeTaskFields(input);
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title: clean.title,
      notes: clean.notes,
      status: clean.status,
      priority: clean.priority,
      category: clean.category,
      dueDate: clean.dueDate,
      dueTime: clean.dueTime,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
