(() => {
  "use strict";

  const qs = (selector, root = document) => root.querySelector(selector);
  const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];
  const AB = window.AntaresBooking;

  const escapeHtml = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character]));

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
     Круглосуточно работает главный филиал на Тюленина, 14.
     ─────────────────────────── */
  const liveStatus = qs("#live-status");

  if (liveStatus) {
    let formatter;

    try {
      formatter = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Asia/Novosibirsk",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      formatter = new Intl.DateTimeFormat("ru-RU", {
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    const updateStatus = () => {
      liveStatus.textContent = `Сейчас ${formatter.format(new Date())} · Тюленина, 14 — открыто`;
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
          rootMargin: "0px 0px -6% 0px"
        }
      );

      revealItems.forEach((item) => revealObserver.observe(item));
      document.documentElement.classList.add("js");
    }
  }

  /* ───────────────────────────
     Онлайн-запись: филиал → услуга → специализация и врач →
     дата и время → питомец и контакт.

     Демо: заявки и ответы администратора живут в localStorage.
     Кабинет администратора читает тот же ключ на этом же устройстве.
     ─────────────────────────── */
  const bookingSection = qs("#booking");
  const form = qs("#booking-form");
  const wizardRoot = qs("#booking-wizard");
  const success = qs("#booking-success");
  const myDialog = qs("#my-bookings");
  const myList = myDialog ? qs("[data-my-list]", myDialog) : null;
  const myNotice = myDialog ? qs("[data-my-notice]", myDialog) : null;

  if (!AB || !bookingSection || !form || !wizardRoot || !success) return;

  const STEPS = 5;
  const STEP_TITLES = [
    "Куда поедете?",
    "Что нужно?",
    "Кто примет?",
    "Когда удобно?",
    "Питомец и контакт"
  ];
  const STEP_HINTS = [
    "Онлайн-запись — на плановые приёмы. Экстренная помощь — только на Тюленина, 14, круглосуточно.",
    "Цены ориентировочные: итоговая стоимость — после осмотра.",
    "Можно отфильтровать по специализации. Серые направления не ведут онлайн-приём.",
    "Свободные окна на 14 дней вперёд. Время — новосибирское.",
    "Администратор подтвердит запись или попросит выбрать другое время."
  ];

  const profile = AB.loadProfile();

  const state = {
    step: 0,
    branchId: "",
    serviceId: "",
    specialtyId: "",
    doctorId: "",
    dayOffset: null,
    time: "",
    error: "",
    focus: "",
    last: null,
    form: {
      species: profile.species || "",
      pet: "",
      owner: profile.owner || "",
      phone: profile.phone || "",
      comment: "",
      consent: false
    }
  };

  function resetForm(keepProfile) {
    const saved = keepProfile ? AB.loadProfile() : {};
    state.form = {
      species: saved.species || "",
      pet: "",
      owner: saved.owner || "",
      phone: saved.phone || "",
      comment: "",
      consent: false
    };
  }

  function currentBranch() {
    return AB.branchById(state.branchId);
  }

  function currentService() {
    return AB.serviceById(state.serviceId);
  }

  function currentDoctor() {
    return AB.doctorById(state.doctorId);
  }

  function chosenDate() {
    return state.dayOffset === null ? null : AB.dayDate(state.dayOffset);
  }

  function whenText() {
    const date = chosenDate();
    if (!date || !state.time) return "";
    return AB.fmtDay(date) + ", " + state.time;
  }

  function contextLine() {
    const branch = currentBranch();
    const service = currentService();
    const doctor = currentDoctor();
    const parts = [];
    if (branch) parts.push(branch.name);
    if (service) parts.push(service.name + " · " + service.price);
    if (doctor) parts.push(doctor.name + " · " + doctor.role);
    return parts.length
      ? '<p class="wiz__context">' + parts.map(escapeHtml).join(" &nbsp;·&nbsp; ") + "</p>"
      : "";
  }

  function errorBlock() {
    if (!state.error) return "";
    return '<p class="wiz__error" role="alert" tabindex="-1">' + escapeHtml(state.error) + "</p>";
  }

  function nearestAvailableDay(doctor, branchId) {
    for (let offset = 0; offset < 14; offset += 1) {
      const date = AB.dayDate(offset);
      if (!AB.doctorWorksOn(doctor, branchId, date)) continue;
      if (AB.freeSlots(branchId, doctor.id, date).length) return offset;
    }
    return null;
  }

  function specialtyLabels(doctor) {
    return doctor.specialties
      .map((id) => {
        const specialty = AB.specialtyById(id);
        return specialty ? specialty.label : "";
      })
      .filter(Boolean);
  }

  function branchAddressHtml(branch) {
    return escapeHtml(branch.addressExtra)
      .replace("Родники ж/м", '<span class="no-break">Родники ж/м</span>')
      .replace("Затулинский ж/м", '<span class="no-break">Затулинский ж/м</span>');
  }

  function daysForDoctor() {
    const doctor = currentDoctor();
    const branch = currentBranch();
    if (!doctor || !branch) return [];

    return Array.from({ length: 14 }, (_, offset) => {
      const date = AB.dayDate(offset);
      const works = AB.doctorWorksOn(doctor, branch.id, date);
      const slots = works ? AB.freeSlots(branch.id, doctor.id, date) : [];
      return { offset, date, works, slots };
    });
  }

  function ensureDayAndTime() {
    const days = daysForDoctor();
    const availableDays = days.filter((day) => day.slots.length > 0);
    const selected = availableDays.find((day) => day.offset === state.dayOffset);

    if (!selected) {
      if (availableDays.length) {
        state.dayOffset = availableDays[0].offset;
        state.time = "";
      } else {
        state.dayOffset = null;
        state.time = "";
      }
    } else if (state.time && selected.slots.indexOf(state.time) === -1) {
      state.time = "";
    }

    return days;
  }

  /* ─────────── разметка шагов ─────────── */

  function bodyFor(step) {
    if (step === 0) return branchBody();
    if (step === 1) return serviceBody();
    if (step === 2) return doctorBody();
    if (step === 3) return timeBody();
    return dataBody();
  }

  function branchBody() {
    return (
      '<div class="wiz__list">' +
      AB.BRANCHES.map((branch) => {
        const selected = state.branchId === branch.id;
        return (
          '<button class="pick' + (selected ? " is-selected" : "") + '" type="button" data-pick-branch="' + branch.id + '" aria-pressed="' + selected + '">' +
          '<span class="pick__main">' +
          '<span class="pick__title">' + escapeHtml(branch.name) + "</span>" +
          '<span class="pick__sub">' + branchAddressHtml(branch) + "</span>" +
          '<span class="pick__meta">' + escapeHtml(branch.hours) + ' · <span class="no-break">онлайн-приём 09:00–21:00</span></span>' +
          "</span>" +
          '<span class="pick__arrow" aria-hidden="true">›</span>' +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="wiz__hint">Филиал на Тюленина, 14 — круглосуточный. На Виктора Уса, 1/2 — ежедневно с 09:00 до 21:00.</p>'
    );
  }

  function bookableServices() {
    const branch = currentBranch();
    if (!branch) return [];
    return AB.SERVICES.filter((service) => AB.serviceAvailable(branch.id, service.id));
  }

  function serviceBody() {
    const services = bookableServices();
    if (!services.length) {
      return '<div class="wiz__empty">Для этого филиала нет услуг для онлайн-записи. Позвоните администратору.</div>';
    }

    return (
      contextLine() +
      '<div class="wiz__list">' +
      services.map((service) => {
        const selected = state.serviceId === service.id;
        return (
          '<button class="pick pick--service' + (selected ? " is-selected" : "") + '" type="button" data-pick-service="' + service.id + '" aria-pressed="' + selected + '">' +
          '<span class="pick__main">' +
          '<span class="pick__title">' + escapeHtml(service.name) + "</span>" +
          '<span class="pick__sub">' + escapeHtml(service.note) + "</span>" +
          "</span>" +
          '<span class="pick__price">' + escapeHtml(service.price) + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="wiz__hint">Если не нашли нужную услугу — выберите «Другое / нужна консультация» или позвоните администратору.</p>'
    );
  }

  function doctorBody() {
    const branch = currentBranch();
    const service = currentService();
    if (!branch || !service) return "";

    const active = new Set();
    AB.SPECIALTIES.forEach((specialty) => {
      if (AB.specialtyAvailable(branch.id, specialty.id)) active.add(specialty.id);
    });
    const activeIds = Array.from(active);

    const chips =
      '<div class="spec">' +
      '<div class="spec__head">' +
      '<p class="spec__label">Специализация</p>' +
      '<p class="spec__note">Серые направления не ведут онлайн-запись: в онлайн-расписании нет врача или оборудования по этому профилю.</p>' +
      "</div>" +
      '<div class="spec__chips" role="group" aria-label="Специализация">' +
      '<button class="spec__chip' + (state.specialtyId ? "" : " is-selected") + '" type="button" data-pick-specialty="" aria-pressed="' + (!state.specialtyId) + '">Все</button>' +
      AB.SPECIALTIES.map((specialty) => {
        const available = activeIds.indexOf(specialty.id) !== -1;
        const selected = state.specialtyId === specialty.id;
        return (
          '<button class="spec__chip' + (selected ? " is-selected" : "") + '" type="button" data-pick-specialty="' + specialty.id + '"' +
          ' aria-pressed="' + selected + '"' +
          (available ? "" : ' disabled aria-disabled="true" title="Нет врача или оборудования для онлайн-записи"') +
          ">" + escapeHtml(specialty.label) + "</button>"
        );
      }).join("") +
      "</div>" +
      "</div>";

    const doctors = AB.doctorsFor(branch.id, service.id).filter(
      (doctor) => !state.specialtyId || doctor.specialties.indexOf(state.specialtyId) !== -1
    );

    if (!doctors.length) {
      return (
        contextLine() +
        chips +
        '<div class="wiz__empty">По этой специализации в филиале нет врача для онлайн-записи. Выберите «Все» или позвоните администратору.</div>'
      );
    }

    const cards = doctors.map((doctor) => {
      const selected = state.doctorId === doctor.id;
      const days = (doctor.branches[branch.id] || []).map((day) => AB.WEEKDAYS[day]).join(", ");
      const nearest = nearestAvailableDay(doctor, branch.id);
      const specialties = specialtyLabels(doctor).join(", ");
      const unavailable = nearest === null;

      return (
        '<button class="doctor-pick' + (selected ? " is-selected" : "") + '" type="button" data-pick-doctor="' + doctor.id + '"' +
        ' aria-pressed="' + selected + '"' + (unavailable ? " disabled" : "") + ">" +
        '<span class="doctor-pick__avatar" aria-hidden="true">' + escapeHtml(AB.doctorInitials(doctor)) + "</span>" +
        '<span class="doctor-pick__main">' +
        '<span class="doctor-pick__name">' + escapeHtml(doctor.name) + "</span>" +
        '<span class="doctor-pick__role">' + escapeHtml(doctor.role) + "</span>" +
        '<span class="doctor-pick__spec">' + escapeHtml(specialties) + "</span>" +
        '<span class="doctor-pick__schedule">' + (unavailable ? "Нет свободных окон на ближайшие две недели" : "Принимает: " + escapeHtml(days) + " · ближайшее окно: " + escapeHtml(AB.fmtDay(AB.dayDate(nearest)))) + "</span>" +
        "</span>" +
        '<span class="pick__arrow" aria-hidden="true">›</span>' +
        "</button>"
      );
    }).join("");

    return (
      contextLine() +
      chips +
      '<div class="wiz__list">' + cards + "</div>" +
      '<p class="wiz__hint">Сомневаетесь в выборе врача? Позвоните администратору: подскажут, кто лучше подходит под задачу.</p>'
    );
  }

  function timeBody() {
    const branch = currentBranch();
    const doctor = currentDoctor();
    if (!branch || !doctor) return "";

    const days = ensureDayAndTime();
    const availableDays = days.filter((day) => day.slots.length > 0);
    const selectedDay = days.find((day) => day.offset === state.dayOffset);
    const slots = selectedDay ? selectedDay.slots : [];

    if (!availableDays.length) {
      return (
        contextLine() +
        errorBlock() +
        '<div class="wiz__empty">У этого врача нет свободных окон на ближайшие две недели. Выберите другого врача или позвоните администратору.</div>'
      );
    }

    const dayChips = days.map((day) => {
      const chosen = day.offset === state.dayOffset;
      const enabled = day.slots.length > 0;
      const weekday = day.offset === 0 ? "сегодня" : day.offset === 1 ? "завтра" : AB.WEEKDAYS[day.date.getDay()];
      return (
        '<button class="day' + (chosen ? " is-selected" : "") + '" type="button" data-pick-day="' + day.offset + '"' +
        ' aria-pressed="' + chosen + '"' +
        (enabled ? "" : ' disabled title="' + (day.works ? "На этот день окон нет" : "Врач не принимает") + '"') +
        ">" +
        '<span class="day__w">' + escapeHtml(weekday) + "</span>" +
        '<span class="day__d">' + day.date.getDate() + "</span>" +
        '<span class="day__m">' + escapeHtml(AB.MONTHS_SHORT[day.date.getMonth()]) + "</span>" +
        "</button>"
      );
    }).join("");

    const slotButtons = slots.length
      ? '<div class="slots">' + slots.map((time) =>
          '<button class="slot' + (state.time === time ? " is-selected" : "") + '" type="button" data-pick-time="' + time + '" aria-pressed="' + (state.time === time) + '">' + time + "</button>"
        ).join("") + "</div>" +
        '<p class="wiz__hint">Свободно ' + slots.length + " " + (slots.length === 1 ? "окно" : slots.length < 5 ? "окна" : "окон") + ". Окно закрепляется после отправки заявки; администратор подтвердит его.</p>"
      : '<div class="wiz__empty">На этот день свободных окон нет. Выберите другой день.</div>';

    return (
      contextLine() +
      '<div class="wiz__days" role="group" aria-label="Дата приёма">' + dayChips + "</div>" +
      slotButtons
    );
  }

  function summaryBlock() {
    const branch = currentBranch();
    const service = currentService();
    const doctor = currentDoctor();
    const rows = [];

    if (branch) rows.push(["Филиал", branch.fullAddress]);
    if (service) rows.push(["Услуга", service.name + " · " + service.price]);
    if (doctor) {
      rows.push(["Врач", doctor.name + " · " + doctor.role]);
      const list = specialtyLabels(doctor);
      if (list.length) rows.push(["Специализация", list.join(", ")]);
    }
    if (state.time && state.dayOffset !== null) rows.push(["Когда", whenText()]);

    return (
      '<dl class="wiz__summary">' +
      rows.map((row) => "<div><dt>" + escapeHtml(row[0]) + "</dt><dd>" + escapeHtml(row[1]) + "</dd></div>").join("") +
      "</dl>"
    );
  }

  function dataBody() {
    const speciesOptions = ["Кошка", "Собака", "Другой питомец"];
    const selectedSpecies = state.form.species;

    return (
      summaryBlock() +
      '<div class="wiz__fields">' +
      '<fieldset class="field field--wide wiz__species">' +
      '<legend class="field__label">Вид питомца <i aria-hidden="true">*</i></legend>' +
      '<div class="seg" role="radiogroup" aria-label="Вид питомца">' +
      speciesOptions.map((species) =>
        '<label class="seg__item' + (selectedSpecies === species ? " is-selected" : "") + '">' +
        '<input type="radio" name="species" value="' + species + '"' + (selectedSpecies === species ? " checked" : "") + ">" +
        "<span>" + escapeHtml(species) + "</span>" +
        "</label>"
      ).join("") +
      "</div>" +
      "</fieldset>" +

      '<label class="field field--wide" for="booking-pet">' +
      '<span class="field__label">Кличка питомца <i aria-hidden="true">*</i></span>' +
      '<input id="booking-pet" name="pet" type="text" autocomplete="off" maxlength="40" placeholder="Например, Бакс" value="' + escapeHtml(state.form.pet) + '" required>' +
      "</label>" +

      '<label class="field" for="booking-phone">' +
      '<span class="field__label">Телефон <i aria-hidden="true">*</i></span>' +
      '<input id="booking-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+7 900 000-00-00" value="' + escapeHtml(state.form.phone) + '" required>' +
      "</label>" +

      '<label class="field" for="booking-owner">' +
      '<span class="field__label">Ваше имя <span class="field__optional">необязательно</span></span>' +
      '<input id="booking-owner" name="owner" type="text" autocomplete="name" maxlength="60" placeholder="Как к вам обращаться" value="' + escapeHtml(state.form.owner) + '">' +
      "</label>" +

      '<label class="field field--wide" for="booking-comment">' +
      '<span class="field__label">Комментарий <span class="field__optional">необязательно</span></span>' +
      '<textarea id="booking-comment" name="comment" rows="3" maxlength="400" placeholder="Что важно знать о питомце?">' + escapeHtml(state.form.comment) + "</textarea>" +
      "</label>" +
      "</div>" +

      '<label class="consent" for="booking-consent">' +
      '<input id="booking-consent" name="consent" type="checkbox"' + (state.form.consent ? " checked" : "") + " required>" +
      '<span>Я согласен на обработку персональных данных. <a href="privacy.html">Политика конфиденциальности</a> и <a href="consent.html">согласие на обработку</a>.</span>' +
      "</label>" +

      '<p class="wiz__demo">Демо-режим: заявка сохраняется в этом браузере и ждёт решения администратора в кабинете на этом же устройстве.</p>' +
      ""
    );
  }

  function footFor(step) {
    if (step === 3) {
      return '<button class="btn btn--primary wiz__next" type="button" data-wiz-next' + (state.time ? "" : " disabled") + ">Далее</button>";
    }
    if (step === 4) {
      return '<button class="btn btn--primary wiz__next" type="button" data-wiz-submit>Отправить заявку</button>';
    }
    return '<p class="wiz__foot-hint">Выберите вариант, чтобы продолжить</p>';
  }

  function renderWizard() {
    const step = Math.max(0, Math.min(STEPS - 1, state.step));
    state.step = step;

    wizardRoot.innerHTML =
      '<div class="wiz">' +
      '<div class="wiz__top">' +
      (step > 0
        ? '<button class="wiz__back" type="button" data-wiz-back><span aria-hidden="true">←</span> Назад</button>'
        : '<span class="wiz__back-placeholder" aria-hidden="true"></span>') +
      '<div class="wiz__progress" role="progressbar" aria-label="Шаг онлайн-записи" aria-valuemin="1" aria-valuemax="' + STEPS + '" aria-valuenow="' + (step + 1) + '"><span style="width:' + ((step + 1) / STEPS * 100) + '%"></span></div>' +
      '<span class="wiz__count">' + (step + 1) + " / " + STEPS + "</span>" +
      "</div>" +
      '<div class="wiz__head">' +
      '<h3 class="wiz__title">' + escapeHtml(STEP_TITLES[step]) + "</h3>" +
      '<p class="wiz__hint">' + escapeHtml(STEP_HINTS[step]) + "</p>" +
      "</div>" +
      '<div class="wiz__body">' + errorBlock() + bodyFor(step) + "</div>" +
      '<div class="wiz__foot">' + footFor(step) + "</div>" +
      "</div>";

    attachWizard(step);

    if (state.focus) {
      const target = qs('[name="' + state.focus + '"]', wizardRoot);
      if (target) target.focus();
      state.focus = "";
    }
  }

  function scrollToBookingTop() {
    const anchor = qs(".booking__panel", bookingSection) || bookingSection;
    const top = anchor.getBoundingClientRect().top + window.scrollY - 92;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function attachWizard(step) {
    const back = qs("[data-wiz-back]", wizardRoot);
    if (back) {
      back.addEventListener("click", () => {
        if (state.step === 0) return;
        state.step -= 1;
        state.error = "";
        renderWizard();
        scrollToBookingTop();
      });
    }

    if (step === 0) {
      qsa("[data-pick-branch]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          startWithBranch(button.dataset.pickBranch);
          scrollToBookingTop();
        });
      });
      return;
    }

    if (step === 1) {
      qsa("[data-pick-service]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          state.serviceId = button.dataset.pickService;
          state.specialtyId = "";
          state.doctorId = "";
          state.dayOffset = null;
          state.time = "";
          state.error = "";
          state.step = 2;
          renderWizard();
          scrollToBookingTop();
        });
      });
      return;
    }

    if (step === 2) {
      qsa("[data-pick-specialty]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          if (button.disabled) return;
          state.specialtyId = button.dataset.pickSpecialty || "";
          const doctor = currentDoctor();
          if (doctor && state.specialtyId && doctor.specialties.indexOf(state.specialtyId) === -1) {
            state.doctorId = "";
            state.dayOffset = null;
            state.time = "";
          }
          state.error = "";
          renderWizard();
        });
      });

      qsa("[data-pick-doctor]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          if (button.disabled) return;
          state.doctorId = button.dataset.pickDoctor;
          state.dayOffset = null;
          state.time = "";
          state.error = "";
          state.step = 3;
          renderWizard();
          scrollToBookingTop();
        });
      });
      return;
    }

    if (step === 3) {
      qsa("[data-pick-day]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          if (button.disabled) return;
          state.dayOffset = Number(button.dataset.pickDay);
          state.time = "";
          state.error = "";
          renderWizard();
        });
      });

      qsa("[data-pick-time]", wizardRoot).forEach((button) => {
        button.addEventListener("click", () => {
          state.time = button.dataset.pickTime;
          state.error = "";
          qsa("[data-pick-time]", wizardRoot).forEach((slot) => {
            const active = slot === button;
            slot.classList.toggle("is-selected", active);
            slot.setAttribute("aria-pressed", active ? "true" : "false");
          });
          const next = qs("[data-wiz-next]", wizardRoot);
          if (next) next.disabled = false;
          const error = qs(".wiz__error", wizardRoot);
          if (error) error.hidden = true;
        });
      });

      const next = qs("[data-wiz-next]", wizardRoot);
      if (next) {
        next.addEventListener("click", () => {
          if (!state.time) return;
          state.step = 4;
          state.error = "";
          renderWizard();
          scrollToBookingTop();
        });
      }
      return;
    }

    if (step === 4) {
      qsa('input[name="species"]', wizardRoot).forEach((input) => {
        input.addEventListener("change", () => {
          state.form.species = input.value;
          qsa(".seg__item", wizardRoot).forEach((item) => {
            item.classList.toggle("is-selected", Boolean(qs('input[name="species"]:checked', item)));
          });
          state.error = "";
        });
      });

      const fields = {
        pet: qs("#booking-pet", wizardRoot),
        phone: qs("#booking-phone", wizardRoot),
        owner: qs("#booking-owner", wizardRoot),
        comment: qs("#booking-comment", wizardRoot)
      };

      Object.keys(fields).forEach((name) => {
        const input = fields[name];
        if (!input) return;
        input.addEventListener("input", () => {
          state.form[name] = input.value;
          state.error = "";
        });
      });

      const consent = qs("#booking-consent", wizardRoot);
      if (consent) {
        consent.addEventListener("change", () => {
          state.form.consent = consent.checked;
          state.error = "";
        });
      }

      const submit = qs("[data-wiz-submit]", wizardRoot);
      if (submit) submit.addEventListener("click", submitBooking);
    }
  }

  function chooseBranch(branchId) {
    if (!AB.branchById(branchId)) return;
    state.branchId = branchId;
    state.serviceId = "";
    state.specialtyId = "";
    state.doctorId = "";
    state.dayOffset = null;
    state.time = "";
    state.error = "";
    state.step = 0;
    renderWizard();
  }

  function startWithBranch(branchId) {
    chooseBranch(branchId);
    state.step = 1;
    renderWizard();
  }

  /* ─────────── отправка ─────────── */

  function validateData() {
    const data = state.form;
    if (!data.species) {
      return "Выберите вид питомца.";
    }
    if (!data.pet.trim()) {
      return "Укажите кличку питомца.";
    }
    if (!/^\d{10,15}$/.test(data.phone.replace(/\D/g, ""))) {
      return "Укажите телефон — 10–15 цифр, например +7 900 000-00-00.";
    }
    if (!data.consent) {
      return "Нужно согласие на обработку персональных данных.";
    }
    return "";
  }

  function missingSelection() {
    if (!state.branchId) {
      state.step = 0;
      return "Выберите филиал.";
    }
    if (!state.serviceId) {
      state.step = 1;
      return "Выберите услугу.";
    }
    if (!state.doctorId) {
      state.step = 2;
      return "Выберите врача.";
    }
    if (state.dayOffset === null || !state.time) {
      state.step = 3;
      return "Выберите дату и время.";
    }
    return "";
  }

  function showBookingError(message) {
    state.error = message;
    state.focus = "";
    renderWizard();
    const error = qs(".wiz__error", wizardRoot);
    if (error) error.focus({ preventScroll: true });
    scrollToBookingTop();
  }

  function submitBooking() {
    const missing = missingSelection();
    if (missing) {
      showBookingError(missing);
      return;
    }

    const branch = currentBranch();
    const service = currentService();
    const doctor = currentDoctor();
    const date = chosenDate();

    if (!branch || !service || !doctor || !date) {
      showBookingError("Не удалось собрать заявку. Обновите страницу и попробуйте ещё раз.");
      return;
    }

    const dateISO = AB.localISO(date);
    const free = AB.freeSlots(branch.id, doctor.id, date);
    if (free.indexOf(state.time) === -1) {
      state.step = 3;
      state.dayOffset = null;
      state.time = "";
      showBookingError("Это время только что заняли. Выберите другое — свободные окна обновлены.");
      return;
    }

    const dataError = validateData();
    if (dataError) {
      showBookingError(dataError);
      return;
    }

    const now = Date.now();
    const specialty = state.specialtyId ? AB.specialtyById(state.specialtyId) : null;
    const record = {
      id: AB.makeId(),
      branchId: branch.id,
      branchName: branch.name,
      branchAddress: branch.fullAddress,
      branchPhone: branch.phone,
      serviceId: service.id,
      service: service.name,
      price: service.price,
      specialtyId: state.specialtyId || "",
      specialty: specialty ? specialty.label : "Все специализации",
      doctorId: doctor.id,
      doctor: doctor.name,
      doctorRole: doctor.role,
      doctorSpecialties: specialtyLabels(doctor),
      dateISO: dateISO,
      date: AB.fmtDay(date),
      dateLong: AB.fmtLong(date),
      time: state.time,
      species: state.form.species,
      pet: state.form.pet.trim(),
      owner: state.form.owner.trim(),
      phone: state.form.phone.trim(),
      comment: state.form.comment.trim(),
      status: "new",
      createdAt: now,
      updatedAt: now,
      history: [
        {
          at: now,
          action: "created",
          note: "Заявка создана на сайте в демо-режиме"
        }
      ],
      source: "site-demo"
    };

    if (!AB.addRequest(record)) {
      showBookingError("Браузер не разрешил сохранить запись. Позвоните: +7 (383) 249-77-40.");
      return;
    }

    AB.saveProfile({
      species: record.species,
      pet: record.pet,
      owner: record.owner,
      phone: record.phone
    });

    state.last = record;
    state.form.consent = false;
    track("booking_submit", { mode: "demo" });
    fillSuccess(record);
    updateMyBadge();
  }

  function fillSuccess(record) {
    const setText = (selector, text) => {
      const node = qs(selector, success);
      if (node) node.textContent = text;
    };

    setText("[data-request-number]", record.id);
    setText("[data-summary-branch]", record.branchName);
    setText("[data-summary-service]", record.service + " · " + record.price);
    setText("[data-summary-doctor]", record.doctor + " · " + record.doctorRole);
    setText("[data-summary-specialty]", (record.doctorSpecialties || []).join(", ") || record.specialty || "");
    setText("[data-summary-when]", record.dateLong + ", " + record.time);
    setText("[data-summary-pet]", record.pet + " · " + record.species);
    setText("[data-summary-phone]", record.phone);
    setText(
      "[data-success-lead]",
      "Заявка сохранена в демо-режиме. Она ждёт решения администратора в этом браузере."
    );
    setText(
      "[data-success-help]",
      "Статус появится в «Моих записях» после решения администратора. В рабочей версии клиент получит уведомление."
    );

    form.hidden = true;
    success.hidden = false;

    const title = qs(".booking-success__title", success);
    if (title) title.focus({ preventScroll: true });
    scrollToBookingTop();
  }

  function showWizard() {
    success.hidden = true;
    form.hidden = false;
  }

  function resetWizard(keepProfile) {
    resetForm(keepProfile);
    state.step = 0;
    state.branchId = "";
    state.serviceId = "";
    state.specialtyId = "";
    state.doctorId = "";
    state.dayOffset = null;
    state.time = "";
    state.error = "";
    state.focus = "";
    state.last = null;
    showWizard();
    renderWizard();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.step === 4) submitBooking();
  });

  form.addEventListener(
    "input",
    () => {
      track("booking_form_start");
    },
    { once: true }
  );

  /* ─────────── мои записи ─────────── */

  let lastFocus = null;

  function updateMyBadge() {
    const badge = qs("[data-my-badge]");
    if (!badge || !AB) return;
    const urgent = AB.myRecords().filter(
      (record) =>
        record.status === "proposed" ||
        (record.status === "declined" && record.reason === "reschedule")
    ).length;
    badge.textContent = urgent === 0 ? "" : String(urgent);
    badge.hidden = urgent === 0;
  }

  function setMyNotice(text) {
    if (!myNotice) return;
    myNotice.textContent = text || "";
    myNotice.hidden = !text;
  }

  function openMy() {
    if (!myDialog) return;
    lastFocus = document.activeElement;
    setMyNotice("");
    renderMyBookings();
    if (typeof myDialog.showModal === "function") {
      if (!myDialog.open) myDialog.showModal();
    } else {
      myDialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
  }

  function closeMy() {
    if (!myDialog) return;
    if (typeof myDialog.close === "function") {
      if (myDialog.open) myDialog.close();
    } else {
      myDialog.removeAttribute("open");
    }
    document.body.classList.remove("modal-open");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function historyNote(record) {
    if (record.status === "declined" && record.reason === "reschedule") {
      return "Администратор просит выбрать новое время. Прежнее время освобождено.";
    }
    return "";
  }

  function renderMyBookings() {
    if (!myList) return;
    setMyNotice("");
    const records = AB.myRecords().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (!records.length) {
      myList.innerHTML =
        '<div class="my-bookings__empty">' +
        "<p>Записей пока нет.</p>" +
        "<p>Отправьте онлайн-заявку, и она появится здесь. Статус можно будет проверить после ответа администратора.</p>" +
        '<button class="btn btn--primary" type="button" data-my-start>Записаться</button>' +
        "</div>";
      return;
    }

    myList.innerHTML = records.map((record) => myBookingHtml(record)).join("");
  }

  function myBookingHtml(record) {
    const branch = AB.branchById(record.branchId);
    const statusClass = "is-" + (record.status === "declined" && record.reason === "reschedule" ? "reschedule" : record.status);
    const date = record.dateLong || (record.dateISO ? AB.fmtLong(AB.parseISO(record.dateISO)) : record.date || "");
    const when = date + (record.time ? ", " + record.time : "");

    let actions = "";
    let extra = "";

    if (record.status === "proposed" && record.proposal) {
      const proposalDate = AB.parseISO(record.proposal.dateISO);
      extra =
        '<div class="my-booking__proposal">' +
        '<p class="my-booking__proposal-title">Клиника предлагает другое время</p>' +
        '<p class="my-booking__proposal-time">' + escapeHtml(AB.fmtLong(proposalDate) + ", " + record.proposal.time) + "</p>" +
        '<p class="my-booking__proposal-old">Ваше время: ' + escapeHtml(when) + "</p>" +
        '<div class="my-booking__actions">' +
        '<button class="btn btn--primary btn--small" type="button" data-proposal-accept="' + escapeHtml(record.id) + '">Подтвердить</button>' +
        '<button class="btn btn--ghost btn--small" type="button" data-proposal-keep="' + escapeHtml(record.id) + '">Оставить прежнее</button>' +
        "</div>" +
        "</div>";
    }

    if (record.status === "declined" && record.reason === "reschedule") {
      actions =
        '<div class="my-booking__actions">' +
        '<button class="btn btn--primary btn--small" type="button" data-my-rebook="' + escapeHtml(record.id) + '">Выбрать новое время</button>' +
        "</div>";
    } else if (record.status === "new" || record.status === "confirmed" || record.status === "moved") {
      actions =
        '<div class="my-booking__actions">' +
        '<button class="btn btn--ghost btn--small" type="button" data-my-cancel="' + escapeHtml(record.id) + '">Отменить запись</button>' +
        "</div>";
    }

    const note = historyNote(record);

    return (
      '<article class="my-booking ' + escapeHtml(statusClass) + '">' +
      '<div class="my-booking__top">' +
      '<div>' +
      '<p class="my-booking__status">' + escapeHtml(AB.statusLabel(record)) + "</p>" +
      '<h3 class="my-booking__title">' + escapeHtml(record.service + " · " + record.price) + "</h3>" +
      "</div>" +
      '<p class="my-booking__num">' + escapeHtml(record.id) + "</p>" +
      "</div>" +
      '<p class="my-booking__when">' + escapeHtml(when) + "</p>" +
      '<dl class="my-booking__details">' +
      "<div><dt>Филиал</dt><dd>" + escapeHtml(branch ? branch.fullAddress : record.branchAddress || record.branchName || "") + "</dd></div>" +
      "<div><dt>Врач</dt><dd>" + escapeHtml(record.doctor + " · " + record.doctorRole) + "</dd></div>" +
      "<div><dt>Специализация</dt><dd>" + escapeHtml((record.doctorSpecialties || []).join(", ") || record.specialty || "") + "</dd></div>" +
      "<div><dt>Питомец</dt><dd>" + escapeHtml(record.pet + " · " + record.species) + "</dd></div>" +
      "<div><dt>Телефон</dt><dd>" + escapeHtml(record.phone) + "</dd></div>" +
      "</dl>" +
      (note ? '<p class="my-booking__note">' + escapeHtml(note) + "</p>" : "") +
      extra +
      actions +
      "</article>"
    );
  }

  function findMyRecord(id) {
    return AB.myRecords().find((record) => record.id === id) || null;
  }

  function acceptProposal(id) {
    const record = findMyRecord(id);
    if (!record || record.status !== "proposed" || !record.proposal) return;

    const proposal = record.proposal;
    if (AB.slotPassed(AB.parseISO(proposal.dateISO), proposal.time)) {
      setMyNotice("Предложенное время уже прошло. Выберите новую дату через «Выбрать новое время».");
      return;
    }

    const occupied = AB.slotHeldBy(record.doctorId, proposal.dateISO, proposal.time, record.id);
    if (occupied) {
      setMyNotice("Предложенное время уже занято. Администратор свяжется с вами или предложит другое окно.");
      return;
    }

    const oldLabel = record.date + (record.time ? ", " + record.time : "");
    const proposalDate = AB.parseISO(proposal.dateISO);
    const newLabel = AB.fmtDay(proposalDate) + ", " + proposal.time;

    AB.updateRequest(
      id,
      {
        dateISO: proposal.dateISO,
        date: AB.fmtDay(proposalDate),
        dateLong: AB.fmtLong(proposalDate),
        time: proposal.time,
        status: "moved",
        proposal: null,
        prevStatus: null
      },
      "client_confirmed_move",
      "Клиент подтвердил перенос: " + oldLabel + " → " + newLabel
    );

    updateMyBadge();
    renderMyBookings();
  }

  function keepOldTime(id) {
    const record = findMyRecord(id);
    if (!record || record.status !== "proposed") return;
    const previous = record.prevStatus && record.prevStatus !== "proposed" ? record.prevStatus : "new";

    AB.updateRequest(
      id,
      { status: previous, proposal: null, prevStatus: null },
      "client_kept_time",
      "Клиент оставил прежнее время"
    );

    updateMyBadge();
    renderMyBookings();
  }

  function cancelMyBooking(id) {
    const record = findMyRecord(id);
    if (!record) return;
    AB.updateRequest(
      id,
      {
        status: "declined",
        reason: "client_cancelled",
        proposal: null,
        prevStatus: null
      },
      "client_cancelled",
      "Клиент отменил запись"
    );
    updateMyBadge();
    renderMyBookings();
  }

  function rebookFrom(id) {
    const record = findMyRecord(id);
    if (!record) return;

    const branch = AB.branchById(record.branchId);
    const service = AB.serviceById(record.serviceId);
    const doctor = AB.doctorById(record.doctorId);

    closeMy();

    if (!branch || !service || !doctor || !AB.doctorsFor(branch.id, service.id).some((item) => item.id === doctor.id)) {
      resetWizard(true);
      scrollToBookingTop();
      return;
    }

    state.branchId = branch.id;
    state.serviceId = service.id;
    state.specialtyId = record.specialtyId && doctor.specialties.indexOf(record.specialtyId) !== -1 ? record.specialtyId : "";
    state.doctorId = doctor.id;
    state.dayOffset = null;
    state.time = "";
    state.step = 3;
    state.error = "";
    state.focus = "";
    state.form = {
      species: record.species || "",
      pet: record.pet || "",
      owner: record.owner || "",
      phone: record.phone || "",
      comment: record.comment || "",
      consent: false
    };
    showWizard();
    renderWizard();
    scrollToBookingTop();
  }

  if (myDialog && myList) {
    myDialog.addEventListener("click", (event) => {
      if (event.target === myDialog) closeMy();
      const close = event.target.closest("[data-my-close]");
      if (close) closeMy();

      const start = event.target.closest("[data-my-start]");
      if (start) {
        closeMy();
        resetWizard(true);
        scrollToBookingTop();
      }

      const accept = event.target.closest("[data-proposal-accept]");
      if (accept) acceptProposal(accept.dataset.proposalAccept);

      const keep = event.target.closest("[data-proposal-keep]");
      if (keep) keepOldTime(keep.dataset.proposalKeep);

      const cancel = event.target.closest("[data-my-cancel]");
      if (cancel) cancelMyBooking(cancel.dataset.myCancel);

      const rebook = event.target.closest("[data-my-rebook]");
      if (rebook) rebookFrom(rebook.dataset.myRebook);
    });

    myDialog.addEventListener("close", () => {
      document.body.classList.remove("modal-open");
    });
  }

  document.addEventListener("click", (event) => {
    const openMyButton = event.target.closest("[data-my-open]");
    if (openMyButton) {
      openMy();
      return;
    }

    const closeMyButton = event.target.closest("[data-my-close]");
    if (closeMyButton) {
      closeMy();
      return;
    }

    const branchLink = event.target.closest("[data-book-branch]");
    if (branchLink) {
      event.preventDefault();
      showWizard();
      startWithBranch(branchLink.dataset.bookBranch);
      scrollToBookingTop();
      return;
    }

    const bookingLink = event.target.closest('a[href="#booking"]');
    if (bookingLink) {
      event.preventDefault();
      if (!success.hidden) resetWizard(true);
      scrollToBookingTop();
    }
  });

  window.addEventListener("storage", (event) => {
    if (!AB) return;
    if (event.key !== AB.STORE_KEY && event.key !== AB.MINE_KEY) return;
    updateMyBadge();
    if (myDialog && myDialog.open) renderMyBookings();
  });

  qsa("[data-booking-reset]", success).forEach((button) => {
    button.addEventListener("click", () => resetWizard(true));
  });

  resetWizard(true);
  updateMyBadge();
})();
