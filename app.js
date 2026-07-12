const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_INDEX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const DAY_LABELS = {
  sun: { short: "日", full: "日曜日", en: "SUN" },
  mon: { short: "月", full: "月曜日", en: "MON" },
  tue: { short: "火", full: "火曜日", en: "TUE" },
  wed: { short: "水", full: "水曜日", en: "WED" },
  thu: { short: "木", full: "木曜日", en: "THU" },
  fri: { short: "金", full: "金曜日", en: "FRI" },
  sat: { short: "土", full: "土曜日", en: "SAT" }
};

const todayKey = getTokyoDayKey();
const DISPLAY_DAYS = [...DAY_KEYS.slice(DAY_INDEX[todayKey]), ...DAY_KEYS.slice(0, DAY_INDEX[todayKey])];

const dayFilter = document.getElementById("day-filter");
const openOnly = document.getElementById("open-only");
const dayTitle = document.getElementById("day-title");
const summary = document.getElementById("summary");
const shopList = document.getElementById("shop-list");
const template = document.getElementById("shop-card-template");
const shopCount = document.getElementById("shop-count");
const updatedAt = document.getElementById("updated-at");

const todayIso = getTokyoIsoDate();
const upcomingDates = Object.fromEntries(DISPLAY_DAYS.map((day) => [day, getUpcomingDateIso(day)]));
let selectedDay = todayKey;
let shops = [];

init();

async function init() {
  buildDayButtons();
  openOnly.addEventListener("change", render);

  try {
    const response = await fetch("data/shops.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    shops = Array.isArray(data.shops) ? data.shops : [];
    updateMeta(data.meta, shops.length);
    render();
  } catch (error) {
    console.error("パン屋情報の読み込みに失敗しました", error);
    renderError();
  }
}

function buildDayButtons() {
  const fragment = document.createDocumentFragment();

  DISPLAY_DAYS.forEach((day) => {
    const button = document.createElement("button");
    const subLabel = document.createElement("span");

    button.type = "button";
    button.className = "day-tab";
    button.dataset.day = day;
    button.setAttribute("aria-pressed", String(day === selectedDay));
    button.setAttribute("aria-label", `${day === todayKey ? "今日・" : ""}${DAY_LABELS[day].full}（${formatMonthDay(upcomingDates[day])}）`);
    button.append(document.createTextNode(DAY_LABELS[day].short));

    subLabel.textContent = day === todayKey ? "今日" : formatMonthDay(upcomingDates[day]);
    button.appendChild(subLabel);

    button.addEventListener("click", () => {
      selectedDay = day;
      dayFilter.querySelectorAll(".day-tab").forEach((dayButton) => {
        dayButton.setAttribute("aria-pressed", String(dayButton.dataset.day === selectedDay));
      });
      render();
    });

    fragment.appendChild(button);
  });

  dayFilter.replaceChildren(fragment);
}

function updateMeta(meta = {}, count) {
  shopCount.textContent = String(count);
  updatedAt.textContent = meta.updatedAt ? meta.updatedAt.replaceAll("-", ".") : "随時";
}

function render() {
  const statuses = shops.map((shop) => ({
    shop,
    status: getStatus(shop, selectedDay, upcomingDates[selectedDay])
  }));
  const visibleShops = statuses
    .filter(({ status }) => !openOnly.checked || status.type !== "closed")
    .sort((a, b) => {
      const statusOrder = { open: 0, irregular: 1, closed: 2 };
      return statusOrder[a.status.type] - statusOrder[b.status.type] || a.shop.order - b.shop.order;
    });

  dayTitle.textContent = `${selectedDay === todayKey ? "今日" : formatJapaneseMonthDay(upcomingDates[selectedDay])}・${DAY_LABELS[selectedDay].full}のパン屋`;
  renderSummary(statuses);
  shopList.replaceChildren();
  shopList.setAttribute("aria-busy", "false");

  if (!visibleShops.length) {
    const empty = document.createElement("div");
    const message = document.createElement("p");
    empty.className = "empty-card";
    message.textContent = `${DAY_LABELS[selectedDay].full}に営業予定のパン屋は見つかりませんでした。休みの店も表示すると、週間情報を確認できます。`;
    empty.appendChild(message);
    shopList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  visibleShops.forEach(({ shop, status }) => fragment.appendChild(createShopCard(shop, status)));
  shopList.appendChild(fragment);
}

function renderSummary(statuses) {
  const counts = statuses.reduce(
    (result, { status }) => {
      result[status.type] += 1;
      return result;
    },
    { open: 0, irregular: 0, closed: 0 }
  );

  const lead = document.createElement("p");
  const count = document.createElement("strong");
  const breakdown = document.createElement("ul");

  lead.className = "summary__lead";
  count.textContent = String(counts.open);
  lead.append(count, document.createTextNode("軒が営業予定"));

  breakdown.className = "summary__breakdown";
  breakdown.append(
    createBreakdownItem("営業", counts.open, "is-open"),
    createBreakdownItem("要確認", counts.irregular, "is-irregular"),
    createBreakdownItem("休み", counts.closed, "is-closed")
  );

  summary.replaceChildren(lead, breakdown);
}

function createBreakdownItem(label, count, className) {
  const item = document.createElement("li");
  const dot = document.createElement("span");
  dot.className = className;
  item.append(dot, document.createTextNode(`${label} ${count}`));
  return item;
}

function createShopCard(shop, status) {
  const node = template.content.cloneNode(true);
  const article = node.querySelector(".shop-card");
  const notice = node.querySelector(".shop-notice");

  article.dataset.shopId = shop.id;
  node.querySelector(".shop-number").textContent = `No. ${String(shop.order).padStart(2, "0")}`;
  node.querySelector(".shop-route").textContent = shop.routeHint;
  node.querySelector(".shop-name").textContent = shop.name;
  node.querySelector(".shop-hours").textContent = status.label;
  node.querySelector(".shop-description").textContent = shop.description;
  node.querySelector(".shop-address").textContent = shop.address;
  node.querySelector(".shop-source").textContent = `${formatJapaneseDate(shop.verifiedAt)}確認 · ${shop.sourceNote}`;

  const badge = node.querySelector(".status-badge");
  badge.textContent = status.badge;
  badge.classList.add(`status-${status.type}`);

  const features = node.querySelector(".shop-features");
  (shop.features ?? []).forEach((feature) => {
    const item = document.createElement("li");
    item.textContent = feature;
    features.appendChild(item);
  });

  if (shop.notice) {
    notice.textContent = shop.notice;
    notice.hidden = false;
  } else {
    notice.remove();
  }

  const linkWrap = node.querySelector(".shop-links");
  (shop.links ?? []).forEach((linkData) => {
    if (!linkData.href) return;
    const link = document.createElement("a");
    link.className = `shop-link shop-link--${linkData.kind ?? "source"}`;
    link.href = linkData.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = linkData.label;
    link.setAttribute("aria-label", `${shop.name}の${linkData.label}（新しいタブで開く）`);
    linkWrap.appendChild(link);
  });

  const weekly = node.querySelector(".weekly-hours");
  DISPLAY_DAYS.forEach((day) => {
    const row = document.createElement("div");
    const dayName = document.createElement("span");
    const hours = document.createElement("span");

    row.className = "day-row";
    if (day === selectedDay) row.classList.add("is-selected");
    dayName.textContent = `${DAY_LABELS[day].full} ${formatMonthDay(upcomingDates[day])}`;

    const dayStatus = getStatus(shop, day, upcomingDates[day]);
    hours.textContent = dayStatus.type === "open" ? dayStatus.hours : dayStatus.type === "irregular" ? "要確認" : dayStatus.shortLabel;
    row.append(dayName, hours);
    weekly.appendChild(row);
  });

  return node;
}

function getStatus(shop, day, dateIso) {
  const temporaryClosure = getTemporaryClosure(shop, dateIso);
  if (temporaryClosure) {
    return {
      type: "closed",
      badge: "臨時休業",
      label: temporaryClosure.label,
      shortLabel: "臨時休業"
    };
  }

  const value = getScheduleValue(shop, day, dateIso);
  if (!value) {
    return { type: "closed", badge: "お休み", label: "この日は定休日です", shortLabel: "定休日" };
  }

  if (typeof value === "string" && value.toLowerCase() === "irregular") {
    return {
      type: "irregular",
      badge: "要確認",
      label: "営業日が変動します。公式情報をご確認ください",
      shortLabel: "要確認"
    };
  }

  return {
    type: "open",
    badge: "営業予定",
    label: `営業時間 ${value}`,
    shortLabel: String(value),
    hours: String(value)
  };
}

function getScheduleValue(shop, day, dateIso) {
  const seasonalSchedule = (shop.seasonalSchedules ?? []).find(
    ({ from, to }) => dateIso >= from && dateIso <= to
  );

  if (seasonalSchedule && Object.prototype.hasOwnProperty.call(seasonalSchedule.schedule, day)) {
    return seasonalSchedule.schedule[day];
  }

  return shop.schedule?.[day] ?? null;
}

function getTemporaryClosure(shop, dateIso) {
  return (shop.temporaryClosures ?? []).find(({ from, to }) => dateIso >= from && dateIso <= to) ?? null;
}

function getTokyoDayKey() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "Asia/Tokyo"
  })
    .format(new Date())
    .toLowerCase();
}

function getTokyoIsoDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Tokyo"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getUpcomingDateIso(day) {
  const delta = (DAY_INDEX[day] - DAY_INDEX[todayKey] + 7) % 7;
  const [year, month, date] = todayIso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function formatMonthDay(value) {
  const [, month, day] = value.split("-").map(Number);
  return `${month}/${day}`;
}

function formatJapaneseMonthDay(value) {
  const [, month, day] = value.split("-").map(Number);
  return `${month}月${day}日`;
}

function formatJapaneseDate(value) {
  if (!value) return "日付未確認";
  const [year, month, day] = value.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}

function renderError() {
  const errorCard = document.createElement("div");
  const message = document.createElement("p");
  const title = document.createElement("strong");

  errorCard.className = "error-card";
  title.textContent = "パン屋情報を読み込めませんでした";
  message.append(title, document.createTextNode("時間をおいてページを再読み込みしてください。"));
  shopList.replaceChildren(errorCard);
  errorCard.appendChild(message);
  shopList.setAttribute("aria-busy", "false");
  dayTitle.textContent = "パン屋情報";
  summary.replaceChildren();
}
