const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_LABELS = {
  sun: "日曜",
  mon: "月曜",
  tue: "火曜",
  wed: "水曜",
  thu: "木曜",
  fri: "金曜",
  sat: "土曜"
};

const dayFilter = document.getElementById("day-filter");
const openOnly = document.getElementById("open-only");
const dayTitle = document.getElementById("day-title");
const summary = document.getElementById("summary");
const shopList = document.getElementById("shop-list");
const template = document.getElementById("shop-card-template");

let shops = [];

init();

async function init() {
  buildDayOptions();
  const res = await fetch("data/shops.json");
  const data = await res.json();
  shops = data.shops ?? [];
  dayFilter.addEventListener("change", render);
  openOnly.addEventListener("change", render);
  render();
}

function buildDayOptions() {
  const todayKey = DAY_KEYS[new Date().getDay()];
  const labels = [
    { value: todayKey, text: `今日 (${DAY_LABELS[todayKey]})` },
    ...DAY_KEYS.filter((key) => key !== todayKey).map((key) => ({ value: key, text: DAY_LABELS[key] }))
  ];

  labels.forEach(({ value, text }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    dayFilter.appendChild(option);
  });
}

function render() {
  const selectedDay = dayFilter.value;
  const visibleShops = shops.filter((shop) => {
    const status = getStatus(shop, selectedDay);
    return openOnly.checked ? status.type !== "closed" : true;
  });

  dayTitle.textContent = `${DAY_LABELS[selectedDay]}の営業状況`;
  summary.textContent = `${visibleShops.length}件表示 / 営業 ${visibleShops.filter((shop) => getStatus(shop, selectedDay).type !== "closed").length}件`;
  shopList.innerHTML = "";

  if (!visibleShops.length) {
    shopList.innerHTML = '<div class="empty card">該当するパン屋がまだ入ってないみたい。<br />data/shops.json を足していけばOK。</div>';
    return;
  }

  visibleShops.forEach((shop) => {
    const node = template.content.cloneNode(true);
    const status = getStatus(shop, selectedDay);

    node.querySelector(".shop-name").textContent = shop.name;
    node.querySelector(".shop-area").textContent = shop.area || "エリア未設定";
    node.querySelector(".shop-hours").textContent = status.label;
    node.querySelector(".shop-note").textContent = shop.note || "";

    const badge = node.querySelector(".status-badge");
    badge.textContent = status.badge;
    badge.classList.add(`status-${status.type}`);

    const linkWrap = node.querySelector(".shop-links");
    if (shop.links) {
      Object.entries(shop.links).forEach(([label, href]) => {
        if (!href) return;
        const link = document.createElement("a");
        link.href = href;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.textContent = label;
        linkWrap.appendChild(link);
      });
    }

    const weekly = node.querySelector(".weekly-hours");
    DAY_KEYS.forEach((day) => {
      const row = document.createElement("div");
      row.className = "day-row";
      row.innerHTML = `<span>${DAY_LABELS[day]}</span><span>${formatDay(shop.schedule?.[day])}</span>`;
      weekly.appendChild(row);
    });

    shopList.appendChild(node);
  });
}

function getStatus(shop, day) {
  const value = shop.schedule?.[day];
  if (!value) return { type: "closed", badge: "休み", label: "この日は休み" };
  if (typeof value === "string") {
    if (value.toLowerCase() === "irregular") {
      return { type: "irregular", badge: "変動", label: "営業情報が変動。SNSか公式サイト確認" };
    }
    return { type: "open", badge: "営業", label: `営業時間: ${value}` };
  }
  return { type: "closed", badge: "休み", label: "この日は休み" };
}

function formatDay(value) {
  if (!value) return "休み";
  if (value.toLowerCase?.() === "irregular") return "変動";
  return value;
}
