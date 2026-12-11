import { describe, expect, it } from "vitest";

import {
  defaultInvitation,
  invitationForGuests,
  safeHttpUrl,
  sanitizeInvitation,
  setPath,
} from "@/lib/invitation-config";
import { decodeInvitation, encodeInvitation, readSharePayload } from "@/lib/invitation-share";

describe("invitation links and text", () => {
  it("accepts only real web addresses", () => {
    expect(safeHttpUrl("https://maps.example.com/x?y=1")).toBe("https://maps.example.com/x?y=1");
    expect(safeHttpUrl("javascript:alert(1)")).toBe("");
    expect(safeHttpUrl("data:text/html,hi")).toBe("");
    expect(safeHttpUrl("not a link")).toBe("");
  });

  it("removes an unsafe directions link from what guests receive", () => {
    const draft = setPath(defaultInvitation, "pages.details.directionsUrl", "javascript:alert(1)");
    expect(invitationForGuests(draft).pages.details.directionsUrl).toBe("");
  });

  it("preserves the couple's configured date and time without inventing directions", () => {
    expect(sanitizeInvitation(defaultInvitation).pages.details.date).toBe("14 August 2027");
    expect(sanitizeInvitation(defaultInvitation).pages.details.time).toBe("19.30");
    expect(defaultInvitation.pages.details.directionsUrl).toBe("");
  });

  it("carries Turkish text through a guest link unchanged", async () => {
    let draft = setPath(defaultInvitation, "couple.bride", "Işıl Çağla");
    draft = setPath(draft, "couple.groom", "Oğuz Şükrü");
    draft = setPath(draft, "pages.details.venue", "İstanbul, Büyükçekmece Düğün Sarayı");
    const payload = await encodeInvitation(draft);
    expect(readSharePayload(`#i=${payload}`)).toBe(payload);
    const guest = await decodeInvitation(payload);
    expect(guest?.couple.bride).toBe("Işıl Çağla");
    expect(guest?.couple.groom).toBe("Oğuz Şükrü");
    expect(guest?.pages.details.venue).toBe("İstanbul, Büyükçekmece Düğün Sarayı");
  });

  it("ignores broken links and unknown or non-text fields", async () => {
    expect(await decodeInvitation("1.%%%")).toBeNull();
    expect(await decodeInvitation("garbage")).toBeNull();
    const cleaned = sanitizeInvitation({ cover: { title: 42, extra: "x" }, couple: { bride: "Ayşe" } });
    expect(cleaned.cover.title).toBe(defaultInvitation.cover.title);
    expect(cleaned.couple.bride).toBe("Ayşe");
    expect("extra" in cleaned.cover).toBe(false);
  });
});
