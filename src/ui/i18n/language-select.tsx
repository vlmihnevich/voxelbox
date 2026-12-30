import { useSyncExternalStore } from "react";
import { chooseLocale, flags, languages, locale, subscribeLocale, type Locale } from "./locale.ts";

export function LanguageSelect({ compact = false }: { compact?: boolean }) {
  const selected = useSyncExternalStore(subscribeLocale, locale);
  return (
    <label className={compact ? "language-icon" : "language-setting"} title="Язык">
      {!compact && "Язык"}
      <span className="language-value">
        <i className="language-flag" aria-hidden="true" lang={selected} />
        {!compact && (
          <span translate="no" lang={selected}>
            {languages[selected]}
          </span>
        )}
        <select aria-label="Язык" value={selected} onChange={(e) => chooseLocale(e.target.value)}>
          {(Object.keys(languages) as Locale[]).map((code) => (
            <option key={code} value={code} lang={code} translate="no">
              {flags[code]} {languages[code]}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
