<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All guest-visible text lives in the typed `InvitationConfig` in `src/lib/invitation-config.ts`; pages read from it and never hard-code copy. Why: the editor, drafts and guest links all depend on one shape.
- Any config from outside (draft, imported file, link) goes through `sanitizeInvitation`; URLs are rendered or shared only after `safeHttpUrl`. Text is rendered as React text nodes, never as HTML. Why: links carry untrusted input.
- Guest links carry the text config in the URL fragment (`#i=<kind>.<payload>`, see `src/lib/invitation-share.ts`); never put audio or other binary data in them. `/` reads only the fragment or the defaults, never the editor's localStorage draft. Why: no backend, and guests must see exactly what was shared.
- Storybook UI is in `src/components/storybook/`, styled by the `sb-*` classes and tokens in `src/styles.css`; sizes use container query units (cqw/cqh) so the book also fits the editor preview. Why: viewport units break the embedded preview.
- Illustrations are original inline SVG in `Doodles.tsx` built from the `Pen`/`Fill`/`Shape` helpers and `--ink-*` tokens; no icon libraries, emoji or image files for drawings. Why: keeps the hand-drawn marker look consistent.
- Audio is created only inside a user gesture (`StorybookMusic.play`), never on load. Why: mobile autoplay rules.
- Resolve default invitation audio through `invitation-music.ts` from a CDN asset pointer, while validating custom URLs separately. Why: trusted relative asset addresses must work in guest links and existing drafts without embedding binary data.
- Blackletter font is Grenze Gotisch rather than UnifrakturCook. Why: UnifrakturCook lacks Turkish letters.
- Store translated invitation text and control labels inside InvitationConfig; localize in Storybook without remounting it, sharing names, time, venue, directions and music. Why: both languages survive guest links while changing language preserves page position and playback.
