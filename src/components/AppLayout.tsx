import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Flower2,
  Menu,
  RefreshCw,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { DropboxConfig, Language, NavTab } from '../types';
import { normalizeFolderPath } from '../services/dropbox';

interface AppLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  pageTitle: string;
  pageSubtitle: string;
  journalName: string;
  journalSubtitle: string;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  dropbox: DropboxConfig;
  syncState: 'idle' | 'syncing' | 'synced' | 'error';
  onSyncNow: () => void;
  t: Translations;
  aiDrawer: React.ReactNode;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  onSelectTab,
  pageTitle,
  pageSubtitle,
  journalName,
  journalSubtitle,
  language,
  onChangeLanguage,
  aiOpen,
  onToggleAi,
  dropbox,
  syncState,
  onSyncNow,
  t,
  aiDrawer,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDropboxConnected = Boolean(dropbox.accessToken);

  const syncLabel = !isDropboxConnected
    ? t.dropboxLocalOnly
    : syncState === 'syncing'
      ? t.dropboxSyncing
      : syncState === 'error'
        ? t.dropboxError
        : t.dropboxSynced;

  const syncTone = !isDropboxConnected
    ? 'local'
    : syncState === 'error'
      ? 'err'
      : 'ok';

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Mobile backdrop for sidebar or drawer */}
      <div
        className={`drawer-backdrop ${mobileMenuOpen || aiOpen ? 'visible' : ''}`}
        onClick={() => {
          setMobileMenuOpen(false);
          if (window.innerWidth <= 1080 && aiOpen) {
            onToggleAi();
          }
        }}
      />

      {/* Identical Fixed Left Sidebar on EVERY page */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand-card">
          <div className="brand-icon" aria-hidden="true">
            <Flower2 size={20} strokeWidth={2.2} />
          </div>
          <div className="brand-text">
            <div className="brand-name">{journalName || t.appDefaultName}</div>
            <div className="brand-sub">{journalSubtitle || t.appDefaultSubtitle}</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-item ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => handleNavClick('calendar')}
          >
            <Calendar size={18} strokeWidth={2.1} />
            <span>{t.navCalendar}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => handleNavClick('notes')}
          >
            <BookOpen size={18} strokeWidth={2.1} />
            <span>{t.navNotes}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => handleNavClick('settings')}
          >
            <Settings size={18} strokeWidth={2.1} />
            <span>{t.navSettings}</span>
          </button>
        </nav>

        <div className="sync-card">
          <div className="sync-top">
            <div className={`sync-status ${syncTone}`}>
              <span
                className={`sync-dot ${syncState === 'syncing' ? 'syncing' : syncTone}`}
              />
              <span>{syncLabel}</span>
            </div>
            {isDropboxConnected && (
              <button
                type="button"
                className="sync-btn"
                onClick={onSyncNow}
                disabled={syncState === 'syncing'}
                title={t.syncNow}
              >
                <RefreshCw size={12} />
              </button>
            )}
          </div>
          <div className="sync-path" title={normalizeFolderPath(dropbox.folderPath)}>
            {isDropboxConnected
              ? normalizeFolderPath(dropbox.folderPath)
              : 'localStorage'}
          </div>
        </div>
      </aside>

      {/* Main Content Column — Identical Global Header on EVERY page */}
      <div className="main-area">
        <header className="global-header">
          <div className="header-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
            <div>
              <h1 className="page-title">{pageTitle}</h1>
              <div className="page-subtitle">{pageSubtitle}</div>
            </div>
          </div>

          <div className="header-actions">
            {/* Global EN / PL Language Switcher (part of the whole site) */}
            <div className="lang-switch" role="group" aria-label="Language">
              <button
                type="button"
                className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                onClick={() => onChangeLanguage('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-btn ${language === 'pl' ? 'active' : ''}`}
                onClick={() => onChangeLanguage('pl')}
              >
                PL
              </button>
            </div>

            <button
              type="button"
              className={`ai-toggle-btn ${aiOpen ? 'active' : ''}`}
              onClick={onToggleAi}
            >
              <Sparkles size={15} />
              <span>{t.aiAssistant}</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>

      {/* Right Slide-Out AI Panel */}
      {aiDrawer}
    </div>
  );
};
