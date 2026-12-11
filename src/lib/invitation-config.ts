/**
 * Single source of truth for every piece of text guests can see.
 * Edit the defaults here, or use the /editor page to make a draft and a guest link.
 */
export interface StoryPageText {
  /** Small blackletter line in the top corner, like a diary date. */
  heading: string;
  title: string;
  body: string;
  /** Small handwritten side note next to the drawing. */
  note: string;
}

export interface InvitationContent {
  cover: { title: string; subtitle: string; openLabel: string };
  couple: { bride: string; joiner: string; groom: string };
  pages: {
    diary: StoryPageText;
    couple: StoryPageText;
    invitation: StoryPageText;
    details: {
      heading: string;
      title: string;
      dateLabel: string;
      date: string;
      timeLabel: string;
      time: string;
      venueLabel: string;
      venue: string;
      addressLabel: string;
      address: string;
      directionsLabel: string;
      /** Shown as a link only when it is a valid http(s) address. */
      directionsUrl: string;
      note: string;
    };
    finale: StoryPageText;
    end: { heading: string; title: string; body: string; signature: string; restartLabel: string };
  };
  controls: {
    languageLabel: string; turkishLabel: string; englishLabel: string;
    close: string; previous: string; next: string;
    turnNext: string; turnPrevious: string; play: string; pause: string; pageStatus: string;
  };
  music: {
    /** Optional link to an original or licensed MP3. Empty = the couple's uploaded song. */
    audioUrl: string;
  };
}

export type InvitationLanguage = "en" | "tr";
export interface InvitationConfig extends InvitationContent {
  translations: { tr: Omit<InvitationContent, "couple" | "music"> };
}

const englishInvitation: InvitationContent = {
  cover: {
    title: "Once upon a time...",
    subtitle: "Our Happily Ever After",
    openLabel: "Open our story",
  },
  couple: { bride: "Özge", joiner: "&", groom: "Doğaç" },
  pages: {
    diary: {
      heading: "Chapter the First",
      title: "Dear Diary,",
      body: "I always thought happily ever after belonged in fairy tales.\nTurns out, ours was just getting started.",
      note: "our castle! (sort of)",
    },
    couple: {
      heading: "Chapter the Second",
      title: "This is us!",
      body: "He is my knight in slightly dented armour. I'm the one with the crown.",
      note: "true love!",
    },
    invitation: {
      heading: "Chapter the Third",
      title: "Hear ye, hear ye!",
      body: "We're getting married, and the kingdom simply wouldn't be the same *without you*.",
      note: "that's you, cheering",
    },
    details: {
      heading: "Chapter the Fourth",
      title: "The royal details",
      dateLabel: "When",
      date: "14 August 2027",
      timeLabel: "At",
      time: "19.30",
      venueLabel: "Where",
      venue: "Babaeski, Kırklareli",
      addressLabel: "Find us at",
      address: "Tansa Le Jardin Wedding Venue",
      directionsLabel: "Show me the way",
      directionsUrl: "",
      note: "~don't be late~ be fashionably on time",
    },
    finale: {
      heading: "Chapter the Fifth",
      title: "And they lived happily ever after...",
      body: "...but first, *let's celebrate!*",
      note: "dancing shoes required",
    },
    end: {
      heading: "The Last Page",
      title: "The End",
      body: "(of the beginning)",
      signature: "With all our love,",
      restartLabel: "Read it again",
    },
  },
  controls: {
    languageLabel: "Invitation language", turkishLabel: "Türkçe", englishLabel: "EN",
    close: "Close the book", previous: "Previous page", next: "Next page",
    turnNext: "Turn to the next page", turnPrevious: "Turn back to the previous page",
    play: "Play music", pause: "Pause music", pageStatus: "Page {pages}",
  },
  music: { audioUrl: "" },
};

export const defaultInvitation: InvitationConfig = {
  ...englishInvitation,
  translations: {
    tr: {
      cover: { title: "Bir varmış, bir yokmuş...", subtitle: "Bizim Mutlu Masalımız", openLabel: "Masalımızı aç" },
      pages: {
        diary: {
          heading: "Birinci Bölüm", title: "Sevgili Günlüğüm,",
          body: "Sonsuza dek mutlu yaşamanın yalnızca masallarda olduğunu sanırdım.\nMeğer bizim masalımız daha yeni başlıyormuş.",
          note: "bizim şatomuz! (sayılır)",
        },
        couple: {
          heading: "İkinci Bölüm", title: "İşte biz!",
          body: "O, zırhı biraz yamulmuş şövalyem. Tacı takan da benim.", note: "gerçek aşk!",
        },
        invitation: {
          heading: "Üçüncü Bölüm", title: "Duyduk duymadık demeyin!",
          body: "Evleniyoruz! Ve bu krallık *siz olmadan* aynı olmazdı.", note: "orada alkışlayan sizsiniz",
        },
        details: {
          ...englishInvitation.pages.details,
          heading: "Dördüncü Bölüm", title: "Masalın ayrıntıları",
          dateLabel: "Ne zaman", date: "14 Ağustos 2027", timeLabel: "Saat",
          venueLabel: "Nerede", addressLabel: "Buluşma yerimiz",
          address: "Tansa Le Jardin Düğün Mekânı", directionsLabel: "Yol tarifi",
          note: "~geç kalmayın~ tam vaktinde gelin",
        },
        finale: {
          heading: "Beşinci Bölüm", title: "Ve sonsuza dek mutlu yaşadılar...",
          body: "...ama önce, *kutlama zamanı!*", note: "dans ayakkabılarınızı unutmayın",
        },
        end: {
          heading: "Son Sayfa", title: "Son", body: "(başlangıcın sonu)",
          signature: "Tüm sevgimizle,", restartLabel: "Bir daha oku",
        },
      },
      controls: {
        languageLabel: "Davetiye dili", turkishLabel: "Türkçe", englishLabel: "EN",
        close: "Kitabı kapat", previous: "Önceki sayfa", next: "Sonraki sayfa",
        turnNext: "Sonraki sayfayı çevir", turnPrevious: "Önceki sayfaya dön",
        play: "Müziği çal", pause: "Müziği duraklat", pageStatus: "Sayfa {pages}",
      },
    },
  },
};

/** Names, time, venue, directions and music are shared by both languages. */
export function localizedInvitation(config: InvitationConfig, language: InvitationLanguage): InvitationConfig {
  if (language === "en") return config;
  const translated = config.translations.tr;
  return {
    ...config, ...translated,
    pages: {
      ...translated.pages,
      details: {
        ...translated.pages.details,
        time: config.pages.details.time,
        venue: config.pages.details.venue,
        directionsUrl: config.pages.details.directionsUrl,
      },
    },
  };
}

/** Fields that still hold made-up placeholder text until the couple fills them in. */
export const PLACEHOLDER_PATHS = [
  "couple.bride",
  "couple.groom",
  "pages.details.date",
  "pages.details.time",
  "pages.details.venue",
  "pages.details.address",
] as const;

export const MAX_FIELD_LENGTH = 600;

/** Returns a normalised http(s) address, or "" for anything else (javascript:, data:, typos). */
export function safeHttpUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function cleanText(value: string): string {
  // Drop control characters (keeps \n and \t) and cap the length.
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, MAX_FIELD_LENGTH);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeShape(base: unknown, input: unknown): unknown {
  if (typeof base === "string") return typeof input === "string" ? cleanText(input) : base;
  if (isRecord(base)) {
    const source = isRecord(input) ? input : {};
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(base)) out[key] = mergeShape(base[key], source[key]);
    return out;
  }
  return base;
}

/** Turns any unknown value (imported file, saved draft, link) into a complete, text-only config. */
export function sanitizeInvitation(input: unknown): InvitationConfig {
  return mergeShape(defaultInvitation, input) as InvitationConfig;
}

/** What guests receive: same text, but any address that is not a real web link is removed. */
export function invitationForGuests(config: InvitationConfig): InvitationConfig {
  const clean = sanitizeInvitation(config);
  clean.pages.details.directionsUrl = safeHttpUrl(clean.pages.details.directionsUrl);
  clean.music.audioUrl = safeHttpUrl(clean.music.audioUrl);
  clean.translations.tr.pages.details.directionsUrl = safeHttpUrl(clean.translations.tr.pages.details.directionsUrl);
  return clean;
}

export function getPath(config: InvitationConfig, path: string): string {
  let node: unknown = config;
  for (const key of path.split(".")) node = isRecord(node) ? node[key] : undefined;
  return typeof node === "string" ? node : "";
}

export function setPath(config: InvitationConfig, path: string, value: string): InvitationConfig {
  const next = structuredClone(config) as unknown as Record<string, unknown>;
  const keys = path.split(".");
  const last = keys.pop();
  let node: Record<string, unknown> = next;
  for (const key of keys) {
    const child = node[key];
    if (!isRecord(child)) return config;
    node = child;
  }
  if (last === undefined || typeof node[last] !== "string") return config;
  node[last] = value;
  return next as unknown as InvitationConfig;
}
