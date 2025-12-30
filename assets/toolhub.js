(() => {
  const routes = {
    cash: { name: "Cash Counter", src: "cash-counter.html" },
    tax: { name: "Tax Calculator", src: "tax-calculator.html" },
  };

  const defaultRoute = "cash";
  const storageKeys = {
    lastTool: "toolhub:lastTool",
    theme: "toolhub:theme",
  };

  const safeStorage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        // Storage can be unavailable in some sandboxed contexts.
      }
    },
  };

  const elements = {
    toolName: document.getElementById("toolName"),
    toolFrame: document.getElementById("toolFrame"),
    toolLinks: Array.from(document.querySelectorAll("[data-tool]")),
    searchItems: Array.from(document.querySelectorAll(".tool-link")),
    sections: Array.from(document.querySelectorAll("[data-section]")),
    searchInput: document.getElementById("toolSearch"),
    copyButton: document.getElementById("copyLink"),
    copyStatus: document.getElementById("copyStatus"),
    darkToggle: document.getElementById("darkToggle"),
    screenshotToggle: document.getElementById("screenshotToggle"),
    exitScreenshot: document.getElementById("exitScreenshot"),
  };

  const getRouteFromHash = () => {
    const raw = window.location.hash.replace(/^#\/?/, "");
    if (!raw) {
      return null;
    }
    const route = raw.split(/[/?#]/)[0];
    return routes[route] ? route : null;
  };

  const setHash = (route) => {
    const nextHash = `#/${route}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  };

  const updateRoute = (route) => {
    const safeRoute = routes[route] ? route : defaultRoute;
    const routeInfo = routes[safeRoute];

    if (elements.toolName) {
      elements.toolName.textContent = routeInfo.name;
    }

    if (elements.toolFrame && elements.toolFrame.dataset.route !== safeRoute) {
      elements.toolFrame.src = routeInfo.src;
      elements.toolFrame.dataset.route = safeRoute;
    }

    document.title = `ToolHub - ${routeInfo.name}`;
    safeStorage.set(storageKeys.lastTool, safeRoute);

    elements.toolLinks.forEach((link) => {
      const isActive = link.dataset.tool === safeRoute;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const syncRoute = () => {
    const hashRoute = getRouteFromHash();
    if (hashRoute) {
      updateRoute(hashRoute);
      return;
    }

    const stored = safeStorage.get(storageKeys.lastTool);
    const fallback = stored && routes[stored] ? stored : defaultRoute;
    setHash(fallback);
    updateRoute(fallback);
  };

  const applySearch = (query) => {
    const cleaned = query.trim().toLowerCase();

    elements.searchItems.forEach((item) => {
      const label = (item.dataset.label || item.textContent || "").toLowerCase();
      const match = !cleaned || label.includes(cleaned);
      item.classList.toggle("is-hidden", !match);
    });

    elements.sections.forEach((section) => {
      const items = Array.from(section.querySelectorAll(".tool-link"));
      const hasVisible = items.some((item) => !item.classList.contains("is-hidden"));
      section.classList.toggle("is-hidden", !hasVisible);
    });
  };

  const applyTheme = (theme) => {
    const isDark = theme === "dark";
    document.body.classList.toggle("dark", isDark);
    if (elements.darkToggle) {
      elements.darkToggle.checked = isDark;
    }
    safeStorage.set(storageKeys.theme, isDark ? "dark" : "light");
  };

  const initTheme = () => {
    const stored = safeStorage.get(storageKeys.theme);
    if (stored) {
      applyTheme(stored);
      return;
    }

    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  };

  const setScreenshotMode = (active) => {
    document.body.classList.toggle("screenshot-mode", active);
    if (elements.screenshotToggle) {
      elements.screenshotToggle.checked = active;
    }
  };

  const showCopyStatus = (message, isSuccess) => {
    if (!elements.copyStatus) {
      return;
    }
    elements.copyStatus.textContent = message;
    elements.copyStatus.classList.toggle("visible", isSuccess);
    window.clearTimeout(showCopyStatus.timer);
    showCopyStatus.timer = window.setTimeout(() => {
      elements.copyStatus.textContent = "";
      elements.copyStatus.classList.remove("visible");
    }, 1800);
  };

  const copyTextFallback = (text) => {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    const success = document.execCommand("copy");
    temp.remove();
    return success;
  };

  const copyRouteLink = async () => {
    const hash = window.location.hash || `#/${defaultRoute}`;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(hash);
        showCopyStatus("Copied", true);
        return;
      } catch (error) {
        // Fall through to the execCommand fallback.
      }
    }

    const fallbackSuccess = copyTextFallback(hash);
    showCopyStatus(fallbackSuccess ? "Copied" : "Copy failed", fallbackSuccess);
  };

  const init = () => {
    initTheme();
    syncRoute();

    window.addEventListener("hashchange", syncRoute);

    if (elements.searchInput) {
      elements.searchInput.addEventListener("input", (event) => {
        applySearch(event.target.value || "");
      });
    }

    if (elements.darkToggle) {
      elements.darkToggle.addEventListener("change", (event) => {
        applyTheme(event.target.checked ? "dark" : "light");
      });
    }

    if (elements.screenshotToggle) {
      elements.screenshotToggle.addEventListener("change", (event) => {
        setScreenshotMode(event.target.checked);
      });
    }

    if (elements.exitScreenshot) {
      elements.exitScreenshot.addEventListener("click", () => setScreenshotMode(false));
    }

    if (elements.copyButton) {
      elements.copyButton.addEventListener("click", copyRouteLink);
    }

    elements.toolLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const route = link.dataset.tool;
        if (route && routes[route]) {
          safeStorage.set(storageKeys.lastTool, route);
        }
      });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
