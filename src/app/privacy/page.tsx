import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_CONFIG } from "@/data/siteConfig";
import { buildRouteMetadata, ROUTE_METADATA } from "@/lib/seo";
import { Eyebrow } from "@/components/muttram/Eyebrow";

export const metadata: Metadata = buildRouteMetadata({
  title: ROUTE_METADATA.privacy.title,
  description: ROUTE_METADATA.privacy.description,
  path: ROUTE_METADATA.privacy.path,
});

const EMAIL_LINK =
  "font-medium text-brand-teal underline decoration-brand-teal/40 underline-offset-4 hover:decoration-brand-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border-warm pt-8">
      <h2 className="font-serif text-2xl leading-snug text-ink-earth sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/** Each statement here describes what the code does today. Update it with the feature it describes. */
export default function PrivacyPage() {
  return (
    <div data-surface-variant="ivory" className="texture-khadi min-h-[100dvh] bg-bg-ivory pt-32 pb-28 text-ink-earth selection:bg-brand-teal/20">
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <article
          aria-labelledby="privacy-title"
          className="max-w-[65ch] border-l-2 border-accent-bronze pl-6 sm:pl-10"
        >
          <Eyebrow as="p">OSU Tamil Sangam</Eyebrow>
          <h1
            id="privacy-title"
            className="mt-5 font-serif text-[clamp(2.25rem,7vw,4.5rem)] leading-[1.05] text-ink-earth"
          >
            Privacy policy
          </h1>
          <p className="mt-8 font-serif text-xl leading-relaxed text-ink-earth sm:text-2xl">
            We are a student club. We ask for what we need to run events and answer you, and club officers are the ones who read it.
          </p>

          <div className="mt-12 space-y-10 font-sans text-base leading-8 text-ink-umber">
            <Section title="When you join">
              <p>
                The join form saves your name, email, major or program, student role, chosen track, newsletter choice, any notes you write, and the time you sent it. Sending the form again with the same email replaces the earlier entry.
              </p>
              <p>
                Your entry is stored in the site&apos;s server database. Officers are notified through the club&apos;s own messaging channels, which can include Discord, Slack, or GroupMe, and you get a confirmation email.
              </p>
            </Section>

            <Section title="Newsletter">
              <p>
                When you subscribe we save your email, your name and interests if you give them, and which form you used. Officers are notified the same way. The footer form also remembers your email in this browser so it can show that you are subscribed.
              </p>
            </Section>

            <Section title="Suggestions">
              <p>
                We save the category and message you send, plus your name and email if you add them. Officers are notified, and a copy is emailed to the club&apos;s address. We keep the 500 most recent suggestions.
              </p>
            </Section>

            <Section title="Emails and notifications">
              <p>
                Emails are sent through an outside email delivery service. We keep the recipient, subject, and time of the 100 most recent emails, and a one-line summary of the 200 most recent officer notifications. A summary can include your name, your email, or the start of your suggestion.
              </p>
            </Section>

            <Section title="Ask Nanba chat">
              <p>
                Your question goes to our server. When the AI service is switched on, your latest question is also sent to Google&apos;s Gemini API to write the answer. Otherwise the answer comes from our own notes. We do not save your chat messages. Please leave personal details out of the chat.
              </p>
            </Section>

            <Section title="Games">
              <p>
                Progress and streaks stay in your browser. If you post a score to the leaderboard, we store the display name you pick, a random player ID, and your score. The display name and score are public.
              </p>
            </Section>

            <Section title="FAQ popularity">
              <p>
                Opening an FAQ, picking one on the departure board, or searching for one may add a count to that question so the guide can show what people ask most. A one-way code that changes daily stops the same visitor from being counted twice in 24 hours. It is not linked to your name.
              </p>
            </Section>

            <Section title="IP addresses and browser storage">
              <p>
                Our forms and chat hold your IP address in memory for a short time to block spam. We do not write it to our database.
              </p>
              <p>
                Your browser remembers settings such as language, sound, and Lite mode. Clearing this site&apos;s data in your browser removes them.
              </p>
            </Section>

            <Section title="See, correct, or delete your information">
              <p>
                Email{" "}
                <a href={`mailto:${SITE_CONFIG.privacyEmail}`} className={EMAIL_LINK}>
                  {SITE_CONFIG.privacyEmail}
                </a>{" "}
                from the address you signed up with, and tell us what you want to see, change, or delete.
              </p>
            </Section>
          </div>
        </article>
      </div>
    </div>
  );
}
