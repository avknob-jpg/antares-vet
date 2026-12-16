/* «Антарес» — общие данные и механика онлайн-записи.
   Файл подключается и на сайте, и в кабинете администратора: так филиалы,
   врачи, окна и статусы не расходятся между двумя продуктами.

   Важно: врачи, дни приёма и занятость окон — демонстрационные.
   Телефоны, адреса, график филиалов и цены — из карточек 2ГИС. */
(function (global) {
  "use strict";

  const BRANCHES = [
    {
      id: "tyulenina",
      name: "Тюленина, 14",
      fullAddress: "улица Тюленина, 14",
      addressLabel: "улица Тюленина, 14",
      addressExtra: "Калининский район · Родники ж/м · 1 этаж",
      postcode: "630061",
      latitude: 55.1094,
      longitude: 82.945028,
      hours: "Круглосуточно, без выходных",
      hoursShort: "24/7",
      onlineHours: { open: 9, close: 21 },
      phone: "+7 (383) 249-77-40",
      phoneHref: "tel:+73832497740",
      mobile: "+7 962 829-77-40",
      mobileHref: "tel:+79628297740",
      email: "antares-vet@mail.ru",
      telegram: "https://t.me/antares_vet",
      telegramLabel: "@antares_vet",
      whatsapp: "https://wa.me/79529229514",
      max: "https://max.ru/u/f9LHodD0cOJp0b5OI3EaeWkgr-Yl7H4KG-sW94QWKnCAKt7r8ykcvkE1yWY",
      rating: "4,9",
      ratings: "667",
      reviews: "447",
      gis: "https://2gis.ru/novosibirsk/firm/141265771685117",
      reviewsUrl: "https://2gis.ru/novosibirsk/firm/141265771685117/tab/reviews",
      pricesUrl: "https://2gis.ru/novosibirsk/firm/141265771685117/tab/prices",
      route: "https://2gis.ru/novosibirsk/directions/points/%7C82.945028%2C55.1094%3B141265771685117",
      map: "assets/map-tyulenina.webp",
      mapAlt: "Карта: Новосибирск, улица Тюленина, 14",
      badge: "24/7",
      badgeLabel: "Главный филиал",
      equipment: ["ultrasound"],
      services: [
        "Терапия",
        "Хирургия",
        "УЗИ",
        "Лаборатория",
        "Стационар",
        "Вакцинация",
        "Экзотические пациенты",
        "Зоотовары и ветаптека"
      ],
      note: "Плановые приёмы онлайн — с 09:00 до 21:00. Экстренная помощь — круглосуточно.",
      summary: "Большой круглосуточный центр: терапия, хирургия, УЗИ, лаборатория и стационар."
    },
    {
      id: "usa",
      name: "Виктора Уса, 1/2",
      fullAddress: "улица Виктора Уса, 1/2",
      addressLabel: "улица Виктора Уса, 1/2",
      addressExtra: "Кировский район · Затулинский ж/м · ЖК «Акатуйский»",
      postcode: "630088",
      latitude: 54.941236,
      longitude: 82.886393,
      hours: "Ежедневно, 09:00–21:00",
      hoursShort: "09:00–21:00",
      onlineHours: { open: 9, close: 21 },
      phone: "+7 (383) 255-77-40",
      phoneHref: "tel:+73832557740",
      mobile: "",
      mobileHref: "",
      email: "antares-vet@mail.ru",
      telegram: "",
      telegramLabel: "",
      whatsapp: "",
      max: "https://max.ru/u/f9LHodD0cOIYG-XzKFhziacMx9eULgWl4f45hP3dA-PE0XFdT9hCu1qtpyg",
      rating: "4,7",
      ratings: "34",
      reviews: "22",
      gis: "https://2gis.ru/novosibirsk/firm/70000001112679709",
      reviewsUrl: "https://2gis.ru/novosibirsk/firm/70000001112679709/tab/reviews",
      pricesUrl: "https://2gis.ru/novosibirsk/firm/70000001112679709/tab/prices",
      route: "https://2gis.ru/novosibirsk/directions/points/%7C82.886393%2C54.941236%3B70000001112679709",
      map: "assets/map-usa.webp",
      mapAlt: "Карта: Новосибирск, улица Виктора Уса, 1/2",
      badge: "09:00–21:00",
      badgeLabel: "Филиал в Затулинском",
      equipment: ["ultrasound"],
      services: [
        "Терапия",
        "УЗИ",
        "Вакцинация",
        "Кастрация и стерилизация",
        "Стрижка когтей",
        "Зоотовары и ветаптека"
      ],
      note: "Плановые приёмы — ежедневно с 09:00 до 21:00. Круглосуточно работает только филиал на Тюленина, 14.",
      summary: "Филиал в Затулинском: плановый приём, УЗИ, вакцинация и зоотовары."
    }
  ];

  /* Полный список направлений из задачи. Активность вычисляется по врачам:
     если для направления нет врача в выбранном филиале (или он не ведёт
     выбранную услугу), кнопка гаснет и не даёт выбрать. */
  const SPECIALTIES = [
    { id: "surgeon", label: "Хирург" },
    { id: "orthopedist", label: "Хирург-ортопед" },
    { id: "dermatologist", label: "Дерматолог" },
    { id: "therapist", label: "Терапевт" },
    { id: "visual", label: "Визуальная диагностика", equipment: "ultrasound" },
    { id: "ultrasound", label: "УЗИ", equipment: "ultrasound" },
    { id: "xray", label: "Рентген", equipment: "xray" },
    { id: "ophthalmologist", label: "Офтальмолог" },
    { id: "dentist", label: "Стоматолог" },
    { id: "cardiologist", label: "Кардиолог" },
    { id: "oncologist", label: "Онколог" }
  ];

  /* Дни — по Date.getDay(): 0 вс, 1 пн … 6 сб.
     Врачи, их дни и распределение по филиалам — демо-расписание. */
  const DOCTORS = [
    {
      id: "cherapeva",
      name: "Лидия Черанева",
      role: "основатель, главный врач",
      specialties: ["therapist", "surgeon"],
      branches: { tyulenina: [1, 2, 3, 4, 5, 6] },
      note: "Терапия, хирургия, нефрология"
    },
    {
      id: "dugushkina",
      name: "Мария Дугушкина",
      role: "хирург",
      specialties: ["surgeon"],
      branches: { tyulenina: [1, 3, 5], usa: [2, 4, 6] },
      note: "Хирургия"
    },
    {
      id: "pilipenko",
      name: "Диана Пилипенко",
      role: "врач общей практики",
      specialties: ["therapist", "surgeon", "ultrasound", "visual"],
      branches: { tyulenina: [0, 2, 4, 6], usa: [0, 1, 3, 5] },
      note: "УЗИ-диагностика, терапия, экзотические пациенты"
    }
  ];

  /* Цены — из карточек 2ГИС. Где цены нет, честно пишем «по запросу». */
  const SERVICES = [
    {
      id: "primary",
      name: "Первичный приём",
      price: "1 400 ₽",
      specialties: ["therapist", "surgeon"],
      note: "Осмотр, назначение лечения и план обследования"
    },
    {
      id: "repeat",
      name: "Повторный приём",
      price: "по запросу",
      specialties: ["therapist", "surgeon"],
      note: "Контроль после лечения"
    },
    {
      id: "ultrasound",
      name: "УЗИ",
      price: "по запросу",
      specialties: ["ultrasound", "visual"],
      note: "Диагностика внутренних органов"
    },
    {
      id: "vaccination",
      name: "Вакцинация",
      price: "от 1 918 ₽",
      specialties: ["therapist"],
      note: "Кошки и собаки"
    },
    {
      id: "castration",
      name: "Кастрация кота",
      price: "3 500 ₽",
      specialties: ["surgeon"],
      note: "Операция"
    },
    {
      id: "sterilization",
      name: "Стерилизация кошки",
      price: "7 000 ₽",
      specialties: ["surgeon"],
      note: "Операция"
    },
    {
      id: "nails",
      name: "Стрижка когтей",
      price: "от 450 ₽",
      specialties: ["therapist", "surgeon"],
      note: "Процедура"
    },
    {
      id: "other",
      name: "Другое / нужна консультация",
      price: "по запросу",
      specialties: ["therapist", "surgeon", "ultrasound", "visual"],
      note: "Опишите задачу в комментарии"
    }
  ];

  const STORE_KEY = "antares_requests_v2";
  const MINE_KEY = "antares_my_bookings_v1";
  const PROFILE_KEY = "antares_profile_v1";

  const ACTIVE_STATUSES = ["new", "confirmed", "proposed", "moved"];

  const STATUS_LABELS = {
    new: "Ждёт подтверждения",
    confirmed: "Подтверждена",
    proposed: "Нужно ваше решение",
    moved: "Перенесена",
    done: "Приём состоялся",
    declined: "Отклонена"
  };

  const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  const WEEKDAYS_LONG = [
    "воскресенье",
    "понедельник",
    "вторник",
    "среда",
    "четверг",
    "пятница",
    "суббота"
  ];
  const MONTHS = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря"
  ];
  const MONTHS_SHORT = [
    "янв",
    "фев",
    "мар",
    "апр",
    "мая",
    "июн",
    "июл",
    "авг",
    "сен",
    "окт",
    "ноя",
    "дек"
  ];

  const pad2 = (n) => String(n).padStart(2, "0");

  function localISO(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
  }

  function parseISO(value) {
    const parts = String(value).split("-").map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function addDays(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  }

  function dayDate(offset) {
    return addDays(startOfToday(), offset);
  }

  function fmtDay(date) {
    return WEEKDAYS[date.getDay()] + ", " + date.getDate() + " " + MONTHS[date.getMonth()];
  }

  function fmtLong(date) {
    return WEEKDAYS_LONG[date.getDay()] + ", " + date.getDate() + " " + MONTHS[date.getMonth()];
  }

  function fmtShort(date) {
    return WEEKDAYS[date.getDay()] + " " + date.getDate() + " " + MONTHS_SHORT[date.getMonth()];
  }

  function fmtShortISO(value) {
    return fmtShort(parseISO(value));
  }

  function timeToMinutes(time) {
    const parts = String(time).split(":").map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function branchById(id) {
    return BRANCHES.find((branch) => branch.id === id) || null;
  }

  function doctorById(id) {
    return DOCTORS.find((doctor) => doctor.id === id) || null;
  }

  function serviceById(id) {
    return SERVICES.find((service) => service.id === id) || null;
  }

  function specialtyById(id) {
    return SPECIALTIES.find((specialty) => specialty.id === id) || null;
  }

  function doctorName(doctor) {
    return doctor ? doctor.name : "";
  }

  function doctorTitle(doctor) {
    if (!doctor) return "";
    return doctor.name + " · " + doctor.role;
  }

  function doctorInitials(doctor) {
    if (!doctor) return "";
    return doctor.name
      .split(" ")
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("");
  }

  function doctorWorksAt(doctor, branchId) {
    return Boolean(doctor && doctor.branches && doctor.branches[branchId]);
  }

  function doctorWorksOn(doctor, branchId, date) {
    if (!doctorWorksAt(doctor, branchId)) return false;
    return doctor.branches[branchId].indexOf(date.getDay()) !== -1;
  }

  function serviceSupportsDoctor(service, doctor) {
    if (!service || !doctor) return false;
    return service.specialties.some((id) => doctor.specialties.indexOf(id) !== -1);
  }

  function doctorsFor(branchId, serviceId) {
    const service = serviceById(serviceId);
    if (!service) return [];
    return DOCTORS.filter(
      (doctor) => doctorWorksAt(doctor, branchId) && serviceSupportsDoctor(service, doctor)
    );
  }

  function specialtiesFor(branchId, serviceId) {
    const service = serviceById(serviceId);
    if (!service) return [];
    const active = new Set();
    doctorsFor(branchId, serviceId).forEach((doctor) => {
      doctor.specialties.forEach((id) => {
        if (service.specialties.indexOf(id) !== -1) active.add(id);
      });
    });
    return SPECIALTIES.filter((specialty) => active.has(specialty.id));
  }

  function serviceAvailable(branchId, serviceId) {
    return doctorsFor(branchId, serviceId).length > 0;
  }

  /* Направление доступно, только если в филиале есть врач этой
     специализации и нужное оборудование (если оно отмечено). */
  function specialtyAvailable(branchId, specialtyId) {
    const branch = branchById(branchId);
    const specialty = specialtyById(specialtyId);
    if (!branch || !specialty) return false;
    if (specialty.equipment && (branch.equipment || []).indexOf(specialty.equipment) === -1) {
      return false;
    }
    return DOCTORS.some(
      (doctor) =>
        doctorWorksAt(doctor, branchId) && doctor.specialties.indexOf(specialtyId) !== -1
    );
  }

  function baseSlots() {
    const slots = [];
    for (let minutes = 9 * 60; minutes <= 20 * 60 + 30; minutes += 30) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      slots.push(pad2(hours) + ":" + pad2(mins));
    }
    return slots;
  }

  const BASE_SLOTS = baseSlots();

  /* Стабильная «чужая» занятость: демонстрация расписания.
     Реальная занятость — заявки из хранилища. */
  function demoBusy(doctorId, branchId, dateISO, time) {
    const text = doctorId + "|" + branchId + "|" + dateISO + "|" + time;
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) % 1009;
    }
    return hash % 100 < 24;
  }

  function slotPassed(date, time) {
    const [hours, minutes] = String(time).split(":").map(Number);
    const slot = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      hours || 0,
      minutes || 0
    );
    return slot.getTime() < Date.now() + 60 * 60 * 1000;
  }

  function readRequests() {
    try {
      const raw = global.localStorage.getItem(STORE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function writeRequests(list) {
    try {
      global.localStorage.setItem(STORE_KEY, JSON.stringify(list));
      return true;
    } catch (error) {
      return false;
    }
  }

  function activeHolds(record) {
    return ACTIVE_STATUSES.indexOf(record.status) !== -1;
  }

  /* Заявка держит своё окно, а в статусе proposed — ещё и предложенное,
     чтобы его нельзя было занять до ответа клиента. */
  function heldSlots(record) {
    const slots = [];
    if (!activeHolds(record)) return slots;
    if (record.dateISO && record.time) {
      slots.push({ doctorId: record.doctorId, dateISO: record.dateISO, time: record.time });
    }
    if (record.status === "proposed" && record.proposal) {
      slots.push({
        doctorId: record.doctorId,
        dateISO: record.proposal.dateISO,
        time: record.proposal.time
      });
    }
    return slots;
  }

  function slotHeldBy(doctorId, dateISO, time, exceptId) {
    return readRequests().find(
      (record) =>
        record.id !== exceptId &&
        heldSlots(record).some(
          (slot) => slot.doctorId === doctorId && slot.dateISO === dateISO && slot.time === time
        )
    );
  }

  function freeSlots(branchId, doctorId, date, exceptId) {
    const dateISO = localISO(date);
    const requests = readRequests();
    return BASE_SLOTS.filter(
      (time) =>
        !slotPassed(date, time) &&
        !demoBusy(doctorId, branchId, dateISO, time) &&
        !requests.some(
          (record) =>
            record.id !== exceptId &&
            heldSlots(record).some(
              (slot) =>
                slot.doctorId === doctorId &&
                slot.dateISO === dateISO &&
                slot.time === time
            )
        )
    );
  }

  function myIds() {
    try {
      const raw = global.localStorage.getItem(MINE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function rememberMine(id) {
    try {
      const ids = myIds();
      if (ids.indexOf(id) === -1) ids.unshift(id);
      global.localStorage.setItem(MINE_KEY, JSON.stringify(ids.slice(0, 50)));
    } catch (error) {
      /* приватный режим — не сохраняем */
    }
  }

  function forgetMine(id) {
    try {
      global.localStorage.setItem(
        MINE_KEY,
        JSON.stringify(myIds().filter((value) => value !== id))
      );
    } catch (error) {
      /* ignore */
    }
  }

  function myRecords() {
    const ids = myIds();
    return readRequests().filter((record) => ids.indexOf(record.id) !== -1);
  }

  function makeId() {
    const now = new Date();
    const stamp =
      String(now.getFullYear()).slice(-2) +
      pad2(now.getMonth() + 1) +
      pad2(now.getDate());
    let tail = "";
    for (let i = 0; i < 4; i += 1) tail += Math.floor(Math.random() * 10);
    return "AN-" + stamp + "-" + tail;
  }

  function makeHistory(action, note) {
    return { at: Date.now(), action: action, note: note || "" };
  }

  function addRequest(record) {
    const list = readRequests();
    list.unshift(record);
    const ok = writeRequests(list.slice(0, 300));
    if (ok) rememberMine(record.id);
    return ok;
  }

  function updateRequest(id, patch, action, note) {
    const list = readRequests();
    const record = list.find((item) => item.id === id);
    if (!record) return null;
    Object.assign(record, patch);
    record.updatedAt = Date.now();
    if (action || note) {
      record.history = Array.isArray(record.history) ? record.history : [];
      record.history.push(makeHistory(action || "update", note || ""));
    }
    writeRequests(list);
    return record;
  }

  function removeRequest(id) {
    writeRequests(readRequests().filter((record) => record.id !== id));
    forgetMine(id);
  }

  function statusLabel(record) {
    if (record && record.status === "declined" && record.reason === "reschedule") {
      return "Нужно выбрать новое время";
    }
    if (record && record.status === "declined" && record.reason === "client_cancelled") {
      return "Отменена клиентом";
    }
    if (record && record.status === "declined" && record.reason === "admin_cancelled") {
      return "Отменена администратором";
    }
    return (record && STATUS_LABELS[record.status]) || STATUS_LABELS.new;
  }

  function loadProfile() {
    try {
      return JSON.parse(global.localStorage.getItem(PROFILE_KEY) || "{}") || {};
    } catch (error) {
      return {};
    }
  }

  function saveProfile(profile) {
    try {
      global.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile || {}));
    } catch (error) {
      /* ignore */
    }
  }

  global.AntaresBooking = {
    BRANCHES: BRANCHES,
    SPECIALTIES: SPECIALTIES,
    DOCTORS: DOCTORS,
    SERVICES: SERVICES,
    STORE_KEY: STORE_KEY,
    MINE_KEY: MINE_KEY,
    PROFILE_KEY: PROFILE_KEY,
    STATUS_LABELS: STATUS_LABELS,
    WEEKDAYS: WEEKDAYS,
    WEEKDAYS_LONG: WEEKDAYS_LONG,
    MONTHS: MONTHS,
    MONTHS_SHORT: MONTHS_SHORT,
    BASE_SLOTS: BASE_SLOTS,
    pad2: pad2,
    localISO: localISO,
    parseISO: parseISO,
    startOfToday: startOfToday,
    addDays: addDays,
    dayDate: dayDate,
    fmtDay: fmtDay,
    fmtLong: fmtLong,
    fmtShort: fmtShort,
    fmtShortISO: fmtShortISO,
    timeToMinutes: timeToMinutes,
    branchById: branchById,
    doctorById: doctorById,
    serviceById: serviceById,
    specialtyById: specialtyById,
    doctorName: doctorName,
    doctorTitle: doctorTitle,
    doctorInitials: doctorInitials,
    doctorWorksAt: doctorWorksAt,
    doctorWorksOn: doctorWorksOn,
    serviceSupportsDoctor: serviceSupportsDoctor,
    doctorsFor: doctorsFor,
    specialtiesFor: specialtiesFor,
    serviceAvailable: serviceAvailable,
    specialtyAvailable: specialtyAvailable,
    demoBusy: demoBusy,
    slotPassed: slotPassed,
    readRequests: readRequests,
    writeRequests: writeRequests,
    activeHolds: activeHolds,
    heldSlots: heldSlots,
    slotHeldBy: slotHeldBy,
    freeSlots: freeSlots,
    myIds: myIds,
    rememberMine: rememberMine,
    forgetMine: forgetMine,
    myRecords: myRecords,
    makeId: makeId,
    makeHistory: makeHistory,
    addRequest: addRequest,
    updateRequest: updateRequest,
    removeRequest: removeRequest,
    statusLabel: statusLabel,
    loadProfile: loadProfile,
    saveProfile: saveProfile
  };
})(window);
