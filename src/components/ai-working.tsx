import { useT } from "../lib/i18n";
import { SparkleIcon } from "./icons";

/**
 * "The words are in, the AI is still on them." Without it the finished transcript looks
 * like the final text, and the wait before it changes looks like a hang.
 */
export function AiWorking({ filterName }: { filterName?: string | null }) {
  const t = useT();
  return (
    <div className="aiwork" role="status">
      <SparkleIcon className="aiwork__icon" />
      <span className="aiwork__label">
        {t.phase.refining}
        {filterName && (
          <>
            {": "}
            <b>{filterName}</b>
          </>
        )}
      </span>
      <span className="aiwork__bar" aria-hidden="true" />
    </div>
  );
}
