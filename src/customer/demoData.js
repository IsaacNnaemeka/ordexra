import headphones from "../assets/products/wireless-headphones.jpg";
import handbag from "../assets/products/leather-handbag.jpg";
import shoes from "../assets/products/running-shoes.jpg";
import watch from "../assets/products/smart-watch.jpg";
import jollof from "../assets/menu/jollof-rice.jpg";
import chicken from "../assets/menu/grilled-chicken.jpg";
import chapman from "../assets/menu/chapman.jpg";
import zobo from "../assets/menu/zobo.jpg";
import puffPuff from "../assets/menu/puff-puff.jpg";
import cafeImage from "../assets/hero/cafe-barista.jpg";
import hotelImage from "../assets/hero/hotel.jpg";
import retailImage from "../assets/hero/retail.jpg";
import restaurantImage from "../assets/hero/restaurant.jpg";

export const RESTAURANT_SEED_ORDERS = [
  {
    id: 1041,
    loc: "Table 5",
    items: ["2× Jollof rice", "1× Chapman"],
    station: "Kitchen",
    pay: "paid",
    method: "Paystack",
    status: "new",
    t: Date.now() - 2 * 60000,
    total: 7500,
  },
  {
    id: 1040,
    loc: "Counter",
    items: ["1× Zobo", "1× Puff puff"],
    station: "Bar",
    pay: "unpaid",
    method: "Cash",
    status: "preparing",
    t: Date.now() - 9 * 60000,
    total: 3200,
  },
  {
    id: 1039,
    loc: "Table 2",
    items: ["1× Grilled chicken", "1× Fries"],
    station: "Kitchen",
    pay: "paid",
    method: "Monnify",
    status: "ready",
    t: Date.now() - 14 * 60000,
    total: 6800,
  },
  {
    id: 1038,
    loc: "Table 8",
    items: ["3× Suya"],
    station: "Kitchen",
    pay: "paid",
    method: "Paystack",
    status: "done",
    t: Date.now() - 32 * 60000,
    total: 9000,
  },
];

export const RESTAURANT_SEED_ITEMS = [
  {
    id: 1,
    name: "Jollof rice",
    cat: "Meals",
    price: 2500,
    image: jollof,
    sold: false,
    addons: ["Extra chicken", "Plantain"],
  },
  {
    id: 2,
    name: "Grilled chicken",
    cat: "Meals",
    price: 4000,
    image: chicken,
    sold: false,
    addons: ["Pepper sauce"],
  },
  {
    id: 3,
    name: "Chapman",
    cat: "Drinks",
    price: 1500,
    image: chapman,
    sold: false,
    addons: [],
  },
  {
    id: 4,
    name: "Zobo",
    cat: "Drinks",
    price: 1000,
    image: zobo,
    sold: true,
    addons: [],
  },
  {
    id: 5,
    name: "Puff puff",
    cat: "Sides",
    price: 700,
    image: puffPuff,
    sold: false,
    addons: [],
  },
];

const QR_BUSINESS_DATA = {
  hotel: {
    name: "Azure Palm Hotel",
    initials: "AP",
    stations: ["Front desk", "Kitchen", "Housekeeping", "Concierge"],
    nav: [
      ["orders", "Live requests", "orders"],
      ["catalogue", "Services & food", "catalogue"],
      ["rooms", "Rooms", "team"],
      ["qr", "Room QR codes", "qr"],
      ["payments", "Payments", "payments"],
      ["reports", "Reports", "reports"],
      ["team", "Team", "team"],
      ["settings", "Settings", "settings"],
    ],
    orders: [
      { id: 3108, loc: "Room 204 QR", items: ["Fresh towels", "Room cleaning"], station: "Housekeeping", pay: "paid", method: "Included", status: "new", total: 0 },
      { id: 3107, loc: "Room 101 QR", items: ["1× Jollof rice", "1× Chapman"], station: "Kitchen", pay: "paid", method: "Paystack", status: "preparing", total: 7000 },
      { id: 3106, loc: "Room 305 QR", items: ["Airport pickup"], station: "Concierge", pay: "unpaid", method: "Room bill", status: "ready", total: 15000 },
      { id: 3105, loc: "Poolside QR", items: ["2× Zobo"], station: "Kitchen", pay: "paid", method: "Card", status: "done", total: 3000 },
    ],
    items: [
      ["Jollof rice", "Food", 4500, jollof],
      ["Grilled chicken", "Food", 6500, chicken],
      ["Chapman", "Drinks", 2500, chapman],
      ["Zobo", "Drinks", 1500, zobo],
      ["Laundry service", "Hotel service", 5000, null],
      ["Airport pickup", "Hotel service", 15000, null],
    ],
    codes: ["Room 101", "Room 204", "Room 305", "Reception", "Poolside"],
  },
  retail: {
    name: "Mode & Co.",
    initials: "MC",
    stations: ["Online", "Shop floor", "Packing", "Dispatch"],
    nav: [
      ["orders", "Live orders", "orders"],
      ["catalogue", "Products", "catalogue"],
      ["inventory", "Inventory", "reports"],
      ["qr", "Shop QR codes", "qr"],
      ["payments", "Payments", "payments"],
      ["reports", "Reports", "reports"],
      ["team", "Team", "team"],
      ["settings", "Settings", "settings"],
    ],
    orders: [
      { id: 2048, loc: "Website QR", items: ["1× AirBeat Headphones", "1× Pulse Watch"], station: "Packing", pay: "paid", method: "Paystack", status: "new", total: 103500 },
      { id: 2047, loc: "Shoes shelf QR", items: ["1× Trailform Runners"], station: "Shop floor", pay: "unpaid", method: "Pay in store", status: "preparing", total: 39500 },
      { id: 2046, loc: "Instagram QR", items: ["1× Sienna Leather Bag"], station: "Dispatch", pay: "paid", method: "Monnify", status: "ready", total: 62000 },
      { id: 2045, loc: "Counter QR", items: ["1× Pulse Watch"], station: "Shop floor", pay: "paid", method: "POS", status: "done", total: 55000 },
    ],
    items: [
      ["AirBeat Pro Headphones", "Electronics", 48500, headphones, 18],
      ["Sienna Leather Bag", "Accessories", 62000, handbag, 4],
      ["Trailform Runners", "Footwear", 39500, shoes, 27],
      ["Pulse Mini Watch", "Electronics", 55000, watch, 2],
    ],
    codes: ["Main store", "Checkout counter", "Headphones shelf", "Footwear display", "Instagram shop"],
  },
};

const fromDashboardItems = (items) =>
  items.map(([name, cat, price, image, stock], index) => ({
    id: index + 1,
    name,
    cat,
    price,
    image,
    stock,
    sold: false,
    addons: [],
  }));

export const DASHBOARD_SEEDS = {
  "mama-put-kitchen": {
    slug: "mama-put-kitchen",
    type: "restaurant",
    name: "Mama Put Kitchen",
    initials: "MP",
    accent: "#e8532b",
    isOpen: true,
    stations: ["Kitchen", "Bar", "Counter"],
    catalogue: RESTAURANT_SEED_ITEMS,
    orders: RESTAURANT_SEED_ORDERS,
    codes: [
      { id: 1, label: "Table 1" },
      { id: 2, label: "Table 5" },
      { id: 3, label: "Counter" },
    ],
  },
  "azure-palm-hotel": {
    slug: "azure-palm-hotel",
    type: "hotel",
    name: QR_BUSINESS_DATA.hotel.name,
    initials: QR_BUSINESS_DATA.hotel.initials,
    accent: "#2271b1",
    isOpen: true,
    stations: QR_BUSINESS_DATA.hotel.stations,
    catalogue: fromDashboardItems(QR_BUSINESS_DATA.hotel.items),
    orders: QR_BUSINESS_DATA.hotel.orders,
    codes: QR_BUSINESS_DATA.hotel.codes.map((label, index) => ({ id: index + 1, label })),
    services: [
      { id: "room-service", title: "Room service", copy: "Food and drinks delivered to your room.", station: "Kitchen" },
      { id: "housekeeping", title: "Housekeeping", copy: "Request cleaning or fresh towels.", station: "Housekeeping", options: ["Room cleaning", "Fresh towels"] },
      { id: "laundry", title: "Laundry", copy: "Ask about laundry service.", station: "Housekeeping", options: ["Wash and fold", "Dry cleaning"] },
      { id: "item-request", title: "Request an item", copy: "Towels, toiletries, water and more.", station: "Front desk", options: ["Towels", "Toiletries", "Water"] },
      { id: "facilities", title: "Spa, gym & pool", copy: "Ask the front desk about opening hours and availability.", station: "Front desk", options: ["Ask about spa, gym or pool"] },
      { id: "late-checkout", title: "Late checkout", copy: "Send a late checkout request.", station: "Front desk", options: ["Request late checkout"] },
      { id: "front-desk", title: "Front desk", copy: "Contact the front desk with a request.", station: "Front desk", options: ["Speak to the front desk"] },
    ],
  },
  "mode-and-co": {
    slug: "mode-and-co",
    type: "retail",
    name: QR_BUSINESS_DATA.retail.name,
    initials: QR_BUSINESS_DATA.retail.initials,
    accent: "#6a4bc3",
    isOpen: true,
    stations: QR_BUSINESS_DATA.retail.stations,
    catalogue: fromDashboardItems(QR_BUSINESS_DATA.retail.items),
    orders: QR_BUSINESS_DATA.retail.orders,
    codes: QR_BUSINESS_DATA.retail.codes.map((label, index) => ({ id: index + 1, label })),
  },
  "june-hair-studio": {
    slug: "june-hair-studio",
    type: "service",
    name: "June Hair Studio",
    initials: "JH",
    accent: "#6a4bc3",
    isOpen: true,
    stations: ["Counter"],
    catalogue: fromDashboardItems(QR_BUSINESS_DATA.retail.items),
    orders: [],
    codes: [{ id: 1, label: "Front desk" }],
    services: [
      { id: "styling-consultation", name: "Styling consultation", duration: "30 minutes", price: null },
      { id: "braiding-appointment", name: "Braiding appointment", duration: "By appointment", price: null },
      { id: "colour-consultation", name: "Colour consultation", duration: "By appointment", price: null },
    ],
  },
};

export const QR_DASHBOARD_DATA = QR_BUSINESS_DATA;
