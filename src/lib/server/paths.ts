import path from 'node:path';
import fs from 'node:fs';

export const ALLOWED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
export const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const SAFE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const SAFE_FILENAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{1,95}$/;

export class PathSecurityError extends Error {
  readonly statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = 'PathSecurityError';
  }
}

export function getWorkspaceRoot(overrideRoot?: string): string {
  const base = overrideRoot || process.env.STUDIO_WORKSPACE_ROOT || process.cwd();
  return path.resolve(base);
}

export function getDocsRoot(overrideRoot?: string): string {
  return path.join(getWorkspaceRoot(overrideRoot), 'docs');
}

export function getTempRoot(overrideRoot?: string): string {
  return path.join(getDocsRoot(overrideRoot), 'temp');
}

export function assertSafeId(id: string, label = 'ID'): string {
  if (!id || typeof id !== 'string' || !SAFE_ID_REGEX.test(id)) {
    throw new PathSecurityError(
      `Invalid ${label} "${String(id)}". Must match ${SAFE_ID_REGEX.source}.`,
    );
  }
  return id;
}

export function assertSafeFilename(filename: string): string {
  if (!filename || typeof filename !== 'string' || !SAFE_FILENAME_REGEX.test(filename)) {
    throw new PathSecurityError(`Invalid filename "${String(filename)}".`);
  }
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    throw new PathSecurityError(`Path traversal detected in filename "${filename}".`);
  }
  return filename;
}

function assertNotSymlinkEscape(targetPath: string, rootRealPath: string): void {
  // Check the target itself if it exists, or walk up to the nearest existing ancestor
  let current = targetPath;
  while (true) {
    try {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) {
        const linkReal = fs.realpathSync(current);
        if (linkReal !== rootRealPath && !linkReal.startsWith(rootRealPath + path.sep)) {
          throw new PathSecurityError(`Symlink escape rejected: "${targetPath}" resolves outside allowed root.`);
        }
      }
      const real = fs.realpathSync(current);
      if (real !== rootRealPath && !real.startsWith(rootRealPath + path.sep)) {
        throw new PathSecurityError(`Resolved path "${real}" escapes allowed root "${rootRealPath}".`);
      }
      break;
    } catch (err) {
      if (err instanceof PathSecurityError) throw err;
      const parent = path.dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }
}

/**
 * Resolves a relative path strictly inside docs/temp/, rejecting traversal and symlink escapes.
 */
export function resolveTempPath(relativeSegments: string[], overrideRoot?: string): string {
  const tempRoot = getTempRoot(overrideRoot);
  fs.mkdirSync(tempRoot, { recursive: true });
  const tempReal = fs.realpathSync(tempRoot);

  for (const seg of relativeSegments) {
    if (typeof seg !== 'string' || seg.includes('\0')) {
      throw new PathSecurityError('Invalid path segment containing null byte.');
    }
    if (path.isAbsolute(seg)) {
      throw new PathSecurityError(`Absolute path segment rejected: "${seg}".`);
    }
  }

  const candidate = path.resolve(tempReal, ...relativeSegments);
  if (candidate !== tempReal && !candidate.startsWith(tempReal + path.sep)) {
    throw new PathSecurityError(`Path traversal rejected: "${relativeSegments.join('/')}" escapes docs/temp.`);
  }

  assertNotSymlinkEscape(candidate, tempReal);
  return candidate;
}

/**
 * Resolves a read-only baseline Markdown path strictly inside docs/ (excluding docs/temp/).
 */
export function resolveBaselineDocPath(relativeDocPath: string, overrideRoot?: string): string {
  if (!relativeDocPath || typeof relativeDocPath !== 'string' || relativeDocPath.includes('\0')) {
    throw new PathSecurityError('Invalid document path.');
  }
  if (path.isAbsolute(relativeDocPath)) {
    throw new PathSecurityError('Absolute document path is not allowed.');
  }

  const docsRoot = getDocsRoot(overrideRoot);
  const docsReal = fs.realpathSync(docsRoot);
  const tempReal = path.join(docsReal, 'temp');

  const candidate = path.resolve(docsReal, relativeDocPath);
  if (candidate === docsReal || !candidate.startsWith(docsReal + path.sep)) {
    throw new PathSecurityError(`Document path "${relativeDocPath}" escapes docs/ directory.`);
  }
  if (candidate === tempReal || candidate.startsWith(tempReal + path.sep)) {
    throw new PathSecurityError('Baseline document reader cannot read mutable docs/temp files.');
  }
  if (!candidate.toLowerCase().endsWith('.md')) {
    throw new PathSecurityError('Only Markdown (.md) files are readable from baseline docs.');
  }

  assertNotSymlinkEscape(candidate, docsReal);
  return candidate;
}

export function validateImageUpload(
  filename: string,
  sizeBytes: number,
  mimeType?: string,
): { ext: string; mime: string } {
  assertSafeFilename(filename);
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    throw new PathSecurityError(
      `Unsupported image format "${ext}". Allowed: ${Array.from(ALLOWED_IMAGE_EXTENSIONS).join(', ')}.`,
    );
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new PathSecurityError('Image file is empty.');
  }
  if (sizeBytes > MAX_IMAGE_BYTES) {
    throw new PathSecurityError(
      `Image exceeds maximum size of ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB.`,
    );
  }
  const expectedMime = ALLOWED_IMAGE_MIMES[ext];
  if (mimeType && mimeType !== 'application/octet-stream' && mimeType !== expectedMime) {
    // Allow image/jpg alias for .jpg
    if (!(ext === '.jpg' && mimeType === 'image/jpg')) {
      throw new PathSecurityError(
        `Image MIME type "${mimeType}" does not match extension "${ext}" (expected "${expectedMime}").`,
      );
    }
  }
  return { ext, mime: expectedMime };
}
