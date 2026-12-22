import { useI18n } from "../i18n/i18n-context";

function Loader({ label, fullscreen = false }) {
  const { t } = useI18n();
  return (
    <div
      className={`page-loader ${fullscreen ? "fullscreen" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="spinner" />
      <span>{label ?? t("common.loading")}</span>
    </div>
  );
}

export default Loader;
