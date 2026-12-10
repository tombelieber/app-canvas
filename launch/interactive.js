async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const focused = document.activeElement;
    const field = document.createElement("textarea");
    field.className = "clipboard-buffer";
    field.value = value;
    field.readOnly = true;
    document.body.append(field);
    try {
      field.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      focused?.focus({ preventScroll: true });
    }
  }
}

function bindCopy(button) {
  const label = button.querySelector("span");
  let reset;
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    if (!await copyText(value) || value !== button.dataset.copy) return;
    clearTimeout(reset);
    label.textContent = button.dataset.labelCopied;
    button.dataset.copied = "true";
    reset = setTimeout(() => {
      label.textContent = button.dataset.labelCopy;
      delete button.dataset.copied;
    }, 1800);
  });
}

function bindLiveCanvas(proof) {
  const body = proof.querySelector(".canvas-stage-body");
  const preview = body.firstElementChild;
  const slot = body.querySelector(".live-canvas-slot");
  const toggles = [...proof.querySelectorAll(".stage-live-toggle")];
  const mainToggle = toggles[0];

  for (const toggle of toggles) {
    toggle.addEventListener("click", () => {
      const opening = slot.hidden;
      if (opening) {
        const { pathname, search, hash } = new URL(toggle.dataset.demoSrc);
        const frame = document.createElement("iframe");
        frame.title = "Agent Canvas live demo";
        // The demo shares the site's mount path, including on local mirrors.
        frame.src = location.origin + pathname + search + hash;
        slot.append(frame);
      } else {
        slot.replaceChildren();
      }
      for (const control of toggles) {
        control.setAttribute("aria-expanded", String(opening));
        control.querySelector("span").textContent = opening ? control.dataset.labelClose : control.dataset.labelOpen;
      }
      preview.hidden = opening;
      slot.hidden = !opening;
      if (toggle !== mainToggle) mainToggle.focus({ preventScroll: true });
    });
  }
  const dataEl = proof.querySelector(".hero-media-data");
  if (dataEl) {
    const heroMedia = JSON.parse(dataEl.textContent);
    const tabs = [...proof.querySelectorAll(".hero-view-tab")];
    const triggers = [...proof.querySelectorAll("[data-hero-view]")];
    const link = proof.querySelector(".hero-figure-wrap figure a");
    const img = proof.querySelector(".hero-figure-wrap figure img");
    const caption = proof.querySelector(".hero-figure-wrap figcaption");
    const pin = proof.querySelector(".hero-ref-strip");

    for (const trigger of triggers) {
      trigger.addEventListener("click", () => {
        const index = Number(trigger.dataset.heroView);
        const item = heroMedia[index];
        if (!item || !img) return;
        if (!slot.hidden) mainToggle?.click();
        tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === index)));
        if (link) {
          link.href = item.src;
          link.setAttribute("aria-label", item.alt);
        }
        img.src = item.src;
        img.alt = item.alt;
        img.classList.remove("stage-reveal");
        void img.offsetWidth;
        img.classList.add("stage-reveal");
        if (caption) caption.textContent = item.caption;
        if (pin) pin.hidden = index === 2;
      });
    }
  }
}

const token = /("(?:[^"\\]|\\.)*")(?=\s*:)|("(?:[^"\\]|\\.)*")|\b\d+\b/g;
const activeKey = ['"screen": {', '"steps": [', '"element": {'];

function renderCode(code, snippet, step) {
  const lines = snippet.split("\n");
  const first = lines.findIndex(line => line.includes(activeKey[step]));
  const rows = lines.map((line, number) => {
    const row = document.createElement("span");
    row.className = "code-line";
    row.dataset.line = String(number + 1);
    if (number >= first && number < lines.length - 1) row.classList.add("active-line");
    let offset = 0;
    for (const match of line.matchAll(token)) {
      row.append(line.slice(offset, match.index));
      const span = document.createElement("span");
      span.className = match[1] ? "syntax-key" : match[2] ? "syntax-string" : "syntax-number";
      span.textContent = match[0];
      row.append(span);
      offset = match.index + match[0].length;
    }
    row.append(line.slice(offset));
    return row;
  });
  code.replaceChildren(...rows);
}

function bindSteps(stage) {
  const payload = JSON.parse(stage.querySelector(".stage-data").textContent);
  const steps = Array.isArray(payload) ? payload : payload.steps;
  const media = Array.isArray(payload) ? null : payload.media;
  const initial = Array.isArray(payload) ? 0 : (payload.initial ?? 0);
  const buttons = [...stage.querySelectorAll(".stage-step")];
  const code = stage.querySelector(".stage-code code");
  const copy = stage.querySelector(".copy-ref-btn");
  const readout = stage.querySelector(".stage-readout");
  const visualLink = stage.querySelector(".split-visual figure a");
  const visualSource = stage.querySelector(".split-visual picture source");
  const visualImg = stage.querySelector(".split-visual figure img");
  const visualCaption = stage.querySelector(".split-visual figcaption");

  function triggerReveal(el) {
    if (!el) return;
    el.classList.remove("stage-reveal");
    void el.offsetWidth;
    el.classList.add("stage-reveal");
  }

  function select(index) {
    const [, title, body, snippet] = steps[index];
    stage.dataset.activeStep = String(index);
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    renderCode(code, snippet, index);
    code.parentElement.scrollTo(0, 0);
    triggerReveal(code.parentElement);
    copy.dataset.copy = snippet;
    copy.querySelector("span").textContent = copy.dataset.labelCopy;
    delete copy.dataset.copied;
    readout.querySelector("h3").textContent = title;
    readout.querySelector("p").textContent = body;
    if (media && media[index] && visualImg) {
      const item = media[index];
      if (visualLink) {
        visualLink.href = item.src;
        visualLink.setAttribute("aria-label", item.alt);
      }
      if (visualSource) visualSource.srcset = item.phoneSrc;
      visualImg.src = item.src;
      visualImg.alt = item.alt;
      if (visualCaption) visualCaption.textContent = item.caption;
      triggerReveal(visualImg);
    }
  }

  const arrows = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  for (const button of buttons) {
    const index = Number(button.dataset.step);
    button.addEventListener("click", () => select(index));
    button.addEventListener("keydown", event => {
      const last = buttons.length - 1;
      let next;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = last;
      else if (Object.hasOwn(arrows, event.key)) next = (index + arrows[event.key] + buttons.length) % buttons.length;
      else return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    });
  }
  renderCode(code, steps[initial][3], initial);
}

document.querySelectorAll("[data-copy]").forEach(bindCopy);
document.querySelectorAll(".product-proof").forEach(bindLiveCanvas);
document.querySelectorAll(".split-stage").forEach(bindSteps);
