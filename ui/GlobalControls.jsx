import React from "react";
import { useI18n } from "./i18n.jsx";

export function GlobalControls({ descriptors, values, onChange, placement }) {
  const { t } = useI18n();
  return <div className={`global-controls global-controls-${placement}`}>
    {descriptors.map(control => {
      if (control.id === "theme" && control.options.every(({ value }) => ["light", "dark"].includes(value))) {
        return <div className="theme-switch" role="group" aria-label={t("Theme")} key={control.id}>
          {control.options.map(({ value }) => <button key={value} type="button" aria-label={value === "dark" ? t("Dark") : t("Light")} aria-pressed={values.theme === value} onClick={() => onChange(control.id, value)}>
            <span aria-hidden="true">{value === "dark" ? "☾" : "☀"}</span><span className="theme-name">{value === "dark" ? t("Dark") : t("Light")}</span>
          </button>)}
        </div>;
      }
      const label = control.id === "locale" ? t("App language") : t(control.label);
      if (control.id === "locale" && control.options.length < 2 && control.showSingle !== true) return null;
      return <label className={`global-select ${control.id === "locale" ? "" : "global-custom"}`} key={control.id}><span title={label}>{label}</span>
        <select className={control.id === "locale" ? "app-locale-picker" : undefined} aria-label={label} value={String(values[control.id])}
          onChange={event => onChange(control.id, control.options.find(option => String(option.value) === event.target.value).value)}>
          {control.options.map(({ value, label }) => <option key={String(value)} value={String(value)}>{label}</option>)}
        </select>
      </label>;
    })}
  </div>;
}
