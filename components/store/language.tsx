"use client";

import { useEffect, useSyncExternalStore } from "react";

import { toUrdu } from "@/lib/store/urdu";

const KEY = "zr_lang";
const CHANGED = "zr-lang-changed";
const ATTRIBUTES = ["placeholder", "aria-label"] as const;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function current(): "en" | "ur" {
  try {
    return localStorage.getItem(KEY) === "ur" ? "ur" : "en";
  } catch {
    return "en";
  }
}

// The English a piece of text had before it was shown in Urdu, so switching back restores it exactly.
const wasText = new WeakMap<Text, { en: string; ur: string }>();

function show(node: Node, urdu: boolean) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node as Text;
    const kept = wasText.get(text);
    // React wrote new English here since we last looked: forget the old pair.
    const english = kept && text.nodeValue === kept.ur ? kept.en : (text.nodeValue ?? "");
    if (!urdu) {
      if (kept && text.nodeValue === kept.ur) text.nodeValue = kept.en;
      wasText.delete(text);
      return;
    }
    const to = toUrdu(english);
    if (!to) return;
    const lead = /^\s*/.exec(english)?.[0] ?? "";
    const tail = /\s*$/.exec(english)?.[0] ?? "";
    const next = `${lead}${to}${tail}`;
    wasText.set(text, { en: english, ur: next });
    if (text.nodeValue !== next) text.nodeValue = next;
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  if (node.tagName === "SCRIPT" || node.tagName === "STYLE" || node.dataset.keepLanguage != null) return;
  for (const name of ATTRIBUTES) {
    const value = node.getAttribute(name);
    const kept = node.getAttribute(`data-en-${name}`);
    if (urdu && value && !kept) {
      const to = toUrdu(value);
      if (to) {
        node.setAttribute(`data-en-${name}`, value);
        node.setAttribute(name, to);
      }
    } else if (!urdu && kept != null) {
      node.setAttribute(name, kept);
      node.removeAttribute(`data-en-${name}`);
    }
  }
  for (const child of Array.from(node.childNodes)) show(child, urdu);
}

/**
 * Lets a shopper read the website's fixed wording in Urdu, right to left. Only shown when the store has turned Urdu on.
 * Pages are sent in English and changed in the browser, so they stay quick and one copy serves both languages.
 * The choice is remembered on this device.
 */
export function Language({ enabled }: { enabled: boolean }) {
  const lang = useSyncExternalStore(subscribe, current, () => "en" as const);
  const urdu = enabled && lang === "ur";

  useEffect(() => {
    const html = document.documentElement;
    html.lang = urdu ? "ur" : "en";
    html.dir = urdu ? "rtl" : "ltr";
    show(document.body, urdu);
    if (!urdu) return;
    // Pages change as the shopper moves around; keep new text in Urdu too.
    const watcher = new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.type === "characterData") show(change.target, true);
        else for (const added of Array.from(change.addedNodes)) show(added, true);
      }
    });
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => watcher.disconnect();
  }, [urdu]);

  if (!enabled) return null;
  return (
    <button
      type="button"
      data-keep-language
      lang={urdu ? "en" : "ur"}
      className="fixed bottom-4 left-4 z-40 rounded-full bg-brand-ink px-4 py-2 text-sm font-medium text-white shadow-lg"
      onClick={() => {
        try {
          localStorage.setItem(KEY, urdu ? "en" : "ur");
        } catch {
          // Private browsing: the choice lasts for this page only.
        }
        window.dispatchEvent(new Event(CHANGED));
      }}
    >
      {urdu ? "English" : "اردو"}
    </button>
  );
}
