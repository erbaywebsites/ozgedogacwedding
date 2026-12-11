import invitationSong from "@/assets/invitation-song.mp3.asset.json";
import { safeHttpUrl } from "./invitation-config";

/** Trusted bundled song stays outside guest fragments; custom web addresses remain validated. */
export function invitationMusicSource(audioUrl: string): string {
  return safeHttpUrl(audioUrl) || invitationSong.url;
}