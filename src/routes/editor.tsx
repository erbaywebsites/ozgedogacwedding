import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { Storybook } from "@/components/storybook/Storybook";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  defaultInvitation,
  getPath,
  PLACEHOLDER_PATHS,
  safeHttpUrl,
  sanitizeInvitation,
  setPath,
  type InvitationConfig,
  type InvitationLanguage,
} from "@/lib/invitation-config";
import { encodeInvitation, SHARE_KEY } from "@/lib/invitation-share";

export const Route = createFileRoute("/editor")({
  head: () => ({
    meta: [
      { title: "Invitation editor — Our Happily Ever After" },
      { name: "description", content: "Edit the storybook wedding invitation and create a guest link." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Invitation editor — Our Happily Ever After" },
      { property: "og:description", content: "Edit the storybook wedding invitation and create a guest link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditorPage,
});

const DRAFT_KEY = "our-happily-ever-after:draft:v1";

interface Field {
  path: string;
  label: string;
  long?: boolean;
  url?: boolean;
  help?: string;
}
interface Section {
  title: string;
  hint?: string;
  fields: Field[];
}

const storyFields = (page: string): Field[] => [
  { path: `pages.${page}.heading`, label: "Small chapter line (old-style letters)" },
  { path: `pages.${page}.title`, label: "Title" },
  { path: `pages.${page}.body`, label: "Diary text", long: true },
  { path: `pages.${page}.note`, label: "Little side note" },
];

const SECTIONS: Section[] = [
  {
    title: "The couple",
    fields: [
      { path: "couple.bride", label: "First name" },
      { path: "couple.joiner", label: "Joining word or sign" },
      { path: "couple.groom", label: "Second name" },
    ],
  },
  {
    title: "Cover",
    fields: [
      { path: "cover.title", label: "Cover title" },
      { path: "cover.subtitle", label: "Line under the title" },
      { path: "cover.openLabel", label: "Button text" },
    ],
  },
  { title: "Page 1 — Dear Diary", fields: storyFields("diary") },
  { title: "Page 2 — The two of us", fields: storyFields("couple") },
  { title: "Page 3 — The royal invitation", fields: storyFields("invitation") },
  {
    title: "Page 4 — The details",
    hint: "Leave a line empty to hide it. The directions link only appears once a full web address is filled in.",
    fields: [
      { path: "pages.details.heading", label: "Small chapter line (old-style letters)" },
      { path: "pages.details.title", label: "Title" },
      { path: "pages.details.dateLabel", label: "Date — label" },
      { path: "pages.details.date", label: "Date" },
      { path: "pages.details.timeLabel", label: "Time — label" },
      { path: "pages.details.time", label: "Time" },
      { path: "pages.details.venueLabel", label: "Venue — label" },
      { path: "pages.details.venue", label: "Venue" },
      { path: "pages.details.addressLabel", label: "Address — label" },
      { path: "pages.details.address", label: "Address", long: true },
      { path: "pages.details.directionsLabel", label: "Directions link — text" },
      {
        path: "pages.details.directionsUrl",
        label: "Directions link — web address",
        url: true,
        help: "For example a maps link. Must start with https://",
      },
      { path: "pages.details.note", label: "Little side note" },
    ],
  },
  { title: "Page 5 — Happily ever after", fields: storyFields("finale") },
  {
    title: "Guest controls",
    fields: [
      { path: "controls.languageLabel", label: "Language selection — accessible label" },
      { path: "controls.turkishLabel", label: "Turkish option" },
      { path: "controls.englishLabel", label: "English option" },
      { path: "controls.close", label: "Close book" },
      { path: "controls.previous", label: "Previous page" },
      { path: "controls.next", label: "Next page" },
      { path: "controls.turnNext", label: "Next page corner" },
      { path: "controls.turnPrevious", label: "Previous page corner" },
      { path: "controls.play", label: "Play music" },
      { path: "controls.pause", label: "Pause music" },
      { path: "controls.pageStatus", label: "Page announcement (keep {pages})" },
    ],
  },
  {
    title: "Page 6 — The end",
    fields: [
      { path: "pages.end.heading", label: "Small chapter line (old-style letters)" },
      { path: "pages.end.title", label: "Big title" },
      { path: "pages.end.body", label: "Line under the title" },
      { path: "pages.end.signature", label: "Sign-off (the names follow it)" },
      { path: "pages.end.restartLabel", label: "“Read again” button text" },
    ],
  },
];

const PLACEHOLDERS = new Set<string>(PLACEHOLDER_PATHS);

function EditorPage() {
  const [config, setConfig] = useState<InvitationConfig>(defaultInvitation);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [language, setLanguage] = useState<InvitationLanguage>("en");
  const [payload, setPayload] = useState("");
  const [origin, setOrigin] = useState("");
  const [copiedPayload, setCopiedPayload] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [localAudio, setLocalAudio] = useState<{ url: string; name: string } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  // The draft lives only in this browser.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) setConfig(sanitizeInvitation(JSON.parse(saved)));
    } catch {
      // a broken draft is ignored; the defaults stay
    }
    setOrigin(window.location.origin);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(config));
    } catch {
      // storage can be full or blocked; editing still works for this visit
    }
    let cancelled = false;
    void encodeInvitation(config).then((next) => {
      if (!cancelled) setPayload(next);
    });
    return () => {
      cancelled = true;
    };
  }, [config, loaded]);

  useEffect(() => {
    return () => {
      if (localAudio) URL.revokeObjectURL(localAudio.url);
    };
  }, [localAudio]);

  const guestLink = payload && origin ? `${origin}/#${SHARE_KEY}=${payload}` : "";
  const linkIsCurrent = copiedPayload !== null && copiedPayload === payload;
  const placeholdersLeft = useMemo(
    () => PLACEHOLDER_PATHS.filter((path) => getPath(config, path) === getPath(defaultInvitation, path)).length,
    [config],
  );

  const update = (path: string, value: string) => setConfig((current) => setPath(current, path, value));

  const copyLink = async () => {
    if (!guestLink) return;
    try {
      await navigator.clipboard.writeText(guestLink);
      setCopiedPayload(payload);
      setMessage("Guest link copied.");
    } catch {
      setMessage("Copying was blocked — select the link and copy it by hand.");
    }
  };

  const reset = () => {
    if (!window.confirm("Throw away your draft and go back to the original text?")) return;
    setConfig(defaultInvitation);
    setMessage("Draft reset to the original text.");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "our-happily-ever-after.json";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Draft saved as a file.");
  };

  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 500_000) throw new Error("too large");
      const parsed: unknown = JSON.parse(await file.text());
      if (typeof parsed !== "object" || parsed === null) throw new Error("not an invitation");
      setConfig(sanitizeInvitation(parsed));
      setMessage(`Loaded “${file.name}” into your draft.`);
    } catch {
      setMessage("That file could not be read as an invitation draft.");
    }
  };

  const pickAudio = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setMessage("Please choose an audio file such as an MP3.");
      return;
    }
    setLocalAudio({ url: URL.createObjectURL(file), name: file.name });
    setMessage("Audio loaded for preview on this device only.");
  };

  const audioUrl = config.music.audioUrl;
  const audioUrlBad = audioUrl.trim() !== "" && !safeHttpUrl(audioUrl);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 px-4 py-4">
          <div className="min-w-0">
            <p className="font-blackletter text-lg leading-none text-primary">Our Happily Ever After</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Invitation editor</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Private workshop for the couple. Guests never see this page or any editing buttons.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportJson}>
              Export file
            </Button>
            <Button variant="outline" onClick={() => importRef.current?.click()}>
              Import file
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import a draft file"
              onChange={importJson}
            />
            <Button variant="destructive" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3 lg:hidden" role="tablist" aria-label="Editor view">
          {(["edit", "preview"] as const).map((name) => (
            <Button
              key={name}
              role="tab"
              aria-selected={tab === name}
              variant={tab === name ? "default" : "outline"}
              className="h-11 flex-1"
              onClick={() => setTab(name)}
            >
              {name === "edit" ? "Edit text" : "Preview"}
            </Button>
          ))}
        </div>
      </header>

      <p role="status" aria-live="polite" className="mx-auto min-h-6 max-w-6xl px-4 pt-3 text-sm font-medium text-primary">
        {message}
      </p>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 pt-2 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className={tab === "edit" ? "space-y-6" : "hidden space-y-6 lg:block"}>
          <section className="grid gap-3 sm:grid-cols-2" aria-label="How saving and sharing work">
            <div className="rounded-lg border border-border bg-card p-4">
              <h2 className="font-semibold">1. Your draft</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Everything you type is saved automatically in <strong>this browser on this device only</strong>. Nobody
                else can see it, and it is not on any server. Use “Export file” to keep a backup or move it to another
                device.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <h2 className="font-semibold">2. The guest link</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The link below carries a <strong>snapshot of your text</strong> inside the address itself. Whoever opens
                it sees exactly that snapshot. If you change anything later, copy the new link and send it again — old
                links keep the old text.
              </p>
            </div>
          </section>

          <section className="rounded-lg border-2 border-primary/40 bg-card p-4" aria-labelledby="guest-link-title">
            <h2 id="guest-link-title" className="font-semibold">
              Guest link
            </h2>
            {placeholdersLeft > 0 && (
              <p className="mt-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
                {placeholdersLeft} placeholder{placeholdersLeft === 1 ? "" : "s"} (names, date, time or place) still
                show the sample text. Guests would see them as they are.
              </p>
            )}
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input
                readOnly
                value={guestLink}
                aria-label="Guest link"
                className="h-11 min-w-0 font-mono text-xs"
                onFocus={(event) => event.currentTarget.select()}
              />
              <Button className="h-11" onClick={copyLink} disabled={!guestLink}>
                Copy guest link
              </Button>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {linkIsCurrent
                ? "The link you copied matches your draft."
                : copiedPayload
                  ? "Your draft has changed since you copied — copy the link again before sending."
                  : "Contains text only: no music file, no personal data beyond what you typed."}
            </p>
            {guestLink && (
              <a
                href={guestLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
              >
                Open it the way a guest would
              </a>
            )}
          </section>

          <p className="text-sm text-muted-foreground">
            Diary tricks: wrap words in <code className="rounded bg-muted px-1">~tildes~</code> to cross them out, and
            in <code className="rounded bg-muted px-1">*stars*</code> to write them in red marker. Turkish letters (ç,
            ğ, ı, İ, ö, ş, ü) work everywhere.
          </p>

          <div role="group" aria-label="Text language" className="flex gap-2">
            {(["tr", "en"] as const).map((option) => (
              <Button key={option} aria-pressed={language === option} variant={language === option ? "default" : "outline"} onClick={() => setLanguage(option)}>
                {option === "tr" ? "Türkçe metinler" : "English text"}
              </Button>
            ))}
          </div>

          {SECTIONS.map((section) => (
            <fieldset key={section.title} className="rounded-lg border border-border bg-card p-4">
              <legend className="px-1 font-semibold">{section.title}</legend>
              {section.hint && <p className="mb-3 text-sm text-muted-foreground">{section.hint}</p>}
              <div className="grid gap-4">
                {section.fields.map((field) => {
                  const shared = field.path.startsWith("couple.") || ["pages.details.time", "pages.details.venue", "pages.details.directionsUrl"].includes(field.path);
                  const path = language === "tr" && !shared ? `translations.tr.${field.path}` : field.path;
                  const value = getPath(config, path);
                  const id = `f-${field.path}`;
                  const isPlaceholder = PLACEHOLDERS.has(field.path) && value === getPath(defaultInvitation, field.path);
                  const badUrl = field.url === true && value.trim() !== "" && !safeHttpUrl(value);
                  return (
                    <div key={field.path} className="grid gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Label htmlFor={id}>{field.label}</Label>
                        {isPlaceholder && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                            placeholder — replace me
                          </span>
                        )}
                      </div>
                      {field.long ? (
                        <Textarea
                          id={id}
                          value={value}
                          rows={3}
                          maxLength={600}
                          onChange={(event) => update(path, event.target.value)}
                        />
                      ) : (
                        <Input
                          id={id}
                          value={value}
                          maxLength={600}
                          className="h-11"
                          inputMode={field.url ? "url" : "text"}
                          aria-invalid={badUrl}
                          onChange={(event) => update(path, event.target.value)}
                        />
                      )}
                      {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
                      {badUrl && (
                        <p className="text-xs font-medium text-destructive">
                          This is not a complete web address yet, so guests will not see the link.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <fieldset className="rounded-lg border border-border bg-card p-4">
            <legend className="px-1 font-semibold">Music</legend>
            <p className="mb-3 text-sm text-muted-foreground">
              By default the book plays your uploaded original song. It only starts
              when someone taps “{config.cover.openLabel}”, and they can pause it at any time.
            </p>
            <div className="grid gap-1.5">
              <Label htmlFor="f-music-url">Your own music — web address of an MP3 (optional)</Label>
              <Input
                id="f-music-url"
                value={audioUrl}
                inputMode="url"
                className="h-11"
                placeholder="https://…/our-song.mp3"
                aria-invalid={audioUrlBad}
                onChange={(event) => update("music.audioUrl", event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Only use music you have the rights to. This address is included in the guest link; if the file cannot
                be played, the built-in melody is used instead.
              </p>
              {audioUrlBad && (
                <p className="text-xs font-medium text-destructive">
                  This is not a complete web address yet, so your uploaded song will play.
                </p>
              )}
            </div>
            <div className="mt-4 grid gap-1.5">
              <Label htmlFor="f-music-file">Try a file from this device (preview only)</Label>
              <Input id="f-music-file" type="file" accept="audio/*" className="h-11" onChange={pickAudio} />
              <p className="text-xs text-muted-foreground">
                The file stays on this device and is <strong>never</strong> put into the guest link. Open the preview
                and tap the cover to hear it.
              </p>
              {localAudio && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="min-w-0 truncate">Previewing: {localAudio.name}</span>
                  <Button variant="outline" size="sm" onClick={() => setLocalAudio(null)}>
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </fieldset>

          <section className="rounded-lg border border-border bg-card p-4 text-sm" aria-labelledby="later-title">
            <h2 id="later-title" className="text-base font-semibold">
              For later: publishing and your own song
            </h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>
                Nothing is published yet. Review every page in the preview first; when you are happy, publish the
                project to get its public address.
              </li>
              <li>
                Drafts are kept per address, so after publishing: “Export file” here, open <code>/editor</code> on the
                published address, “Import file”, then “Copy guest link”. Links made here in the preview address are
                only for your own testing.
              </li>
              <li>
                To make your text the built-in version for everyone who opens the plain address (without a guest link),
                ask for your exported file to be saved as the default — it lives in{" "}
                <code>src/lib/invitation-config.ts</code>.
              </li>
              <li>
                Your own song: upload a licensed MP3 somewhere public and paste its address above, or ask for the file
                to be added to the project itself so it loads with the site.
              </li>
            </ol>
          </section>
        </div>

        <aside className={tab === "preview" ? "block" : "hidden lg:block"} aria-label="Live preview of your draft">
          <div className="lg:sticky lg:top-4">
            <p className="mb-2 text-sm text-muted-foreground">
              Live preview of your draft — tap the cover, swipe or use the arrows.
            </p>
            <div className="h-[min(46rem,calc(100dvh-13rem))] min-h-96 overflow-hidden rounded-xl border border-border shadow-lg lg:h-[min(46rem,calc(100dvh-6rem))]">
              <Storybook config={config} embedded audioOverride={localAudio?.url ?? null} language={language} onLanguageChange={setLanguage} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
