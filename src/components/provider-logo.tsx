/**
 * The speech vendors' own logos, bundled with the app so they need no network.
 * Trademarks belong to their owners; they are used only to identify each service.
 *
 * Sources (downloaded 2026-12-07):
 *  - soniox.svg     https://soniox.com/images/brand/soniox-icon-blue-white.svg
 *                   (brand kit at https://soniox.com/brand, unmodified)
 *  - deepgram.svg   https://deepgram.com/icon.svg (unmodified)
 *  - assemblyai.svg the symbol paths of
 *                   https://www.assemblyai.com/_aai/images/logos/assemblyai-logo-full-primary.svg
 *                   without the wordmark, on a white square so it shows on dark theme
 *  - local.svg      drawn for this app; stands for on-device recognition
 */

import type { SttProviderKind } from "../lib/types";
import assemblyai from "../assets/providers/assemblyai.svg";
import deepgram from "../assets/providers/deepgram.svg";
import soniox from "../assets/providers/soniox.svg";
import local from "../assets/providers/local.svg";

const LOGOS: Record<SttProviderKind, string> = {
  soniox,
  deepgram,
  assembly_ai: assemblyai,
  local,
};

export function ProviderLogo({ id, size = 28 }: { id: SttProviderKind; size?: number }) {
  // Decorative: the vendor's name is always written right next to it.
  return <img className="provider-logo" src={LOGOS[id]} width={size} height={size} alt="" />;
}
