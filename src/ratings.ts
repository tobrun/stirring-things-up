import { consentVersion } from "./privacy-version.mjs";
import { readReceipt, saveReceipt } from "./receipts";
type Summary = { count: number; average: number | null; mine: number | null };

export async function initRatings() {
  const widgets = Array.from(document.querySelectorAll<HTMLElement>("[data-rating]"));
  if (!widgets.length) return;
  const { rating: slug, labels } = widgets[0].dataset;
  const t = JSON.parse(labels!);
  const key = "rating:" + slug;
  const url = "/api/ratings?slug=" + encodeURIComponent(slug!);
  const format = new Intl.NumberFormat(document.documentElement.lang);
  let busy = false;
  let summary: Summary;
  let token = readReceipt(key)?.token;

  function paint(widget: HTMLElement, value: number) {
    for (const button of widget.querySelectorAll("button")) {
      button.classList.toggle("filled", Number(button.value) <= value);
    }
  }

  function render() {
    const { average, count, mine } = summary;
    for (const widget of widgets) {
      widget.hidden = false;
      widget.querySelector<HTMLElement>("[data-remove]")!.hidden = !mine;
      widget.querySelector<HTMLElement>("[data-confirm]")!.hidden = true;
      widget.querySelector("[data-summary]")!.textContent = count
        ? `${format.format(average!)}/5 · ${format.format(count)} ${count === 1 ? t.one : t.many}`
        : t.first;
      widget.querySelector("[role=status]")!.textContent = mine ? t.yours + " · " + mine + "/5" : "";
      for (const button of widget.querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(Number(button.value) === mine));
      }
      paint(widget, mine ?? Math.round(average ?? 0));
    }
    const schema = document.querySelector("#schema");
    if (schema) {
      const recipe = JSON.parse(schema.textContent!);
      if (!count) delete recipe.aggregateRating;
      else recipe.aggregateRating = {
        "@type": "AggregateRating", ratingValue: average, ratingCount: count,
        bestRating: 5, worstRating: 1,
      };
      schema.textContent = JSON.stringify(recipe);
    }
  }

  async function request(stars?: string, remove = false) {
    const headers = new Headers();
    if (token) headers.set("X-Rating-Id", token);
    if (stars) {
      headers.set("X-Rating-Stars", stars);
      headers.set("X-Consent-Version", consentVersion);
    }
    const response = await fetch(url, {
      method: remove ? "DELETE" : stars ? "POST" : "GET", headers, signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw response.status;
    summary = await response.json();
    render();
  }

  // Unconfigured sites and outages must never show a fictitious zero score.
  try { await request(); } catch { return; }
  for (const widget of widgets) {
    const status = widget.querySelector("[role=status]")!;
    const group = widget.querySelector<HTMLElement>("[role=group]")!;
    const restore = () => paint(widget, summary.mine ?? Math.round(summary.average ?? 0));
    group.onpointerleave = restore;
    group.onfocusout = restore;
    const confirm = widget.querySelector<HTMLElement>("[data-confirm]")!;
    const accept = widget.querySelector<HTMLButtonElement>("[data-accept]")!;
    const remove = widget.querySelector<HTMLButtonElement>("[data-remove]")!;
    let chosen: HTMLButtonElement;
    async function submit() {
      if (busy) return;
      const stars = chosen.value;
      try {
        token = readReceipt(key)?.token || crypto.randomUUID();
        saveReceipt(key, token);
      } catch {
        status.textContent = t.storage;
        return;
      }
      busy = true;
      try {
        await request(stars);
        status.textContent = t.saved + " · " + stars + "/5";
      } catch (error) {
        restore();
        status.textContent = error === 429 ? t.limit : t.error;
      } finally {
        busy = false;
      }
    }
    remove.onclick = async () => {
      if (busy) return;
      busy = true;
      try {
        await request(undefined, true);
        localStorage.removeItem(key);
        token = undefined;
        status.textContent = widget.dataset.removed!;
      } catch {
        status.textContent = widget.dataset.failed!;
      } finally { busy = false; }
    };
    accept.onclick = submit;
    widget.querySelector<HTMLButtonElement>("[data-cancel]")!.onclick = () => {
      confirm.hidden = true;
      chosen.focus();
      restore();
    };
    for (const button of group.querySelectorAll("button")) {
      button.onpointerenter = button.onfocus = () => paint(widget, Number(button.value));
      button.onclick = () => {
        if (busy) return;
        chosen = button;
        if (summary.mine && readReceipt(key)?.version === consentVersion) return submit();
        confirm.querySelector("strong")!.textContent = button.value + "/5";
        confirm.hidden = false;
        accept.focus();
      };
    }
  }
}
