(() => {
  "use strict";

  const API_URL = "/api/tool-ratings";
  const VISITOR_KEY = "wtd-anonymous-rating-id-v1";

  function createVisitorId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function getVisitorId() {
    try {
      let id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = createVisitorId();
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (_) {
      return createVisitorId();
    }
  }

  function setMessage(root, message, state = "") {
    const node = root.querySelector("[data-rating-message]");
    if (!node) return;
    node.textContent = message;
    node.dataset.state = state;
  }

  function updateSummary(root, data) {
    const summary = root.querySelector("[data-rating-summary]");
    if (!summary) return;
    if (!data.count) {
      summary.textContent = "No ratings yet — be the first to rate this tool.";
    } else {
      summary.textContent = `${Number(data.average).toFixed(1)} / 5 · ${data.count.toLocaleString()} ${data.count === 1 ? "rating" : "ratings"}`;
    }

    const appScripts = document.querySelectorAll('script[type="application/ld+json"]');
    appScripts.forEach((script) => {
      try {
        const schema = JSON.parse(script.textContent);
        const types = Array.isArray(schema["@type"]) ? schema["@type"] : [schema["@type"]];
        if (!types.some((type) => type === "SoftwareApplication" || type === "WebApplication")) return;
        if (data.count > 0 && Number.isFinite(Number(data.average))) {
          schema.aggregateRating = {
            "@type": "AggregateRating",
            ratingValue: Number(data.average),
            ratingCount: Number(data.count),
            bestRating: 5,
            worstRating: 1,
          };
          script.textContent = JSON.stringify(schema);
        }
      } catch (_) {
        // Ignore unrelated or malformed JSON-LD blocks; the visible rating still works.
      }
    });
  }

  function setSelected(root, value) {
    root.querySelectorAll("[data-rating-value]").forEach((button) => {
      const selected = Number(button.dataset.ratingValue) <= value;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(Number(button.dataset.ratingValue) === value));
    });
  }

  async function requestJson(url, options) {
    const response = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...options,
      headers: { "Accept": "application/json", ...(options?.headers || {}) },
    });
    let data = {};
    try { data = await response.json(); } catch (_) { /* handled below */ }
    if (!response.ok) throw new Error(data.error || "Ratings are temporarily unavailable.");
    return data;
  }

  function init(root) {
    const slug = root.dataset.toolSlug;
    if (!slug) return;
    const visitorId = getVisitorId();
    const buttons = Array.from(root.querySelectorAll("[data-rating-value]"));
    const submit = root.querySelector("[data-rating-submit]");
    let selectedRating = 0;
    let savedRating = 0;

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        selectedRating = Number(button.dataset.ratingValue);
        setSelected(root, selectedRating);
        if (submit) submit.disabled = !selectedRating || selectedRating === savedRating;
        setMessage(root, selectedRating === savedRating && savedRating
          ? "This is your current rating. Choose another star to change it."
          : `You selected ${selectedRating} out of 5 stars. Submit to save your rating.`);
      });
    });

    requestJson(`${API_URL}?slug=${encodeURIComponent(slug)}`, {
      headers: { "X-WTD-Visitor-ID": visitorId },
    }).then((data) => {
        updateSummary(root, data);
        savedRating = Number(data.userRating || 0);
        if (savedRating) {
          selectedRating = savedRating;
          setSelected(root, savedRating);
          if (submit) submit.textContent = "Update rating";
          setMessage(root, "You have rated this tool. You can update your rating from this browser.");
        } else {
          setMessage(root, "Choose 1 to 5 stars, then submit your rating.");
        }
      })
      .catch((error) => {
        setMessage(root, error.message || "Ratings are temporarily unavailable.", "error");
        root.classList.add("is-unavailable");
      });

    if (submit) {
      submit.addEventListener("click", async () => {
        if (!selectedRating || selectedRating === savedRating) return;
        submit.disabled = true;
        submit.textContent = "Submitting…";
        setMessage(root, "Submitting your rating…");
        try {
          const data = await requestJson(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug, rating: selectedRating, visitorId }),
          });
          updateSummary(root, data);
          savedRating = Number(data.userRating || selectedRating);
          selectedRating = savedRating;
          setSelected(root, savedRating);
          submit.textContent = "Update rating";
          setMessage(root, "Thank you — your rating has been saved.", "success");
          submit.disabled = true;
        } catch (error) {
          submit.textContent = savedRating ? "Update rating" : "Submit rating";
          submit.disabled = false;
          setMessage(root, error.message || "We could not save your rating. Please try again.", "error");
        }
      });
    }
  }

  function start() {
    document.querySelectorAll("[data-tool-rating]").forEach(init);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
