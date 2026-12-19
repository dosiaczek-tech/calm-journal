import React, { useState } from 'react';
import { Flower2 } from 'lucide-react';
import { Translations } from '../i18n';
import { Language } from '../types';

interface OnboardingModalProps {
  initialName: string;
  initialFolder: string;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onComplete: (journalName: string, folderPath: string) => void;
  t: Translations;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  initialName,
  initialFolder,
  language,
  onChangeLanguage,
  onComplete,
  t,
}) => {
  const [name, setName] = useState(initialName);
  const [folder, setFolder] = useState(initialFolder);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(name.trim() || t.appDefaultName, folder.trim() || '/CalmJournal');
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="brand-icon">
            <Flower2 size={20} strokeWidth={2.2} />
          </div>
          <div className="lang-switch">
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
        </div>

        <div>
          <h2>{t.onboardingTitle}</h2>
          <p className="muted-text" style={{ marginTop: 4 }}>
            {t.onboardingSubtitle}
          </p>
        </div>

        <div className="field">
          <label htmlFor="onboarding-name">{t.onboardingNameLabel}</label>
          <input
            id="onboarding-name"
            className="input-soft"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.appDefaultName}
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="onboarding-folder">{t.onboardingFolderLabel}</label>
          <input
            id="onboarding-folder"
            className="input-soft"
            type="text"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="/CalmJournal"
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px' }}>
          {t.onboardingStartBtn}
        </button>
      </form>
    </div>
  );
};
