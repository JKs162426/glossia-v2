import { StreakFlame } from "./StreakFlame";
import { useI18n } from "../i18n/i18n-context";
import "./StreakCelebration.css";

// On a results screen, the streak that just grew. The server sends `days`
// only for the day's first lesson or flashcard session, so it shows once a
// day, not after every lesson.
export function StreakCelebration({ days }) {
  const { t, rich } = useI18n();
  if (!days) return null;

  return (
    <div className="streak-celebration">
      <StreakFlame size={88} className="streak-celebration-flame" />
      <p className="streak-celebration-days">
        {rich("streak.days", {
          count: days,
          number: <span className="streak-celebration-number">{days}</span>,
        })}
      </p>
      <p className="streak-celebration-note">
        {days === 1 ? t("streak.started") : t("streak.kept")}
      </p>
    </div>
  );
}
