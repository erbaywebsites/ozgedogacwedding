import type { ReactNode } from "react";

import { safeHttpUrl, type InvitationConfig } from "@/lib/invitation-config";

import {
  ArrowDoodle,
  CastleDoodle,
  CoupleDoodle,
  CoverCrest,
  DancingDoodle,
  DetailDoodle,
  SignpostDoodle,
  TheEndDoodle,
  VillagersDoodle,
  type DetailMark,
} from "./Doodles";

export const PAGE_COUNT = 6;
export type PageSide = "left" | "right";

/**
 * Plain text with two diary touches: ~crossed out~ and *red marker*.
 * Everything is rendered as text nodes, never as HTML.
 */
export function DiaryText({ text }: { text: string }) {
  const parts = text.split(/(~[^~\n]+~|\*[^*\n]+\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.length > 2 && part.startsWith("~") && part.endsWith("~")) {
          return (
            <s key={i} className="sb-scratch">
              {part.slice(1, -1)}
            </s>
          );
        }
        if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
          return (
            <em key={i} className="sb-loud">
              {part.slice(1, -1)}
            </em>
          );
        }
        return part;
      })}
    </>
  );
}

function GoldFrame() {
  return (
    <div className="sb-frame" aria-hidden="true">
      <div className="sb-surface">
        <div>
          <div className="sb-surface" />
        </div>
      </div>
    </div>
  );
}

export interface PageActions {
  nextLabel: string;
  previousLabel: string;
  onNext?: (() => void) | undefined;
  onPrev?: (() => void) | undefined;
  onRestart: () => void;
}

function PageShell({
  side,
  heading,
  actions,
  children,
}: {
  side: PageSide;
  heading: string;
  actions: PageActions;
  children: ReactNode;
}) {
  return (
    <article className="sb-page sb-paper" data-side={side}>
      <GoldFrame />
      <div className="sb-inner">
        {heading && <p className="sb-heading">{heading}</p>}
        {children}
      </div>
      <div className="sb-gutter" aria-hidden="true" />
      {side === "right" && actions.onNext && (
        <button type="button" className="sb-corner" aria-label={actions.nextLabel} onClick={actions.onNext} />
      )}
      {side === "left" && actions.onPrev && (
        <button type="button" className="sb-corner" aria-label={actions.previousLabel} onClick={actions.onPrev} />
      )}
    </article>
  );
}

function Note({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="sb-note">
      <DiaryText text={text} />
    </p>
  );
}

export function BlankPage() {
  return (
    <div className="sb-page sb-paper" data-side="left" aria-hidden="true">
      <div className="sb-gutter" />
    </div>
  );
}

export function CoverFace({ config, onOpen }: { config: InvitationConfig; onOpen: () => void }) {
  return (
    <div className="sb-page sb-cover">
      <GoldFrame />
      <div className="sb-cover-inner">
        <div className="sb-cover-art">
          <CoverCrest />
        </div>
        <h1 className="sb-cover-title">{config.cover.title}</h1>
        {config.cover.subtitle && <p className="sb-cover-sub">{config.cover.subtitle}</p>}
        <button type="button" className="sb-open" onClick={onOpen}>
          <span>{config.cover.openLabel}</span>
          <ArrowDoodle />
        </button>
      </div>
      <div className="sb-spine" aria-hidden="true" />
    </div>
  );
}

export function StoryPage({
  index,
  side,
  config,
  actions,
}: {
  index: number;
  side: PageSide;
  config: InvitationConfig;
  actions: PageActions;
}) {
  const { pages, couple } = config;
  const names = (
    <>
      <span className="sb-ink-green">{couple.bride}</span> <span className="sb-ink-red">{couple.joiner}</span>{" "}
      <span className="sb-ink-blue">{couple.groom}</span>
    </>
  );

  if (index === 0) {
    return (
      <PageShell side={side} heading={pages.diary.heading} actions={actions}>
        <h2 className="sb-title">{pages.diary.title}</h2>
        <p className="sb-body">
          <DiaryText text={pages.diary.body} />
        </p>
        <div className="sb-art">
          <CastleDoodle />
        </div>
        <Note text={pages.diary.note} />
      </PageShell>
    );
  }

  if (index === 1) {
    return (
      <PageShell side={side} heading={pages.couple.heading} actions={actions}>
        <h2 className="sb-title">{pages.couple.title}</h2>
        <div className="sb-art">
          <CoupleDoodle />
        </div>
        <p className="sb-names">{names}</p>
        <p className="sb-body sb-body--small">
          <DiaryText text={pages.couple.body} />
        </p>
        <Note text={pages.couple.note} />
      </PageShell>
    );
  }

  if (index === 2) {
    return (
      <PageShell side={side} heading={pages.invitation.heading} actions={actions}>
        <h2 className="sb-title">{pages.invitation.title}</h2>
        <p className="sb-body">
          <DiaryText text={pages.invitation.body} />
        </p>
        <div className="sb-art">
          <VillagersDoodle />
        </div>
        <Note text={pages.invitation.note} />
      </PageShell>
    );
  }

  if (index === 3) {
    const d = pages.details;
    const rows: { kind: DetailMark; label: string; value: string }[] = [
      { kind: "date", label: d.dateLabel, value: d.date },
      { kind: "time", label: d.timeLabel, value: d.time },
      { kind: "venue", label: d.venueLabel, value: d.venue },
      { kind: "address", label: d.addressLabel, value: d.address },
    ];
    const directions = safeHttpUrl(d.directionsUrl);
    return (
      <PageShell side={side} heading={d.heading} actions={actions}>
        <h2 className="sb-title">{d.title}</h2>
        <dl className="sb-details">
          {rows
            .filter((row) => row.value.trim())
            .map((row) => (
              <div key={row.kind} className="sb-row">
                <DetailDoodle kind={row.kind} />
                <div>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              </div>
            ))}
        </dl>
        {directions && (
          <a className="sb-link" href={directions} target="_blank" rel="noopener noreferrer">
            <span>{d.directionsLabel || directions}</span>
            <ArrowDoodle />
          </a>
        )}
        <div className="sb-art sb-art--short">
          <SignpostDoodle />
        </div>
        <Note text={d.note} />
      </PageShell>
    );
  }

  if (index === 4) {
    return (
      <PageShell side={side} heading={pages.finale.heading} actions={actions}>
        <h2 className="sb-title">{pages.finale.title}</h2>
        <div className="sb-art">
          <DancingDoodle />
        </div>
        <p className="sb-body sb-body--center">
          <DiaryText text={pages.finale.body} />
        </p>
        <Note text={pages.finale.note} />
      </PageShell>
    );
  }

  return (
    <PageShell side={side} heading={pages.end.heading} actions={actions}>
      <h2 className="sb-end-title">{pages.end.title}</h2>
      <p className="sb-body sb-body--center">
        <DiaryText text={pages.end.body} />
      </p>
      <div className="sb-art">
        <TheEndDoodle />
      </div>
      <p className="sb-body sb-body--small sb-body--center sb-ink-green">{pages.end.signature}</p>
      <p className="sb-names">{names}</p>
      {pages.end.restartLabel && (
        <button type="button" className="sb-again" onClick={actions.onRestart}>
          {pages.end.restartLabel}
        </button>
      )}
    </PageShell>
  );
}
