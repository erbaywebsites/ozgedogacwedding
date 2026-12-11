import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import { useStorybookMusic } from "@/hooks/use-storybook-music";
import { Button } from "@/components/ui/button";
import { localizedInvitation, type InvitationConfig, type InvitationLanguage } from "@/lib/invitation-config";
import { invitationMusicSource } from "@/lib/invitation-music";

import { ArrowDoodle, DoodleDefs, NoteDoodle } from "./Doodles";
import { BlankPage, CoverFace, PAGE_COUNT, StoryPage, type PageActions } from "./StoryPages";

type Mode = "single" | "spread";
interface Leaf {
  key: string;
  front: ReactNode;
  back: ReactNode | null;
}

const LAST_PAGE = PAGE_COUNT - 1;
const SWIPE_DISTANCE = 45;

export interface StorybookProps {
  config: InvitationConfig;
  /** Fills its parent instead of the whole screen (used by the editor preview). */
  embedded?: boolean;
  /** A local audio file to audition; never part of a guest link. */
  audioOverride?: string | null;
  language?: InvitationLanguage;
  onLanguageChange?: (language: InvitationLanguage) => void;
}

/**
 * The book: a closed cover, then six diary pages.
 * `page` is -1 while closed. Phones show one page per leaf; wide screens show two-page
 * spreads where each leaf carries a page on both sides and turns around the spine.
 */
export function Storybook({ config: sourceConfig, embedded = false, audioOverride = null, language: selectedLanguage, onLanguageChange }: StorybookProps) {
  const [localLanguage, setLocalLanguage] = useState<InvitationLanguage>("en");
  const language = selectedLanguage ?? localLanguage;
  const config = useMemo(() => localizedInvitation(sourceConfig, language), [sourceConfig, language]);
  const changeLanguage = (next: InvitationLanguage) => {
    setLocalLanguage(next);
    onLanguageChange?.(next);
  };
  const [page, setPage] = useState(-1);
  const [mode, setMode] = useState<Mode>("single");
  // Animations stay off until the layout has been measured, so the book never slides in on load.
  const [ready, setReady] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const music = useStorybookMusic(audioOverride ?? invitationMusicSource(config.music.audioUrl));
  const startMusic = music.start;

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const measure = () => {
      const { width, height } = area.getBoundingClientRect();
      setMode(width >= 820 && width / Math.max(height, 1) >= 1.15 ? "spread" : "single");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const isOpen = page >= 0;
  const spread = mode === "spread";
  const position = !isOpen ? 0 : spread ? Math.floor(page / 2) + 1 : page + 1;
  const canNext = isOpen && (spread ? page < LAST_PAGE - 1 : page < LAST_PAGE);

  const open = useCallback(() => {
    startMusic(); // sound may only start from this tap
    setPage((p) => (p < 0 ? 0 : p));
  }, [startMusic]);

  const goNext = useCallback(() => {
    setPage((p) => {
      if (p < 0) return p;
      if (!spread) return Math.min(p + 1, LAST_PAGE);
      return Math.min(Math.floor(p / 2) * 2 + 2, LAST_PAGE - 1);
    });
  }, [spread]);

  const goPrev = useCallback(() => {
    setPage((p) => {
      if (p < 0) return p;
      if (!spread) return p - 1;
      const target = Math.floor(p / 2) * 2 - 2;
      return target < 0 ? -1 : target;
    });
  }, [spread]);

  const restart = useCallback(() => setPage(0), []);

  const handleKey = useCallback(
    (key: string): boolean => {
      if (key === "ArrowRight" || key === "PageDown") {
        if (isOpen) goNext();
        else open();
        return true;
      }
      if (key === "ArrowLeft" || key === "PageUp") {
        goPrev();
        return true;
      }
      return false;
    },
    [goNext, goPrev, isOpen, open],
  );

  // On the guest page the arrow keys work anywhere; inside the editor only when focused.
  useEffect(() => {
    if (embedded) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (handleKey(event.key)) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [embedded, handleKey]);

  const onStageKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (embedded && handleKey(event.key)) event.preventDefault();
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    swipe.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || !isOpen) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  const leaves = useMemo<Leaf[]>(() => {
    const cover = <CoverFace config={config} onOpen={open} />;
    const pageNode = (index: number, side: "left" | "right") => {
      const hasNext = spread ? index < LAST_PAGE - 1 : index < LAST_PAGE;
      const actions: PageActions = {
        onRestart: restart,
        nextLabel: config.controls.turnNext,
        previousLabel: config.controls.turnPrevious,
        ...(hasNext ? { onNext: goNext } : {}),
        onPrev: goPrev,
      };
      return <StoryPage index={index} side={side} config={config} actions={actions} />;
    };
    if (!spread) {
      return [
        { key: "s-cover", front: cover, back: null },
        ...Array.from({ length: PAGE_COUNT }, (_, i) => ({ key: `s-${i}`, front: pageNode(i, "right"), back: null })),
      ];
    }
    const out: Leaf[] = [{ key: "d-cover", front: cover, back: pageNode(0, "left") }];
    for (let i = 1; i < PAGE_COUNT; i += 2) {
      out.push({
        key: `d-${i}`,
        front: pageNode(i, "right"),
        back: i + 1 < PAGE_COUNT ? pageNode(i + 1, "left") : null,
      });
    }
    return out;
  }, [config, goNext, goPrev, open, restart, spread]);

  const pageLabel = !isOpen
    ? ""
    : spread
      ? `${page + 1}–${Math.min(page + 2, PAGE_COUNT)} / ${PAGE_COUNT}`
      : `${page + 1} / ${PAGE_COUNT}`;

  return (
    <div
      className="sb-stage"
      lang={language}
      data-embedded={embedded}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      onKeyDown={onStageKey}
    >
      <DoodleDefs />
      <div className="sb-language" role="group" aria-label={config.controls.languageLabel}>
        {(["tr", "en"] as const).map((option) => (
          <Button
            key={option}
            variant="ghost"
            className="sb-language-btn"
            lang={option}
            aria-pressed={language === option}
            onClick={() => changeLanguage(option)}
          >
            {option === "tr" ? config.controls.turkishLabel : config.controls.englishLabel}
          </Button>
        ))}
      </div>
      <div className="sb-area" ref={areaRef}>
        <div className="sb-book" data-mode={mode} data-open={isOpen} data-ready={ready}>
          <div className="sb-board" aria-hidden="true" />
          {leaves.map((leaf, k) => {
            const turned = k < position;
            const frontShown = k === position;
            const backShown = spread && k === position - 1;
            return (
              <div
                key={leaf.key}
                className="sb-leaf"
                data-turned={turned}
                style={{ zIndex: turned ? k + 1 : leaves.length - k }}
              >
                <div className="sb-face sb-face--front" inert={!frontShown} aria-hidden={!frontShown}>
                  {leaf.front}
                </div>
                <div className="sb-face sb-face--back" inert={!backShown} aria-hidden={!backShown}>
                  {leaf.back ?? <BlankPage />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="sb-controls" data-visible={isOpen} inert={!isOpen}>
        <button type="button" className="sb-btn" aria-label={page === 0 ? config.controls.close : config.controls.previous} onClick={goPrev}>
          <ArrowDoodle flip />
        </button>
        <span className="sb-pageno" aria-hidden="true">
          {pageLabel}
        </span>
        <button type="button" className="sb-btn" aria-label={config.controls.next} onClick={goNext} disabled={!canNext}>
          <ArrowDoodle />
        </button>
        <button
          type="button"
          className="sb-btn sb-btn--music"
          aria-label={music.playing ? config.controls.pause : config.controls.play}
          aria-pressed={music.playing}
          onClick={music.toggle}
        >
          <NoteDoodle off={!music.playing} />
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {isOpen ? config.controls.pageStatus.replace("{pages}", pageLabel) : ""}
      </p>
    </div>
  );
}
