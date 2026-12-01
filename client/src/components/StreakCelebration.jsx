import { StreakFlame } from "./StreakFlame";
import "./StreakCelebration.css";

// On a results screen, the streak that just grew. The server sends `days`
// only for the day's first lesson or flashcard session, so it shows once a
// day, not after every lesson.
export function StreakCelebration({ days }) {
  if (!days) return null;

  return (
    <div className="streak-celebration">
      <StreakFlame size={88} className="streak-celebration-flame" />
      <p className="streak-celebration-days">
        <span className="streak-celebration-number">{days}</span>
        {days === 1 ? " day streak" : " day streak!"}
      </p>
      <p className="streak-celebration-note">
        {days === 1
          ? "Your streak has started. Practice tomorrow to make it 2 days."
          : "You kept your streak going. See you tomorrow!"}
      </p>
    </div>
  );
}
