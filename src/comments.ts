import { consentVersion } from "./privacy-version.mjs";
import { readReceipt, saveReceipt } from "./receipts";

export async function initComments() {
  const section = document.querySelector<HTMLElement>("#comments");
  if (!section) return;
  const lang = document.documentElement.lang;
  const t = JSON.parse(section.dataset.labels!);
  const url = "/api/comments?slug=" + encodeURIComponent(section.dataset.slug!);
  const list = section.querySelector("[data-list]")!;
  const more = section.querySelector<HTMLButtonElement>("[data-more]")!;
  const error = section.querySelector("[data-error]")!;
  const template = document.querySelector<HTMLTemplateElement>("#comment-template")!;
  const dates = new Intl.DateTimeFormat(lang, { dateStyle: "long" });
  let next: number | null = null;

  async function load() {
    more.disabled = true;
    error.textContent = "";
    try {
      const response = await fetch(url + (next ? "&before=" + next : ""), {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw response.status;
      const data = await response.json();
      const page = document.createDocumentFragment();
      for (const comment of data.comments) {
        const node = template.content.cloneNode(true) as DocumentFragment;
        node.querySelector("strong")!.textContent = comment.author || t.anonymous;
        const time = node.querySelector("time")!;
        time.dateTime = comment.created_at;
        time.textContent = dates.format(new Date(comment.created_at));
        const text = node.querySelector("p")!;
        text.lang = comment.lang;
        text.textContent = comment.body;
        page.append(node);
      }
      list.append(page);
      next = data.next;
      more.hidden = !next;
      section!.hidden = false;
    } catch {
      error.textContent = t.loadError;
    } finally {
      more.disabled = false;
    }
  }

  more.onclick = load;
  const form = section.querySelector("form")!;
  const send = form.querySelector("button")!;
  const status = form.querySelector("[role=status]")!;
  const body = form.querySelector("textarea")!;
  const author = form.querySelector("input")!;
  const consent = form.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  const receipts = section.querySelector("[data-receipts]")!;
  const prefix = "comment:" + section.dataset.slug + ":";
  function showReceipts() {
    receipts.replaceChildren();
    let keys: string[];
    try { keys = Object.keys(localStorage).filter(key => key.startsWith(prefix)); }
    catch { return; }
    for (const key of keys) {
      const receipt = readReceipt(key);
      if (!receipt) continue;
      const button = document.createElement("button");
      button.textContent = t.remove + " · " + new Date(receipt.created).toLocaleString(lang);
      button.onclick = async () => {
        button.disabled = true;
        try {
          const result = await fetch(url, {
            method: "DELETE", headers: { "X-Comment-Id": receipt.token },
            signal: AbortSignal.timeout(10000),
          });
          if (!result.ok) throw result.status;
          localStorage.removeItem(key);
          status.textContent = t.removed;
          button.remove();
          next = null;
          list.replaceChildren();
          await load();
        } catch {
          status.textContent = t.failed;
          button.disabled = false;
        }
      };
      receipts.append(button);
    }
  }
  showReceipts();
  form.onsubmit = async event => {
    event.preventDefault();
    if (send.disabled || !consent.checked) return;
    if (!body.value.trim()) {
      status.textContent = t.required;
      body.focus();
      return;
    }
    let token: string;
    try {
      token = crypto.randomUUID();
      saveReceipt(prefix + token, token);
    } catch {
      status.textContent = t.storage;
      return;
    }
    send.disabled = consent.disabled = body.readOnly = author.readOnly = true;
    status.textContent = "";
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Comment-Id": token, "X-Consent-Version": consentVersion },
        body: JSON.stringify({ lang, author: author.value, body: body.value }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status !== 202) throw response.status;
      form.reset();
      status.textContent = t.sent;
    } catch (code) {
      if (typeof code === "number") localStorage.removeItem(prefix + token);
      status.textContent = code === 429 ? t.limit : t.error;
    } finally {
      showReceipts();
      send.disabled = consent.disabled = body.readOnly = author.readOnly = false;
    }
  };
  await load();
}
