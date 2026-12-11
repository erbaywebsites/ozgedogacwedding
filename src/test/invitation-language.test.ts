import { describe, expect, it } from "vitest";

import { defaultInvitation, localizedInvitation, sanitizeInvitation, setPath } from "@/lib/invitation-config";
import { decodeInvitation, encodeInvitation } from "@/lib/invitation-share";

describe("bilingual invitation", () => {
  it("keeps English as the original configuration", () => {
    expect(localizedInvitation(defaultInvitation, "en")).toBe(defaultInvitation);
  });

  it("shares the couple and event location across language choices", () => {
    let config = setPath(defaultInvitation, "couple.bride", "Işıl");
    config = setPath(config, "pages.details.venue", "Çeşme");
    config = setPath(config, "pages.details.time", "20.00");
    config = setPath(config, "music.audioUrl", "https://example.com/song.mp3");
    const turkish = localizedInvitation(config, "tr");
    expect(turkish.couple.bride).toBe("Işıl");
    expect(turkish.pages.details.venue).toBe("Çeşme");
    expect(turkish.pages.details.time).toBe("20.00");
    expect(turkish.music.audioUrl).toBe("https://example.com/song.mp3");
  });

  it("preserves independent Turkish edits in guest links", async () => {
    const config = setPath(defaultInvitation, "translations.tr.pages.diary.body", "Ömür boyu, çiçeklerle ve neşeyle.");
    const guest = await decodeInvitation(await encodeInvitation(config));
    if (!guest) throw new Error("Guest link failed to decode");
    expect(localizedInvitation(guest, "tr").pages.diary.body).toBe("Ömür boyu, çiçeklerle ve neşeyle.");
    expect(localizedInvitation(guest, "en").pages.diary.body).toBe(defaultInvitation.pages.diary.body);
  });

  it("adds translations to older drafts without losing custom fields", () => {
    const { translations: _translations, ...oldDraft } = defaultInvitation;
    const clean = sanitizeInvitation({ ...oldDraft, couple: { ...oldDraft.couple, bride: "Ayşe" } });
    expect(localizedInvitation(clean, "tr").couple.bride).toBe("Ayşe");
    expect(clean.translations.tr.pages).toEqual(defaultInvitation.translations.tr.pages);
  });
});