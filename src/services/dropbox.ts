import { DayRecord, DropboxConfig, NoteRecord, ReminderItem } from '../types';
import {
  parseDayMarkdown,
  parseNoteMarkdown,
  serializeDayMarkdown,
  serializeNoteMarkdown,
  slugifyFilename,
} from '../utils/markdown';

const PKCE_VERIFIER_KEY = 'calm_journal_dropbox_pkce_verifier';
const PKCE_STATE_KEY = 'calm_journal_dropbox_pkce_state';

/** Dropbox requires non-ASCII characters in Dropbox-API-Arg headers to be \uXXXX escaped */
function toDropboxHeaderJson(obj: unknown): string {
  return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (c) =>
    '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4)
  );
}

export function normalizeFolderPath(folderPath: string): string {
  const trimmed = folderPath.trim().replace(/\/+$/, '');
  if (!trimmed) return '/CalmJournal';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function getRedirectUri(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generatePkcePair(): Promise<{ verifier: string; challenge: string }> {
  const array = new Uint8Array(48);
  crypto.getRandomValues(array);
  const verifier = base64UrlEncode(array.buffer);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(digest);
  return { verifier, challenge };
}

export async function startDropboxAuth(appKey: string): Promise<void> {
  const cleanKey = appKey.trim();
  if (!cleanKey) {
    throw new Error('Please enter your Dropbox App Key first.');
  }
  const { verifier, challenge } = await generatePkcePair();
  const state = crypto.randomUUID();
  sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(PKCE_STATE_KEY, state);

  const params = new URLSearchParams({
    client_id: cleanKey,
    response_type: 'code',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    token_access_type: 'offline',
    redirect_uri: getRedirectUri(),
    state,
  });

  window.location.href = `https://www.dropbox.com/oauth2/authorize?${params.toString()}`;
}

export async function handleDropboxOAuthCallback(
  appKey: string
): Promise<Partial<DropboxConfig> | null> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error_description') || params.get('error');

  if (error) {
    window.history.replaceState({}, document.title, window.location.pathname);
    throw new Error(`Dropbox login cancelled: ${error}`);
  }

  if (!code) return null;

  const savedState = sessionStorage.getItem(PKCE_STATE_KEY);
  const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_STATE_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);

  // Clean URL immediately
  window.history.replaceState({}, document.title, window.location.pathname);

  if (!verifier || (savedState && state !== savedState)) {
    throw new Error('Dropbox login session expired. Please try signing in again.');
  }

  const body = new URLSearchParams({
    code,
    grant_type: 'authorization_code',
    client_id: appKey.trim(),
    code_verifier: verifier,
    redirect_uri: getRedirectUri(),
  });

  const tokenRes = await fetch('https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Dropbox token exchange failed (${tokenRes.status}): ${errText}`);
  }

  const tokenData = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const account = await fetchDropboxAccount(tokenData.access_token).catch(() => null);

  return {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresAt: tokenData.expires_in ? Date.now() + tokenData.expires_in * 1000 : undefined,
    accountName: account?.name?.display_name,
    accountEmail: account?.email,
  };
}

export async function ensureFreshAccessToken(
  config: DropboxConfig
): Promise<{ accessToken: string; updated?: Partial<DropboxConfig> }> {
  if (!config.accessToken) {
    throw new Error('Dropbox is not connected.');
  }
  const needsRefresh =
    config.expiresAt && Date.now() > config.expiresAt - 120_000 && config.refreshToken && config.appKey;

  if (!needsRefresh) {
    return { accessToken: config.accessToken };
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: config.refreshToken!,
    client_id: config.appKey.trim(),
  });

  const res = await fetch('https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error('Dropbox session expired. Please reconnect in Settings.');
  }

  const data = (await res.json()) as { access_token: string; expires_in?: number };
  const updated: Partial<DropboxConfig> = {
    accessToken: data.access_token,
    expiresAt: data.expires_in ? Date.now() + data.expires_in * 1000 : undefined,
  };
  return { accessToken: data.access_token, updated };
}

async function fetchDropboxAccount(
  accessToken: string
): Promise<{ email?: string; name?: { display_name?: string } }> {
  const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Could not read Dropbox account');
  return res.json();
}

async function uploadTextFile(accessToken: string, path: string, content: string): Promise<void> {
  const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': toDropboxHeaderJson({
        path,
        mode: 'overwrite',
        autorename: false,
        mute: true,
      }),
    },
    body: content,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Dropbox upload failed for ${path}: ${text}`);
  }
}

async function downloadTextFile(accessToken: string, path: string): Promise<string | null> {
  const res = await fetch('https://content.dropboxapi.com/2/files/download', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Dropbox-API-Arg': toDropboxHeaderJson({ path }),
    },
  });

  if (res.status === 409) return null;
  if (!res.ok) {
    throw new Error(`Dropbox download failed for ${path} (${res.status})`);
  }
  return res.text();
}

export async function deleteDropboxPath(config: DropboxConfig, relativePath: string): Promise<void> {
  const { accessToken } = await ensureFreshAccessToken(config);
  const fullPath = `${normalizeFolderPath(config.folderPath)}${relativePath}`;
  await fetch('https://api.dropboxapi.com/2/files/delete_v2', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ path: fullPath }),
  }).catch(() => {});
}

export async function saveDayToDropbox(
  config: DropboxConfig,
  day: DayRecord
): Promise<Partial<DropboxConfig> | undefined> {
  const { accessToken, updated } = await ensureFreshAccessToken(config);
  const root = normalizeFolderPath(config.folderPath);
  const [year, month] = day.date.split('-');
  const path = `${root}/days/${year}/${month}/${day.date}.md`;
  await uploadTextFile(accessToken, path, serializeDayMarkdown(day));
  return updated;
}

export async function saveNoteToDropbox(
  config: DropboxConfig,
  note: NoteRecord
): Promise<Partial<DropboxConfig> | undefined> {
  const { accessToken, updated } = await ensureFreshAccessToken(config);
  const root = normalizeFolderPath(config.folderPath);
  const path = `${root}/notes/${slugifyFilename(note.id)}.md`;
  await uploadTextFile(accessToken, path, serializeNoteMarkdown(note));
  return updated;
}

export async function saveMetaToDropbox(
  config: DropboxConfig,
  meta: { journalName: string; journalSubtitle: string; reminders: ReminderItem[] }
): Promise<Partial<DropboxConfig> | undefined> {
  const { accessToken, updated } = await ensureFreshAccessToken(config);
  const root = normalizeFolderPath(config.folderPath);
  await uploadTextFile(accessToken, `${root}/config.json`, JSON.stringify(meta, null, 2));
  return updated;
}

export interface DropboxPullResult {
  days: Record<string, DayRecord>;
  notes: NoteRecord[];
  meta?: { journalName?: string; journalSubtitle?: string; reminders?: ReminderItem[] };
  updatedToken?: Partial<DropboxConfig>;
}

export async function pullAllFromDropbox(config: DropboxConfig): Promise<DropboxPullResult> {
  const { accessToken, updated } = await ensureFreshAccessToken(config);
  const root = normalizeFolderPath(config.folderPath);

  interface EntryMeta {
    '.tag': string;
    name: string;
    path_lower: string;
    path_display: string;
  }

  const allEntries: EntryMeta[] = [];
  let res = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ path: root, recursive: true }),
  });

  // Brand-new folder doesn't exist yet on Dropbox — that's completely fine
  if (res.status === 409) {
    return { days: {}, notes: [], updatedToken: updated };
  }
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Dropbox folder listing failed: ${err}`);
  }

  let data = (await res.json()) as { entries: EntryMeta[]; has_more: boolean; cursor: string };
  allEntries.push(...data.entries);

  while (data.has_more) {
    res = await fetch('https://api.dropboxapi.com/2/files/list_folder/continue', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cursor: data.cursor }),
    });
    if (!res.ok) break;
    data = (await res.json()) as { entries: EntryMeta[]; has_more: boolean; cursor: string };
    allEntries.push(...data.entries);
  }

  const days: Record<string, DayRecord> = {};
  const notes: NoteRecord[] = [];
  let meta: DropboxPullResult['meta'];

  const files = allEntries.filter((e) => e['.tag'] === 'file');

  for (const file of files) {
    const rel = file.path_lower.slice(root.toLowerCase().length);

    if (rel === '/config.json') {
      const raw = await downloadTextFile(accessToken, file.path_display);
      if (raw) {
        try {
          meta = JSON.parse(raw);
        } catch {
          // ignore malformed config
        }
      }
      continue;
    }

    const dayMatch = rel.match(/^\/days\/\d{4}\/\d{2}\/(\d{4}-\d{2}-\d{2})\.md$/);
    if (dayMatch) {
      const date = dayMatch[1];
      const raw = await downloadTextFile(accessToken, file.path_display);
      if (raw !== null) {
        days[date] = parseDayMarkdown(date, raw);
      }
      continue;
    }

    const noteMatch = rel.match(/^\/notes\/([^/]+)\.md$/);
    if (noteMatch) {
      const raw = await downloadTextFile(accessToken, file.path_display);
      if (raw !== null) {
        notes.push(parseNoteMarkdown(noteMatch[1], raw));
      }
    }
  }

  return { days, notes, meta, updatedToken: updated };
}
