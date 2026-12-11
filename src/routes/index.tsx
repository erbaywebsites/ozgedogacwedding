import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Storybook } from "@/components/storybook/Storybook";
import { defaultInvitation, type InvitationConfig } from "@/lib/invitation-config";
import { decodeInvitation, readSharePayload } from "@/lib/invitation-share";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Our Happily Ever After — a wedding invitation" },
      {
        name: "description",
        content: "Open our fairy-tale diary: a hand-drawn storybook invitation to our wedding.",
      },
      { property: "og:title", content: "Our Happily Ever After — a wedding invitation" },
      {
        property: "og:description",
        content: "Open our fairy-tale diary: a hand-drawn storybook invitation to our wedding.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvitationPage,
});

/**
 * What guests see. Text comes from the guest link (the part after # in the address) when
 * there is one, otherwise from the defaults in src/lib/invitation-config.ts.
 */
function InvitationPage() {
  const [config, setConfig] = useState<InvitationConfig>(defaultInvitation);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      const payload = readSharePayload(window.location.hash);
      if (!payload) {
        setConfig(defaultInvitation);
        return;
      }
      void decodeInvitation(payload).then((shared) => {
        if (!cancelled) setConfig(shared ?? defaultInvitation);
      });
    };
    load();
    window.addEventListener("hashchange", load);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", load);
    };
  }, []);

  return (
    <main>
      <Storybook config={config} />
    </main>
  );
}
