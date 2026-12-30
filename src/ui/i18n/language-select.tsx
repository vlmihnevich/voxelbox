import { useSyncExternalStore } from "react";
import { chooseLocale, languages, locale, subscribeLocale } from "./locale.ts";

export function LanguageSelect({ compact = false }: { compact?: boolean }) {
  const selected = useSyncExternalStore(subscribeLocale, locale);
  return (
    <label className={compact ? "language-icon" : "language-setting"} title="Язык">
      {compact ? (
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z" />
        </svg>
      ) : (
        "Язык"
      )}
      <select aria-label="Язык" value={selected} onChange={(e) => chooseLocale(e.target.value)}>
        {Object.entries(languages).map(([code, name]) => (
          <option key={code} value={code} lang={code} translate="no">
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
