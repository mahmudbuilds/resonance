"use client";

import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

const FAQS = [
  {
    q: "How does voice cloning work?",
    a: "Provide 5 to 15 seconds of clean speech, or up to 300 seconds via upload. Resonance maps your acoustic characteristics to build a custom voice profile.",
  },
  {
    q: "What audio formats are supported?",
    a: "You can upload MP3, WAV, FLAC, or OGG files up to 10MB, or record directly in your browser microphone.",
  },
  {
    q: "Is my data private and secure?",
    a: "Yes. Voice profiles and generated audio files are stored in isolated user workspaces and are never shared across accounts.",
  },
  {
    q: "How do I use SSML for precise control?",
    a: "Turn on SSML Mode inside the Text to Speech Script Editor to use standard <speak>, <break>, <phoneme>, and <prosody> tags.",
  },
];

export default function SupportPage() {
  return (
    <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 animate-editorial-enter min-w-0">
        <header className="space-y-1.5 min-w-0">
          <h1 className="font-serif font-normal text-[1.95rem] sm:text-[2.3rem] tracking-[-0.03em] leading-[1.08] text-foreground">
            Help &amp; Support
          </h1>
          <p className="text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
            Browse answers to common studio questions or email our engineering
            support team.
          </p>
        </header>

        <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* FAQ Knowledge Base */}
          <section className="bento-card lg:col-span-7 p-5 sm:p-7 space-y-5 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                <ChatCircleTextIcon weight="regular" className="size-4" />
              </span>
              <h2 className="font-serif font-normal text-xl tracking-[-0.02em] text-foreground">
                Frequently asked questions
              </h2>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-2.5">
              {FAQS.map((faq, i) => (
                <AccordionItem
                  key={faq.q}
                  value={`item-${i}`}
                  className="bento-row border-0 px-4"
                >
                  <AccordionTrigger className="text-[13.5px] font-medium text-foreground hover:no-underline text-left py-4">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[13px] text-muted-foreground leading-relaxed pb-4">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          {/* Direct Contact */}
          <aside className="bento-card lg:col-span-5 p-5 sm:p-7 space-y-5 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <EnvelopeSimpleIcon weight="fill" className="size-4" />
              </span>
              <h2 className="font-serif font-normal text-xl tracking-[-0.02em] text-foreground">
                Direct contact
              </h2>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-medium text-foreground">
                Need direct assistance?
              </h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                If you encounter a technical issue or need help with custom
                voice limits, write to our team directly.
              </p>
            </div>

            <div className="bento-row p-4 flex items-center gap-3.5">
              <div className="size-10 rounded-xl bg-card border border-border flex items-center justify-center text-foreground shrink-0">
                <EnvelopeSimpleIcon weight="regular" className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-muted-foreground">
                  Email support
                </div>
                <div className="text-sm font-medium text-foreground truncate">
                  support@resonance.ai
                </div>
              </div>
            </div>

            <Button
              asChild
              className="w-full rounded-xl h-10 bg-primary hover:opacity-90 text-primary-foreground font-medium text-sm"
            >
              <a href="mailto:support@resonance.ai">
                Email support
                <ArrowRightIcon weight="bold" className="size-3.5 ml-2" />
              </a>
            </Button>
          </aside>
        </div>
      </div>
    </div>
  );
}
