(() => {
  "use strict";

  const qs = (selector, root = document) => root.querySelector(selector);
  const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

  /* ───────────────────────────
     Аналитика: только события, без персональных данных.
     Если на странице появится GTM / Метрика, dataLayer уже готов.
     ─────────────────────────── */
  window.dataLayer = window.dataLayer || [];

  const track = (event, params = {}) => {
    window.dataLayer.push({ event, ...params });
  };

  window.antaresTrack = track;
  window.trackEvent = track;

  let bookingOpened = false;
  const markBookingOpen = () => {
    if (bookingOpened) return;
    bookingOpened = true;
    track("booking_open");
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;

    if (link.getAttribute("href")?.startsWith("tel:")) {
      track("phone_click");
    } else if (link.getAttribute("href") === "#booking") {
      markBookingOpen();
      track("booking_cta_click");
    } else if (/wa\.me/i.test(link.href)) {
      track("whatsapp_click");
    } else if (/2gis\.ru/i.test(link.href)) {
      track("2gis_click");
    }
  });

  /* ───────────────────────────
     Живой статус: время Новосибирска.
     Центр заявлен круглосуточным, поэтому статус всегда «принимаем».
     ─────────────────────────── */
  const liveStatus = qs("#live-status");

  if (liveStatus) {
    let formatter;

    try {
      formatter = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Asia/Novosibirsk",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      formatter = new Intl.DateTimeFormat("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const updateStatus = () => {
      liveStatus.textContent = `Сейчас ${formatter.format(new Date())} — принимаем`;
    };

    updateStatus();
    window.setInterval(updateStatus, 30000);
  }

  /* ───────────────────────────
     Мобильное меню
     ─────────────────────────── */
  const menu = qs("#mobile-menu");
  const menuToggle = qs(".menu-toggle");

  if (menu && menuToggle) {
    const openMenu = () => {
      if (typeof menu.showModal === "function") {
        if (!menu.open) menu.showModal();
      } else {
        menu.setAttribute("open", "");
      }

      menuToggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("menu-open");
    };

    const closeMenu = () => {
      if (typeof menu.close === "function") {
        menu.close();
      } else {
        menu.removeAttribute("open");
      }

      menuToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
    };

    menuToggle.addEventListener("click", openMenu);

    qsa("[data-menu-close]", menu).forEach((button) => {
      button.addEventListener("click", closeMenu);
    });

    qsa('a[href^="#"]', menu).forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    menu.addEventListener("click", (event) => {
      if (event.target === menu) closeMenu();
    });

    menu.addEventListener("close", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
    });
  }

  /* ───────────────────────────
     Фотографии в герое: медленное перетекание.
     При reduced motion остаётся первый кадр.
     ─────────────────────────── */
  const slides = qsa(".hero__slide");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (slides.length > 1) {
    let current = 0;
    let timer = null;

    const showSlide = (index) => {
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
      current = index;
    };

    const stopSlides = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const startSlides = () => {
      stopSlides();

      if (motionQuery.matches || document.hidden) {
        showSlide(0);
        return;
      }

      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === 0);
        slide.setAttribute("aria-hidden", i === 0 ? "false" : "true");
      });
      current = 0;
      timer = window.setInterval(() => {
        current = (current + 1) % slides.length;
        showSlide(current);
      }, 6500);
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopSlides();
      } else {
        startSlides();
      }
    });

    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", startSlides);
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(startSlides);
    }

    startSlides();
  }

  /* ───────────────────────────
     Появление блоков.
     Если IntersectionObserver недоступен — показываем всё сразу.
     ─────────────────────────── */
  const revealItems = qsa("[data-reveal]");

  if (revealItems.length) {
    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        {
          threshold: 0.12,
          rootMargin: "0px 0px -6% 0px",
        }
      );

      revealItems.forEach((item) => revealObserver.observe(item));
      // Класс добавляется только после того, как наблюдатель готов.
      // Если скрипт не загрузился, контент остаётся видимым.
      document.documentElement.classList.add("js");
    }
  }

  /* ───────────────────────────
     Заявка.
     По умолчанию демо: заявка сохраняется в localStorage.
     Чтобы включить отправку, укажите URL в data-endpoint у формы.
     ─────────────────────────── */
  const form = qs("#booking-form");
  const success = qs("#booking-success");

  if (form && success) {
    const STORAGE_KEY = "antares_demo_requests_v1";
    const endpoint = (form.dataset.endpoint || "").trim();
    const submitButton = qs('button[type="submit"]', form);
    const submitLabel = submitButton ? submitButton.textContent : "";
    const errorBox = qs("[data-booking-error]", form);
    const demoNote = qs("[data-demo-note]", form);
    const phoneInput = qs('input[name="phone"]', form);
    let started = false;

    if (!endpoint && demoNote) {
      demoNote.hidden = false;
    }

    if (endpoint && demoNote) {
      demoNote.hidden = true;
    }

    const clean = (value) => (typeof value === "string" ? value.trim() : "");

    const showError = (message) => {
      if (!errorBox) return;
      errorBox.textContent = message;
      errorBox.hidden = false;
    };

    const hideError = () => {
      if (!errorBox) return;
      errorBox.hidden = true;
      errorBox.textContent = "";
    };

    if (phoneInput) {
      const validatePhone = () => {
        const digits = phoneInput.value.replace(/\D/g, "");
        phoneInput.setCustomValidity(
          digits.length >= 10
            ? ""
            : "Укажите телефон, чтобы администратор мог связаться."
        );
      };

      phoneInput.addEventListener("input", validatePhone);
      phoneInput.addEventListener("blur", validatePhone);
    }

    form.addEventListener(
      "input",
      () => {
        if (started) return;
        started = true;
        track("booking_form_start");
      },
      { once: true }
    );

    const makeRequestId = () => {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, "0");
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const tail = String(Math.floor(1000 + Math.random() * 9000));
      return `AN-${day}${month}-${tail}`;
    };

    const buildMessage = (data, mode) => {
      const lines = [
        mode === "demo"
          ? "Заявка с сайта «Антарес» (демо-версия)"
          : "Заявка с сайта «Антарес»",
        `Услуга: ${data.service}`,
        `Питомец: ${data.pet} (${data.species})`,
        `Имя: ${data.owner}`,
        `Телефон: ${data.phone}`,
        `Удобно связаться: ${data.preferredContact}`,
      ];

      if (data.comment) lines.push(`Комментарий: ${data.comment}`);
      lines.push(`Номер обращения: ${data.id}`);

      return lines.join("\n");
    };

    const fillSuccess = (record, mode) => {
      const title = qs(".booking-success__title", success);
      const lead = qs("[data-success-lead]", success);
      const help = qs("[data-success-help]", success);
      const number = qs("[data-request-number]", success);
      const summaryService = qs("[data-summary-service]", success);
      const summaryPet = qs("[data-summary-pet]", success);
      const summaryPhone = qs("[data-summary-phone]", success);
      const summaryWhen = qs("[data-summary-when]", success);
      const whatsapp = qs("[data-whatsapp]", success);

      if (title) {
        title.textContent = mode === "demo" ? "Заявка сохранена" : "Заявка отправлена";
      }

      if (lead) {
        lead.textContent =
          mode === "demo"
            ? "Заявка сохранена в демо-режиме. Она осталась в этом браузере и не ушла в клинику."
            : "Заявка отправлена. Администратор свяжется с вами, чтобы подтвердить удобное время.";
      }

      if (help) {
        help.textContent =
          mode === "demo"
            ? "Чтобы передать заявку администратору, откройте WhatsApp с готовым текстом или позвоните."
            : "Если удобнее, продублируйте заявку в WhatsApp или позвоните.";
      }

      if (number) number.textContent = record.id;
      if (summaryService) summaryService.textContent = record.service;
      if (summaryPet) summaryPet.textContent = `${record.pet} · ${record.species}`;
      if (summaryPhone) summaryPhone.textContent = record.phone;
      if (summaryWhen) summaryWhen.textContent = record.preferredContact;

      if (whatsapp) {
        const message = buildMessage(record, mode);
        whatsapp.href = `https://wa.me/79529229514?text=${encodeURIComponent(message)}`;
      }

      form.hidden = true;
      success.hidden = false;

      if (title) {
        title.focus({ preventScroll: false });
      }
    };

    const resetForm = () => {
      form.reset();
      hideError();
      form.hidden = false;
      success.hidden = true;
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = submitLabel;
      }
      if (phoneInput) phoneInput.setCustomValidity("");
      const firstField = qs("select, input, textarea", form);
      if (firstField) firstField.focus();
    };

    const resetButton = qs("[data-booking-reset]", success);
    if (resetButton) resetButton.addEventListener("click", resetForm);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideError();

      if (!form.reportValidity()) return;

      const formData = new FormData(form);
      const now = new Date().toISOString();
      const record = {
        id: makeRequestId(),
        service: clean(formData.get("service")),
        pet: clean(formData.get("pet")),
        species: clean(formData.get("species")),
        owner: clean(formData.get("owner")),
        phone: clean(formData.get("phone")),
        preferredContact: clean(formData.get("when")) || "Как можно скорее",
        comment: clean(formData.get("comment")),
        status: "new",
        createdAt: now,
        updatedAt: now,
        source: endpoint ? "site" : "site-demo",
        history: [
          {
            at: now,
            action: "created",
            note: endpoint ? "Заявка отправлена с сайта" : "Заявка сохранена в демо-режиме",
          },
        ],
      };

      const mode = endpoint ? "live" : "demo";
      track("booking_submit", { mode });

      if (endpoint) {
        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = "Отправляем...";
        }

        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(record),
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          record.status = "sent";
          record.updatedAt = new Date().toISOString();
          record.history.push({
            at: record.updatedAt,
            action: "sent",
            note: "Сервер подтвердил приём заявки",
          });
          fillSuccess(record, "live");
        } catch {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = submitLabel;
          }
          showError(
            "Не удалось отправить заявку. Проверьте соединение или позвоните: +7 (383) 249-77-40."
          );
        }

        return;
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const stored = raw ? JSON.parse(raw) : [];
        const requests = Array.isArray(stored) ? stored : [];
        requests.push(record);
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(requests.slice(-20))
        );
      } catch {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = submitLabel;
        }
        showError(
          "Браузер не разрешил сохранить заявку. Позвоните: +7 (383) 249-77-40."
        );
        return;
      }

      fillSuccess(record, "demo");
    });
  }
})();
