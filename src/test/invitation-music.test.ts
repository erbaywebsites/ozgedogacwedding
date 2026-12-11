import { describe, expect, it } from "vitest";

import song from "@/assets/invitation-song.mp3.asset.json";
import { defaultInvitation } from "@/lib/invitation-config";
import { invitationMusicSource } from "@/lib/invitation-music";
import { decodeInvitation, encodeInvitation } from "@/lib/invitation-share";

describe("uploaded invitation song", () => {
  it("uses the supplied MP3 when no replacement URL is set", () => {
    expect(invitationMusicSource("")).toBe(song.url);
    expect(song.original_filename).toBe("invitation-song.mp3");
    expect(song.content_type).toBe("audio/mpeg");
  });

  it("keeps the uploaded song for guests opening a shared invitation", async () => {
    const guest = await decodeInvitation(await encodeInvitation(defaultInvitation));
    expect(guest).not.toBeNull();
    if (!guest) throw new Error("Guest invitation did not decode");
    expect(invitationMusicSource(guest.music.audioUrl)).toBe(song.url);
  });

  it("validates replacement addresses without rejecting the trusted uploaded song", () => {
    expect(invitationMusicSource("https://example.com/other.mp3")).toBe("https://example.com/other.mp3");
    expect(invitationMusicSource("javascript:alert(1)")).toBe(song.url);
    expect(invitationMusicSource("data:audio/mpeg;base64,abc")).toBe(song.url);
  });
});