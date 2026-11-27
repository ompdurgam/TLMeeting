"use client";

import { useEffect } from "react";
import { usePrefs } from "@/providers/PreferencesProvider";
import { askBhashini, fromBhashini, loadGlossary, toHindi } from "@/i18n/translate";

const ATTRS = ["aria-label", "placeholder", "title", "alt"];
const SKIP = 'script,style,textarea,code,kbd,[translate="no"],body [lang="hi"],[contenteditable="true"],nextjs-portal';

/**
 * Shows the page in Hindi. Screens are written in English; this replaces the visible text and labels, and puts
 * the English back when the language changes. React keeps owning the page, so its updates are translated as they land.
 */
export default function Translator() {
  const { lang, ready } = usePrefs();

  useEffect(() => {
    const root = document.documentElement;
    if (!ready) return;
    if (lang !== "hi") {
      root.dataset.i18n = "ready";
      return;
    }

    const texts = new Map<Text, { en: string; hi: string }>();
    const attrs = new Map<Element, Record<string, { en: string; hi: string }>>();
    let stopped = false;
    let pending = false; // something on the page is not hydrated yet

    const translate = (en: string) => {
      const known = toHindi(en);
      if (known !== null) return known;
      const t = en.trim();
      const b = fromBhashini(t);
      if (b) return en.replace(t, b);
      askBhashini(t, () => !stopped && walk(document.body));
      return en;
    };

    // Text React hasn't hydrated yet must stay as the server sent it
    const hydrated = (el: Element) => {
      for (const k in el) if (k.startsWith("__reactFiber$")) return true;
      return false;
    };

    const doText = (n: Text) => {
      const el = n.parentElement;
      if (!el || !/[A-Za-z]{2}/.test(n.data)) return;
      const seen = texts.get(n);
      if (seen && seen.hi === n.data) return;
      if (el.closest(SKIP)) return;
      if (!hydrated(el)) {
        pending = true;
        return;
      }
      const en = n.data;
      const hi = translate(en);
      if (hi !== en) {
        texts.set(n, { en, hi });
        n.data = hi;
      }
    };

    const doAttrs = (el: Element) => {
      for (const a of ATTRS) {
        const v = el.getAttribute(a);
        if (!v || !/[A-Za-z]{2}/.test(v)) continue;
        const rec = attrs.get(el);
        if (rec?.[a]?.hi === v) continue;
        if (el.closest('[translate="no"]')) continue;
        if (!hydrated(el)) {
          pending = true;
          continue;
        }
        const hi = translate(v);
        if (hi !== v) {
          attrs.set(el, { ...rec, [a]: { en: v, hi } });
          el.setAttribute(a, hi);
        }
      }
    };

    function walk(start: Node) {
      if (start.nodeType === Node.TEXT_NODE) return doText(start as Text);
      if (start.nodeType !== Node.ELEMENT_NODE) return;
      doAttrs(start as Element);
      const w = document.createTreeWalker(start, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
      else doAttrs(n as Element);
    }

    const title = () => {
      const parts = document.title.split(" · ").map((x) => toHindi(x) ?? x).join(" · ");
      if (parts !== document.title) document.title = parts;
    };

    const watch = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "childList") m.addedNodes.forEach(walk);
        else if (m.type === "characterData") doText(m.target as Text);
        else if (m.attributeName) doAttrs(m.target as Element);
      }
      // Forget nodes that left the page
      if (texts.size > 6000) for (const n of texts.keys()) if (!n.isConnected) texts.delete(n);
      if (attrs.size > 3000) for (const n of attrs.keys()) if (!n.isConnected) attrs.delete(n);
    });
    const watchTitle = new MutationObserver(title);

    let tries = 0;
    let t: ReturnType<typeof setTimeout>;
    const settle = () => {
      if (stopped) return;
      pending = false;
      walk(document.body);
      root.dataset.i18n = "ready";
      if (pending && tries++ < 60) t = setTimeout(settle, 80);
    };

    loadGlossary()
      .then(() => {
        if (stopped) return;
        watch.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
        watchTitle.observe(document.head, { childList: true, subtree: true, characterData: true });
        title();
        settle();
      })
      .catch(() => {
        root.dataset.i18n = "ready"; // stay in English rather than show nothing
      });

    return () => {
      stopped = true;
      clearTimeout(t);
      watch.disconnect();
      watchTitle.disconnect();
      texts.forEach((v, n) => {
        if (n.data === v.hi) n.data = v.en;
      });
      attrs.forEach((rec, el) => {
        for (const a in rec) if (el.getAttribute(a) === rec[a].hi) el.setAttribute(a, rec[a].en);
      });
    };
  }, [lang, ready]);

  return null;
}
