import React, { useState } from 'react';
import {
  Bell,
  Check,
  Cloud,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Translations } from '../i18n';
import { AiProviderId, JournalSettings } from '../types';
import { PROVIDER_MODELS, testAiConnection } from '../services/ai';
import { getRedirectUri, startDropboxAuth } from '../services/dropbox';
import {
  getNotificationPermission,
  playGentleChime,
  requestNotificationPermission,
} from '../utils/reminders';

interface SettingsPageProps {
  settings: JournalSettings;
  onUpdateSettings: (updater: (prev: JournalSettings) => JournalSettings) => void;
  onSyncNow: () => void;
  onDisconnectDropbox: () => void;
  syncState: 'idle' | 'syncing' | 'synced' | 'error';
  t: Translations;
}

const PROVIDERS: AiProviderId[] = ['gemini', 'grok', 'claude', 'chatgpt'];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onSyncNow,
  onDisconnectDropbox,
  syncState,
  t,
}) => {
  const [testingAi, setTestingAi] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [dropboxErr, setDropboxErr] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

  const redirectUri = getRedirectUri();
  const isDropboxConnected = Boolean(settings.dropbox.accessToken);
  const selectedProvider = settings.ai.provider;
  const currentApiKey = settings.ai.apiKeys[selectedProvider] || '';

  const handleConnectDropbox = async () => {
    setDropboxErr(null);
    try {
      await startDropboxAuth(settings.dropbox.appKey);
    } catch (err) {
      setDropboxErr(err instanceof Error ? err.message : String(err));
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiStatus(null);
    try {
      await testAiConnection(settings.ai);
      setAiStatus({ kind: 'ok', msg: t.aiTestSuccess });
    } catch (err) {
      setAiStatus({
        kind: 'err',
        msg: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setTestingAi(false);
    }
  };

  const copyRedirectUri = () => {
    navigator.clipboard?.writeText(redirectUri);
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 1800);
  };

  return (
    <>
      {/* 1. Custom Journal Name */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t.journalIdentityTitle}</h2>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="journal-name">{t.journalNameLabel}</label>
            <input
              id="journal-name"
              type="text"
              className="input-soft"
              value={settings.journalName}
              onChange={(e) =>
                onUpdateSettings((prev) => ({ ...prev, journalName: e.target.value }))
              }
              placeholder={t.appDefaultName}
            />
          </div>
          <div className="field">
            <label htmlFor="journal-subtitle">{t.journalSubtitleLabel}</label>
            <input
              id="journal-subtitle"
              type="text"
              className="input-soft"
              value={settings.journalSubtitle}
              onChange={(e) =>
                onUpdateSettings((prev) => ({ ...prev, journalSubtitle: e.target.value }))
              }
              placeholder={t.appDefaultSubtitle}
            />
          </div>
        </div>
      </section>

      {/* 2. Dropbox Connection */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Cloud size={17} />
            <span>{t.dropboxSectionTitle}</span>
          </h2>
          {isDropboxConnected ? (
            <span className="pill sage">{t.dropboxSynced}</span>
          ) : (
            <span className="pill honey">{t.dropboxLocalOnly}</span>
          )}
        </div>

        <p className="muted-text">
          {isDropboxConnected
            ? `${t.dropboxConnectedAs}: ${
                settings.dropbox.accountName || settings.dropbox.accountEmail || 'Dropbox'
              }`
            : t.dropboxNotConnected}
        </p>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="dropbox-folder">{t.dropboxFolderLabel}</label>
            <input
              id="dropbox-folder"
              type="text"
              className="input-soft"
              value={settings.dropbox.folderPath}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  dropbox: { ...prev.dropbox, folderPath: e.target.value },
                }))
              }
              placeholder="/CalmJournal"
            />
            <span className="field-hint">{t.dropboxFolderHint}</span>
          </div>

          <div className="field">
            <label htmlFor="dropbox-app-key">{t.dropboxAppKeyLabel}</label>
            <input
              id="dropbox-app-key"
              type="text"
              className="input-soft"
              value={settings.dropbox.appKey}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  dropbox: { ...prev.dropbox, appKey: e.target.value },
                }))
              }
              placeholder="e.g. a1b2c3d4e5f6g7h"
            />
            <span className="field-hint">{t.dropboxAppKeyHint}</span>
          </div>
        </div>

        <div className="field">
          <label>{t.dropboxRedirectLabel}</label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="code-box" style={{ flex: 1 }}>
              {redirectUri}
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyRedirectUri}>
              {copiedUri ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        {dropboxErr && <div className="pill rose">{dropboxErr}</div>}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {!isDropboxConnected ? (
            <button type="button" className="btn btn-primary" onClick={handleConnectDropbox}>
              <Cloud size={15} />
              <span>{t.dropboxConnectBtn}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onSyncNow}
                disabled={syncState === 'syncing'}
              >
                <RefreshCw size={15} />
                <span>{t.syncNow}</span>
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={onDisconnectDropbox}
              >
                <LogOut size={15} />
                <span>{t.dropboxDisconnectBtn}</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* 3. AI Agent Connection (Gemini, Grok, Claude, ChatGPT) */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={17} />
            <span>{t.aiSectionTitle}</span>
          </h2>
          <span className="pill lavender">{t.providers[selectedProvider].name}</span>
        </div>

        <p className="muted-text">{t.aiSectionDesc}</p>

        <div className="field">
          <label>{t.aiProviderLabel}</label>
          <div className="provider-grid">
            {PROVIDERS.map((id) => {
              const info = t.providers[id];
              const hasKey = Boolean((settings.ai.apiKeys[id] || '').trim());
              const isActive = selectedProvider === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`provider-card ${isActive ? 'active' : ''}`}
                  onClick={() =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      ai: {
                        ...prev.ai,
                        provider: id,
                        model: PROVIDER_MODELS[id][0],
                      },
                    }))
                  }
                >
                  <div>
                    <div className="provider-name">{info.name}</div>
                    <div className="provider-co">{info.company}</div>
                  </div>
                  {hasKey && <span className="pill sage">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="ai-model">{t.aiModelLabel}</label>
            <select
              id="ai-model"
              className="select-soft"
              value={settings.ai.model || PROVIDER_MODELS[selectedProvider][0]}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  ai: { ...prev.ai, model: e.target.value },
                }))
              }
            >
              {PROVIDER_MODELS[selectedProvider].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="ai-key" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t.aiApiKeyLabel}</span>
              <a
                href={t.providers[selectedProvider].keyUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  color: 'var(--accent)',
                  fontSize: '0.76rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  textDecoration: 'none',
                }}
              >
                <span>{t.aiGetKeyLink}</span>
                <ExternalLink size={12} />
              </a>
            </label>
            <input
              id="ai-key"
              type="password"
              className="input-soft"
              value={currentApiKey}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  ai: {
                    ...prev.ai,
                    apiKeys: {
                      ...prev.ai.apiKeys,
                      [selectedProvider]: e.target.value,
                    },
                  },
                }))
              }
              placeholder="sk-... / AIza..."
            />
            <span className="field-hint">{t.aiApiKeyHint}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleTestAi}
            disabled={testingAi || !currentApiKey.trim()}
          >
            <KeyRound size={15} />
            <span>{testingAi ? '…' : t.aiTestBtn}</span>
          </button>

          {aiStatus && (
            <span className={`pill ${aiStatus.kind === 'ok' ? 'sage' : 'rose'}`}>
              {aiStatus.msg}
            </span>
          )}
        </div>
      </section>

      {/* 4. Notifications & Chime */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Bell size={17} />
            <span>{t.remindersSectionTitle}</span>
          </h2>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            fontSize: '0.88rem',
            fontWeight: 700,
          }}
        >
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) =>
              onUpdateSettings((prev) => ({ ...prev, soundEnabled: e.target.checked }))
            }
          />
          <span>{t.soundToggleLabel}</span>
        </label>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => playGentleChime()}
          >
            <Volume2 size={14} />
            <span>{t.testSound}</span>
          </button>
          {notifPerm !== 'granted' ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => setNotifPerm(await requestNotificationPermission())}
            >
              <Bell size={14} />
              <span>{t.enableNotifications}</span>
            </button>
          ) : (
            <span className="pill sage">{t.notificationsAllowed}</span>
          )}
        </div>
      </section>
    </>
  );
};
