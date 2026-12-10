import React, { useLayoutEffect, useRef } from "react";
import { useI18n } from "./i18n.jsx";

export function ViewportFilter({ buckets, selected, onChange }) {
  const { t } = useI18n();
  const checkbox = useRef(null);
  const count = buckets.filter(bucket => !selected || selected.has(bucket.id)).length;
  const all = count === buckets.length;
  useLayoutEffect(() => { if (checkbox.current) checkbox.current.indeterminate = !all && count > 0; }, [all, count]);
  if (!buckets.length) return null;
  return <fieldset className="viewport-filter"><legend>{t("Screen sizes")}</legend>
    <div className="viewport-option"><label><input type="checkbox" ref={checkbox} checked={all} onChange={() => onChange(all ? new Set() : null)} /><span>{t("All")}</span></label><small>{buckets.reduce((total, bucket) => total + bucket.count, 0)}</small></div>
    {buckets.map(bucket => {
      const checked = !selected || selected.has(bucket.id);
      return <div className="viewport-option" key={bucket.id}>
        <label><input type="checkbox" checked={checked} onChange={() => {
          const next = new Set(selected ?? buckets.map(item => item.id));
          if (checked) next.delete(bucket.id); else next.add(bucket.id);
          onChange(next.size === buckets.length ? null : next);
        }} /><span>{t(bucket.label)}</span></label><small>{bucket.count}</small>
        {buckets.length > 1 && <button type="button" aria-label={t("Only {0}", t(bucket.label))} onClick={() => onChange(new Set([bucket.id]))}>{t("Only")}</button>}
      </div>;
    })}
  </fieldset>;
}
