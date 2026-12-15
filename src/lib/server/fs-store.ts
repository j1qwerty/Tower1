import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { resolveTempPath } from './paths';

export class ConflictError extends Error {
  readonly statusCode = 409;
  readonly currentRecord: unknown;
  readonly expectedRevision: number;
  readonly actualRevision: number;

  constructor(message: string, expectedRevision: number, actualRevision: number, currentRecord: unknown) {
    super(message);
    this.name = 'ConflictError';
    this.expectedRevision = expectedRevision;
    this.actualRevision = actualRevision;
    this.currentRecord = currentRecord;
  }
}

export class DependencyError extends Error {
  readonly statusCode = 409;
  readonly referencingIds: string[];

  constructor(message: string, referencingIds: string[]) {
    super(message);
    this.name = 'DependencyError';
    this.referencingIds = referencingIds;
  }
}

export class NotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ValidationInputError extends Error {
  readonly statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationInputError';
  }
}

export function ensureTempLayout(overrideRoot?: string): void {
  const dirs = [
    ['data'],
    ['data', 'ideas'],
    ['data', 'entities'],
    ['data', 'comments'],
    ['data', 'reviews'],
    ['data', 'relations'],
    ['data', 'art-jobs'],
    ['data', 'art-variants'],
    ['data', 'art-styles'],
    ['data', 'doc-proposals'],
    ['images'],
    ['exports'],
    ['history'],
  ];
  for (const segs of dirs) {
    const dirPath = resolveTempPath(segs, overrideRoot);
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Atomic write using a sibling temporary file, fsync, and rename.
 */
export function atomicWriteFile(filePath: string, content: string | Buffer): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpName = `.${path.basename(filePath)}.tmp.${process.pid}.${crypto.randomBytes(6).toString('hex')}`;
  const tmpPath = path.join(dir, tmpName);

  let fd: number | null = null;
  try {
    fd = fs.openSync(tmpPath, 'w', 0o644);
    if (typeof content === 'string') {
      fs.writeFileSync(fd, content, 'utf8');
    } else {
      fs.writeFileSync(fd, content);
    }
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = null;
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close failure during cleanup
      }
    }
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore unlink failure
    }
    throw err;
  }
}

export function atomicWriteJson(filePath: string, data: unknown): void {
  const serialized = JSON.stringify(data, null, 2) + '\n';
  atomicWriteFile(filePath, serialized);
}

export function readJsonFile<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function readAllJsonInDir<T>(dirPath: string): T[] {
  if (!fs.existsSync(dirPath)) return [];
  const results: T[] = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...readAllJsonInDir<T>(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      try {
        const raw = fs.readFileSync(full, 'utf8');
        results.push(JSON.parse(raw) as T);
      } catch {
        // Skip corrupt temp artifacts if any
      }
    }
  }
  return results;
}

export interface FileMutation {
  type: 'write' | 'delete';
  filePath: string;
  data?: unknown;
}

interface JournalBackup {
  filePath: string;
  existed: boolean;
  previousContent?: string;
}

interface JournalEntry {
  txnId: string;
  status: 'pending' | 'committed' | 'rolled_back';
  createdAt: string;
  backups: JournalBackup[];
}

/**
 * Recovers any uncommitted multi-file transactions from docs/temp/history/
 * so interrupted multi-file updates never leave dangling references (STU-13).
 */
export function recoverPendingTransactions(overrideRoot?: string): number {
  const historyDir = resolveTempPath(['history'], overrideRoot);
  if (!fs.existsSync(historyDir)) return 0;

  let recoveredCount = 0;
  const entries = fs.readdirSync(historyDir);
  for (const name of entries) {
    if (!name.startsWith('txn-') || !name.endsWith('.json')) continue;
    const journalPath = path.join(historyDir, name);
    try {
      const entry = readJsonFile<JournalEntry>(journalPath);
      if (entry && entry.status === 'pending') {
        rollbackFromBackups(entry.backups);
        entry.status = 'rolled_back';
        atomicWriteJson(journalPath, entry);
        recoveredCount += 1;
      }
    } catch {
      // Ignore unreadable journal files
    }
  }
  return recoveredCount;
}

function rollbackFromBackups(backups: JournalBackup[]): void {
  for (let i = backups.length - 1; i >= 0; i--) {
    const b = backups[i];
    try {
      if (b.existed && b.previousContent !== undefined) {
        atomicWriteFile(b.filePath, b.previousContent);
      } else if (!b.existed && fs.existsSync(b.filePath)) {
        fs.unlinkSync(b.filePath);
      }
    } catch {
      // Best-effort rollback for remaining items
    }
  }
}

/**
 * Executes a multi-file atomic transaction with a persisted recovery journal.
 * If any step throws (or the process crashes mid-write), all prior file changes roll back cleanly.
 */
export function runTransactionalMutations(
  mutations: FileMutation[],
  overrideRoot?: string,
  options?: { failAtIndexForTest?: number },
): string {
  ensureTempLayout(overrideRoot);
  const txnId = `txn-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const journalPath = resolveTempPath(['history', `${txnId}.json`], overrideRoot);

  const backups: JournalBackup[] = [];
  const seenPaths = new Set<string>();
  for (const m of mutations) {
    if (seenPaths.has(m.filePath)) continue;
    seenPaths.add(m.filePath);
    if (fs.existsSync(m.filePath)) {
      backups.push({
        filePath: m.filePath,
        existed: true,
        previousContent: fs.readFileSync(m.filePath, 'utf8'),
      });
    } else {
      backups.push({ filePath: m.filePath, existed: false });
    }
  }

  const journal: JournalEntry = {
    txnId,
    status: 'pending',
    createdAt: new Date().toISOString(),
    backups,
  };
  atomicWriteJson(journalPath, journal);

  try {
    for (let i = 0; i < mutations.length; i++) {
      if (options?.failAtIndexForTest === i) {
        throw new Error(`Simulated multi-file interruption at step ${i}`);
      }
      const m = mutations[i];
      if (m.type === 'write') {
        atomicWriteJson(m.filePath, m.data);
      } else if (m.type === 'delete') {
        if (fs.existsSync(m.filePath)) {
          fs.unlinkSync(m.filePath);
        }
      }
    }
    journal.status = 'committed';
    atomicWriteJson(journalPath, journal);
    return txnId;
  } catch (err) {
    rollbackFromBackups(backups);
    journal.status = 'rolled_back';
    atomicWriteJson(journalPath, journal);
    throw err;
  }
}
