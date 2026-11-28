import React, { Fragment, useEffect, useState } from "react";
import cafeHeroImage from "./assets/hero/cafe-barista.jpg";
import restaurantHeroImage from "./assets/hero/restaurant.jpg";
import hotelHeroImage from "./assets/hero/hotel.jpg";
import retailHeroImage from "./assets/hero/retail.jpg";
import entrepreneurHeroImage from "./assets/hero/entrepreneur-hero.png";
import cloudSkyHeroImage from "./assets/hero/cloud-sky-hero.png";
import handbagImage from "./assets/products/leather-handbag.jpg";
import headphonesImage from "./assets/products/wireless-headphones.jpg";
import Showcase from "./Showcase.jsx";

const BRAND = "ScanServe";
// Replace these example contact numbers with confirmed support numbers.
const SUPPORT_PHONE = "+234 800 000 0000";
const SUPPORT_WHATSAPP = "+234 800 000 0001";
const digits = (value) => value.replace(/[^\d+]/g, "");

const NAV = [
  { label: "Industries", href: "#industries" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const HERO_SLIDES = [
  {
    image: cafeHeroImage,
    category: "Cafés",
    name: "Sunday Coffee",
    alt: "Barista preparing coffee in a modern café",
  },
  {
    image: restaurantHeroImage,
    category: "Restaurants",
    name: "Pepper & Palm",
    alt: "Chef plating a meal in a welcoming restaurant",
  },
  {
    image: hotelHeroImage,
    category: "Hotels",
    name: "Azure Palm Hotel",
    alt: "Guest being welcomed at a boutique hotel reception",
  },
  {
    image: retailHeroImage,
    category: "Shops & retail",
    name: "Mode & Co.",
    alt: "Shop owner arranging products in a modern boutique",
  },
];

const VENUES = [
  "Restaurants",
  "Cafés",
  "Bars",
  "Bakeries",
  "Food courts",
  "Street-food vendors",
  "Shops",
  "Boutiques",
  "Supermarkets",
  "Pharmacies",
  "Market stalls",
  "Salons",
  "Barbershops",
  "Spas",
  "Laundries",
  "Car washes",
  "Mechanics",
  "Clinics",
  "Hotels",
  "Guest houses",
  "Event venues",
  "Schools and canteens",
  "Gyms",
  "Pickup and delivery stores",
];

const STEPS = [
  {
    title: "Customer scans",
    text: "One scan opens your business page in their phone browser. No app or account needed.",
  },
  {
    title: "They browse or choose",
    text: "Customers choose items or services, then order or make a request in seconds.",
  },
  {
    title: "They pay your business",
    text: "Customers pay you directly. Payments go to your business, not to us.",
  },
  {
    title: "You receive it. They track it.",
    text: "You receive each order or request. Customers can follow its status on their phone.",
  },
];

const FEATURES = [
  {
    id: "route",
    size: "wide",
    title: "Requests reach the right team",
    text: "Orders and requests get to the right person, team or department in your business.",
  },
  {
    id: "pay",
    size: "narrow",
    title: "Your payments go to you",
    text: "Customers pay your business directly. You own the page and the customer relationship.",
  },
  {
    id: "ai",
    size: "third",
    title: "Photo-to-page",
    text: "Snap a price list, catalogue or service list and turn it into a digital page.",
  },
  {
    id: "hotel",
    size: "third",
    title: "Bookings and services",
    text: "Let customers request a service, book an appointment or place an order.",
  },
  {
    id: "delivery",
    size: "third",
    title: "Your own pickup and delivery page",
    text: "Take pickup and delivery orders through your own page, not a marketplace.",
  },
];

const BILLING_PLANS = [
  {
    name: "Starter",
    description: "For businesses putting their page and QR code to work.",
    monthlyPrice: 35000,
    features: [
      "Your own QR-linked business page",
      "Product, service and offer listings",
      "Orders and customer requests",
      "Direct payments to your business",
      "Customers can track order or request status",
    ],
  },
  {
    name: "Growth",
    description: "For growing businesses serving more customers.",
    monthlyPrice: 70000,
    popular: true,
    features: [
      "Everything in Starter",
      "Photo-to-page for price lists and catalogues",
      "Share a page for products, services or offers",
      "Receive orders or service requests online",
      "Keep customers updated as requests progress",
    ],
  },
  {
    name: "Multi-Branch",
    description:
      "For businesses serving customers from more than one location.",
    monthlyPrice: 130000,
    features: [
      "Everything in Growth",
      "A QR-linked page for each business location",
      "Customers reach the right location from its QR code",
    ],
  },
];

const BILLING_CYCLES = [
  { id: "monthly", label: "Monthly", discount: 0 },
  { id: "quarterly", label: "Quarterly", discount: 0.1, badge: "−10%" },
  { id: "annual", label: "Annual", discount: 0.3, badge: "−30%" },
];

const FOOTER_COLS = [
  {
    title: "Product",
    links: [
      ["How it works", "#how"],
      ["Features", "#features"],
      ["FAQ", "#faq"],
      ["Pricing", "#pricing"],
    ],
  },
  {
    title: "For business owners",
    links: [
      ["Get started", "/signup"],
      ["Staff sign-in", "/staff"],
      ["Find a business", "/discover"],
      ["Online store only", "/online-store"],
    ],
  },
  {
    title: `${BRAND} for`,
    links: [
      ["Food and drink", "#"],
      ["Shops and retail", "#"],
      ["Salons and spas", "#"],
      ["Hotels and stays", "#"],
      ["Events and ticketing", "#"],
      ["Services and repairs", "#"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["User guide", "/guide"],
      ["Help centre", "/help"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Cookies", "/cookies"],
    ],
  },
];

const FAQ = [
  {
    q: "Do customers need to download an app or create an account?",
    a: "No. Scanning your QR code opens your business page in their phone browser.",
  },
  {
    q: "Can I use it if I sell products, not food?",
    a: "Yes. Your page can show products, services or offers so customers can order or make a request.",
  },
  {
    q: "Can customers request a service as well as place an order?",
    a: "Yes. Customers can request what your business offers and track its status on their phone.",
  },
  {
    q: "Who receives the payments?",
    a: "Payments go directly to your business. You own your page and customer relationship.",
  },
];

/* ---------- decorative QR pattern ---------- */
function FakeQR({ size = 21 }) {
  const cells = [];
  let seed = 11;
  const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const finder = (x, y) =>
    (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let on;
      if (finder(x, y)) {
        const fx = x > size - 8 ? x - (size - 7) : x;
        const fy = y > size - 8 ? y - (size - 7) : y;
        on =
          fx === 0 ||
          fx === 6 ||
          fy === 0 ||
          fy === 6 ||
          (fx > 1 && fx < 5 && fy > 1 && fy < 5);
      } else on = rand() > 0.5;
      if (on)
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="qr"
      shapeRendering="crispEdges"
      aria-label="QR code"
    >
      {cells}
    </svg>
  );
}

/* ---------- phone with switchable screens ---------- */
function Phone({ screen = 1 }) {
  return (
    <div className="phone">
      <div className="phone__notch" />
      <div className="phone__screen">
        <div className="scr-anim" key={screen}>
          {screen === 0 && (
            <div className="scr scr--scan">
              <div className="viewfinder">
                <span />
                <span />
                <span />
                <span />
                <div className="viewfinder__qr">
                  <FakeQR />
                </div>
              </div>
              <p>Scan to open the business page</p>
              <b className="pill">No app needed</b>
            </div>
          )}
          {screen === 1 && (
            <div className="scr">
              <h4>Kora Market</h4>
              <div className="tabs">
                <b>Popular</b>
                <span>For home</span>
                <span>Services</span>
              </div>
              {[
                ["Woven tote", "View details", "#e8552d"],
                ["Home delivery", "Choose a time", "#f2b134"],
                ["Wash and fold", "Make a request", "#8a2b4a"],
              ].map(([n, p, c]) => (
                <div className="dish" key={n}>
                  <i style={{ background: c }} />
                  <div>
                    <b>{n}</b>
                    <small>{p}</small>
                  </div>
                  <button>+</button>
                </div>
              ))}
              <div className="cartbar">
                Your selections <span>Review request</span>
              </div>
            </div>
          )}
          {screen === 2 && (
            <div className="scr">
              <h4>Checkout</h4>
              <p className="total">Choose how to pay</p>
              {["Card", "Bank transfer", "Pay in person"].map((m, i) => (
                <div className={`method ${i === 1 ? "is-active" : ""}`} key={m}>
                  <i /> {m}
                </div>
              ))}
              <button className="confirm">Confirm order</button>
            </div>
          )}
          {screen === 3 && (
            <div className="scr">
              <h4>Request #1042</h4>
              <p className="eta">Status updates from the business</p>
              <div className="progress">
                <i style={{ width: "62%" }} />
              </div>
              <ul className="status">
                <li className="done">Request submitted</li>
                <li className="done">Received by the business</li>
                <li className="now">In progress</li>
                <li>Ready or on its way</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Nav ---------- */
function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="home-nav absolute inset-x-0 top-0 z-50 px-4">
      <nav className="relative mx-auto mt-5 flex max-w-[1150px] items-center justify-between gap-5 rounded-full border border-white/60 bg-white/45 py-2 pr-2 pl-6 shadow-[0_10px_35px_rgba(32,90,128,.10)] backdrop-blur-xl">
        <a href="#" className="inline-flex items-center gap-2.5 font-brand-serif text-[21px] font-extrabold">
          <span className="inline-block size-[18px] rounded-[50%_50%_50%_4px] bg-brand-tomato" /> {BRAND}
        </a>
        <div className={`${open ? "flex" : "hidden"} absolute top-[calc(100%+10px)] right-0 left-0 flex-col items-start rounded-3xl border border-brand-line bg-brand-paper px-6 py-2.5 text-[15px] font-medium md:static md:flex md:flex-row md:items-center md:gap-[30px] md:border-0 md:bg-transparent md:p-0`}>
          {NAV.map((n) => (
            <a className="w-full py-3 hover:text-brand-tomato md:w-auto md:py-0" key={n.label} href={n.href} onClick={() => setOpen(false)}>
              {n.label}
            </a>
          ))}
          <a href="/login" className="w-full py-3 hover:text-brand-tomato md:w-auto md:py-0">
            Log in
          </a>
        </div>
        <a href="/signup" className="ml-auto inline-flex items-center justify-center rounded-full bg-[#101828] px-4 py-2.5 text-[15px] font-bold text-white transition hover:-translate-y-0.5 md:ml-0 md:px-[22px] md:py-3">
          Get started
        </a>
        <button
          className="border-0 bg-transparent text-[22px] md:hidden"
          aria-label="Menu"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
      </nav>
    </header>
  );
}

/* ---------- Hero ---------- */
function LegacyHero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = HERO_SLIDES[activeSlide];

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (paused || reduceMotion) return undefined;

    const timer = window.setInterval(
      () => setActiveSlide((current) => (current + 1) % HERO_SLIDES.length),
      5500,
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section className="bg-brand-green px-3 pt-3.5 md:px-4 md:pt-7">
      <div className="page-wrap relative isolate min-h-[640px] overflow-hidden rounded-[20px] text-white md:min-h-[min(650px,calc(100vh-145px))] md:rounded-[26px]">
        <div className="absolute inset-0 -z-30">
          {HERO_SLIDES.map((item, index) => (
            <img
              className="absolute inset-0 size-full scale-[1.025] object-cover object-[64%_center] opacity-0 transition-[opacity,transform] duration-700 data-[active=true]:scale-100 data-[active=true]:opacity-100 md:object-center"
              data-active={activeSlide === index}
              src={item.image}
              alt={activeSlide === index ? item.alt : ""}
              fetchPriority={index === 0 ? "high" : "low"}
              key={item.name}
            />
          ))}
        </div>
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgba(3,31,24,.94),rgba(3,31,24,.52)),linear-gradient(0deg,rgba(3,31,24,.7),transparent_55%)] md:bg-[linear-gradient(90deg,rgba(3,31,24,.96)_0%,rgba(3,31,24,.76)_34%,rgba(3,31,24,.18)_70%,rgba(3,31,24,.08)_100%)]" aria-hidden="true" />
        <div className="absolute top-[43%] right-6 left-6 w-auto -translate-y-[44%] xs:top-[47%] md:top-1/2 md:right-auto md:left-[clamp(28px,5vw,72px)] md:w-[min(650px,58%)]">
          <h1 className="m-0 font-brand-sans text-[clamp(48px,15vw,70px)] leading-[.94] font-bold tracking-[-.07em] text-white md:text-[clamp(50px,6.6vw,94px)]">
            Your business,
            <br />
            <em className="not-italic text-[#c8ff63]">one scan away.</em>
          </h1>
          <p className="my-6 max-w-[540px] text-base text-white/90 md:text-[clamp(16px,1.4vw,20px)]">
            Menus, products and services on one page. Let customers scan to
            browse, order or make a request.
          </p>
          <div className="flex max-w-[220px] flex-col items-stretch gap-3.5 xs:max-w-none xs:flex-row xs:flex-wrap">
            <a className="inline-flex min-h-12 items-center justify-between gap-2.5 rounded-full bg-[#c8ff3d] px-5 font-bold text-[#102e25] xs:justify-center" href="/signup">
              Create your page <span aria-hidden="true">↗</span>
            </a>
            <a className="inline-flex min-h-12 items-center justify-between gap-2.5 rounded-full border border-white/70 px-5 font-bold text-white backdrop-blur-[6px] xs:justify-center" href="/dashboard">
              Try the demo <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <div className="absolute right-6 bottom-5 grid text-right [text-shadow:0_2px_12px_rgba(0,0,0,.45)] md:right-[clamp(28px,5vw,68px)] md:bottom-[52px]" aria-live="polite">
          <span>{slide.category}</span>
          <strong className="text-[clamp(22px,2.3vw,34px)]">{slide.name}</strong>
          <small className="text-[13px]">Sample business</small>
        </div>
        <button
          type="button"
          className="absolute top-[18px] left-5 grid size-11 place-items-center rounded-full border border-white/55 bg-[#04201947] font-extrabold text-white backdrop-blur-[5px] md:top-6 md:left-7"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? "Play hero slideshow" : "Pause hero slideshow"}
        >
          {paused ? "▶" : "Ⅱ"}
        </button>
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2" aria-label="Business examples">
          {HERO_SLIDES.map((item, index) => (
            <button
              type="button"
              key={item.name}
              className={`h-2 rounded-full border-0 p-0 transition-all ${activeSlide === index ? "w-[26px] bg-[#c8ff3d]" : "w-2 bg-white/50"}`}
              onClick={() => setActiveSlide(index)}
              aria-label={`Show ${item.category}`}
              aria-current={activeSlide === index ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function Hero() {
  return (
    <section className="relative isolate min-h-[780px] overflow-hidden bg-[#a9d8f3] pt-[112px] text-[#10213f] md:min-h-[820px] md:pt-[128px]">
      <img
        src={cloudSkyHeroImage}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 size-full object-cover object-bottom"
      />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-36 bg-gradient-to-b from-transparent to-white" />

      <div className="page-wrap relative z-10 text-center">
        <p className="mx-auto mb-4 w-fit rounded-full border border-white/70 bg-white/35 px-4 py-1.5 text-xs font-bold tracking-[.12em] uppercase backdrop-blur-md">
          Built for businesses across Africa
        </p>
        <h1 className="mx-auto max-w-[1040px] font-brand-sans text-[clamp(38px,4.2vw,62px)] leading-[1.02] font-medium tracking-[-.05em]">
          One scan connects customers
          <span className="block font-brand-serif text-brand-green italic">to your whole business.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[650px] text-[clamp(15px,1.2vw,18px)] leading-relaxed text-[#25415c]">
          Put your menu, products, rooms and services on one simple page. Customers scan to browse, order, request and pay.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="/signup" className="rounded-xl bg-brand-green px-7 py-3.5 font-bold text-white shadow-[0_12px_30px_rgba(18,55,42,.22)] transition hover:-translate-y-0.5">
            Create your page
          </a>
          <a href="/dashboard" className="rounded-xl border border-white/80 bg-white/85 px-7 py-3.5 font-bold text-[#10213f] shadow-sm backdrop-blur transition hover:-translate-y-0.5">
            Try the demo
          </a>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 mx-auto h-[300px] max-w-[920px] md:h-[330px]">
        <img
          src={entrepreneurHeroImage}
          alt="Business owner managing customer orders from her laptop"
          className="absolute bottom-[-70px] left-1/2 w-[min(560px,105vw)] -translate-x-1/2 drop-shadow-[0_25px_35px_rgba(38,72,96,.24)] md:bottom-[-105px] md:w-[620px]"
        />

        <div className="absolute top-[72px] left-[2%] flex items-center gap-3 rounded-2xl border border-white/70 bg-white/75 px-4 py-3 text-left shadow-[0_16px_40px_rgba(37,81,112,.16)] backdrop-blur-xl sm:left-[8%] md:left-[2%]">
          <span className="grid size-10 place-items-center rounded-full bg-brand-green text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16v12H4zM7 7V5h10v2M8 12h8M8 15h5" /></svg>
          </span>
          <span className="grid"><small className="text-xs text-[#4d6578]">New QR order</small><b className="text-sm">Payment received</b></span>
        </div>

        <div className="absolute top-[145px] right-[2%] rotate-[6deg] rounded-2xl border border-white/60 bg-[linear-gradient(135deg,rgba(255,255,255,.88),rgba(200,255,99,.72))] px-5 py-4 text-left shadow-[0_18px_40px_rgba(37,81,112,.16)] backdrop-blur-lg sm:right-[8%] md:right-[3%]">
          <b className="block text-2xl">24/7</b>
          <span className="text-sm">Customers can scan</span>
        </div>

        <div className="absolute top-[190px] left-[3%] hidden -rotate-[5deg] items-center gap-3 rounded-2xl border border-white/70 bg-white/80 px-4 py-3 text-left shadow-[0_16px_40px_rgba(37,81,112,.15)] backdrop-blur-xl sm:flex md:left-[8%]">
          <div className="grid size-10 place-items-center rounded-full bg-brand-tomato font-bold text-white">QR</div>
          <span className="grid"><small className="text-xs text-[#4d6578]">One business page</small><b className="text-sm">No app needed</b></span>
        </div>
      </div>
    </section>
  );
}

function QrPortalHero() {
  const businessCards = [
    { label: "Restaurants", name: "Pepper & Palm", image: restaurantHeroImage, position: "top-0 left-0 -rotate-3" },
    { label: "Hotels", name: "Azure Palm", image: hotelHeroImage, position: "top-3 right-0 rotate-3" },
    { label: "Retail", name: "Mode & Co.", image: retailHeroImage, position: "bottom-2 left-0 rotate-2" },
    { label: "Cafés", name: "Sunday Coffee", image: cafeHeroImage, position: "right-0 bottom-0 -rotate-2" },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-brand-paper pt-32 text-brand-ink md:pt-40">
      <div className="absolute -top-48 -right-48 -z-10 size-[620px] rounded-full bg-[#dcebd5] blur-3xl" />
      <div className="absolute top-72 -left-40 -z-10 size-[420px] rounded-full bg-brand-saffron/20 blur-3xl" />

      <div className="page-wrap grid min-h-[690px] items-center gap-14 pb-20 lg:grid-cols-[.9fr_1.1fr] lg:gap-10">
        <div className="relative z-20 max-w-[620px]">
          <p className="mb-5 flex w-fit items-center gap-2 rounded-full border border-brand-green/15 bg-white/80 px-4 py-2 text-xs font-bold tracking-[.1em] text-brand-green uppercase shadow-sm">
            <span className="size-2 rounded-full bg-brand-tomato" /> One page. One QR code.
          </p>
          <h1 className="font-brand-sans text-[clamp(48px,6.2vw,88px)] leading-[.96] font-semibold tracking-[-.065em] text-brand-green">
            Your whole business
            <span className="block font-brand-serif font-medium text-brand-tomato italic">behind one scan.</span>
          </h1>
          <p className="mt-7 max-w-[570px] text-[clamp(17px,1.5vw,20px)] leading-relaxed text-brand-muted">
            Give customers one place to browse, order, book, request and pay—without downloading an app.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/signup" className="inline-flex min-h-13 items-center rounded-full bg-brand-green px-7 font-bold text-white shadow-[0_14px_30px_rgba(18,55,42,.2)] transition hover:-translate-y-1">
              Create your QR page <span className="ml-3">↗</span>
            </a>
            <a href="#industries" className="inline-flex min-h-13 items-center rounded-full border border-brand-green/20 bg-white px-7 font-bold text-brand-green transition hover:-translate-y-1">
              See business examples
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-brand-muted">
            <span>✓ No customer app</span><span>✓ Direct payments</span><span>✓ Works for any business</span>
          </div>
        </div>

        <div className="relative mx-auto h-[520px] w-full max-w-[650px] sm:h-[590px]">
          <svg className="pointer-events-none absolute inset-[8%] hidden size-[84%] text-brand-green/20 sm:block" viewBox="0 0 500 500" fill="none" aria-hidden="true">
            <path d="M250 250C190 205 138 142 82 87M250 250c63-52 110-105 169-159M250 250c-64 55-112 113-168 167M250 250c62 46 112 104 166 164" stroke="currentColor" strokeWidth="2" strokeDasharray="7 10" />
            <circle cx="250" cy="250" r="168" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 12" />
          </svg>

          <div className="absolute top-1/2 left-1/2 z-20 w-[230px] -translate-x-1/2 -translate-y-1/2 rotate-[-2deg] rounded-[30px] bg-brand-green p-4 shadow-[0_32px_70px_rgba(18,55,42,.28)] sm:w-[270px] sm:p-5">
            <div className="rounded-[22px] bg-white p-4 text-center sm:p-5">
              <div className="mx-auto size-[148px] rounded-2xl border-2 border-dashed border-brand-line bg-white p-3 sm:size-[174px]">
                <FakeQR />
              </div>
              <p className="mt-4 font-brand-serif text-xl font-bold text-brand-green">Scan to open</p>
              <p className="mt-1 text-xs text-brand-muted">Your business page</p>
            </div>
            <div className="flex items-center justify-between px-2 pt-4 text-xs font-bold text-white/90">
              <span>ScanServe</span><span className="rounded-full bg-[#c8ff63] px-2.5 py-1 text-brand-green">No app</span>
            </div>
          </div>

          {businessCards.map((card, index) => (
            <article
              key={card.label}
              className={`absolute z-10 ${card.position} w-[154px] overflow-hidden rounded-2xl border border-white bg-white shadow-[0_18px_45px_rgba(18,55,42,.15)] transition hover:z-30 hover:rotate-0 hover:scale-105 sm:w-[190px] ${index > 1 ? "hidden sm:block" : "block"}`}
            >
              <img src={card.image} alt="" className="h-20 w-full object-cover sm:h-24" />
              <div className="p-3">
                <small className="font-bold text-brand-tomato">{card.label}</small>
                <strong className="mt-0.5 block text-sm text-brand-green sm:text-base">{card.name}</strong>
                <span className="mt-2 flex items-center justify-between text-[11px] text-brand-muted">QR page ready <b className="text-brand-green">●</b></span>
              </div>
            </article>
          ))}

          <div className="absolute top-[43%] left-1/2 z-30 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-brand-paper bg-brand-tomato text-xl text-white shadow-lg" aria-hidden="true">⌁</div>
        </div>
      </div>

      <div className="border-y border-brand-green/10 bg-white/65 py-3 backdrop-blur">
        <div className="page-wrap flex flex-wrap justify-center gap-x-8 gap-y-2 text-xs font-bold tracking-[.08em] text-brand-green/70 uppercase md:justify-between">
          <span>Restaurants</span><span>Hotels</span><span>Retail</span><span>Cafés</span><span>Salons</span><span>Services</span>
        </div>
      </div>
    </section>
  );
}



/* ---------- interactive industry previews ---------- */
const INDUSTRIES = [
  { id:"hotels", label:"Hotels", eyebrow:"Hotels", title:"Room services", name:"Azure Palm Hotel", demo:"Guest services", image:hotelHeroImage, text:"Let guests scan from their room to order food, request housekeeping or arrange transport.", action:"Review request", items:[["Breakfast in bed","Delivered to your room"],["Fresh towels","Housekeeping request"],["Airport transfer","Book a pickup"]] },
  { id:"restaurants", label:"Restaurants", eyebrow:"Restaurants", title:"Table menu", name:"Pepper & Palm", demo:"Table 04", image:restaurantHeroImage, text:"Show diners what’s cooking, with prices in one place. Guests can choose dishes and review the table’s order.", action:"Review order", items:[["Smoky jollof & chicken","₦6,500"],["Golden plantain","₦2,000"],["House zobo","₦1,500"]] },
  { id:"cafes", label:"Cafés", eyebrow:"Cafés", title:"Coffee menu", name:"Sunday Coffee", demo:"Counter menu", image:cafeHeroImage, text:"Customers can scan, choose a drink and prepare their pickup order before reaching the counter.", action:"Review order", items:[["Flat white","₦2,800"],["Cold brew","₦3,200"],["Banana loaf","₦2,100"]] },
  { id:"shops", label:"Shops", eyebrow:"Shops & retail", title:"Product catalogue", name:"Mode & Co.", demo:"Shop collection", image:retailHeroImage, text:"Turn shelves and displays into browsable product pages customers can scan, save and order from.", action:"Review basket", items:[["Leather carry bag","₦62,000"],["Everyday runners","₦39,500"],["Wireless headphones","₦48,500"]] },
  { id:"services", label:"Service businesses", eyebrow:"Service businesses", title:"Salon services", name:"June Hair Studio", demo:"Service directory", image:retailHeroImage, text:"Show clients the services you offer. They can choose what they need and prepare an enquiry before discussing dates and availability.", action:"Review enquiry", items:[["Styling consultation","30 minutes"],["Braiding appointment","Protective styling"],["Colour consultation","By appointment"]] },
];

function LegacyHow() {
  const [industryId, setIndustryId] = useState("services");
  const [selected, setSelected] = useState([]);
  const [customItems, setCustomItems] = useState({});
  const industry = INDUSTRIES.find((item) => item.id === industryId);
  const listings = [...industry.items, ...(customItems[industryId] || [])];
  const chooseIndustry = (id) => { setIndustryId(id); setSelected([]); };
  const toggleItem = (name) => setSelected((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  const addListing = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get("item").trim();
    const detail = form.get("detail").trim();
    if (!name || !detail) return;
    setCustomItems((current) => ({ ...current, [industryId]: [...(current[industryId] || []), [name, detail]] }));
    event.currentTarget.reset();
  };

  return (
    <section className="industries" id="industries">
      <div className="wrap">
        <header className="industries__heading">
          <h2>See it in <em>your business.</em></h2>
          <p>Choose your industry to try the page your customers would see.</p>
        </header>
        <div className="industries__tabs" role="group" aria-label="Choose a business type">
          {INDUSTRIES.map((item) => <button type="button" key={item.id} aria-pressed={industryId===item.id} onClick={()=>chooseIndustry(item.id)}>{item.label}</button>)}
        </div>
        <div className="industries__panel">
          <div className="industries__copy">
            <small>{industry.eyebrow}</small><h3>{industry.title}</h3><p>{industry.text}</p>
            <a href="/signup">Open customer demo <span aria-hidden="true">↗</span></a>
            <details className="industries__details">
              <summary>Try adding your own listing</summary>
              <form onSubmit={addListing}>
                <label>Business name<input maxLength="80" defaultValue={industry.name} name="businessName" /></label>
                <label>Product or service<input required maxLength="80" placeholder="e.g. Airport transfer" name="item" /></label>
                <label>Service details<input required maxLength="100" placeholder="e.g. 30 minutes or ₦5,000" name="detail" /></label>
                <button type="submit">Add to preview</button>
                <small role="status">Changes last until you refresh.</small>
              </form>
            </details>
          </div>
          <div className="industries__preview-wrap">
            <div className="customer-preview">
              <div className="customer-preview__cover" style={{backgroundImage:`linear-gradient(0deg,rgba(8,29,22,.88),transparent),url(${industry.image})`}}>
                <small>Demo · {industry.demo}</small><strong>{industry.name}</strong>
              </div>
              <div className="customer-preview__body"><h3>{industry.title}</h3>{listings.map(([name,detail])=><div className="customer-preview__item" key={name}><div><b>{name}</b><small>{detail}</small></div><button type="button" className={selected.includes(name)?"is-on":""} onClick={()=>toggleItem(name)} aria-label={`${selected.includes(name)?"Remove":"Select"} ${name}`}>{selected.includes(name)?"✓":"+"}</button></div>)}<button className="customer-preview__review">{industry.action}<span>{selected.length} selected</span></button></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const JOURNEY_PAY_METHODS = ["Card", "Transfer", "USSD", "Cash / POS"];

const JOURNEY_DEPARTMENTS = [
  { name: "Kitchen", color: "#F98A32", lines: ["Table 4", "Jollof rice", "Chicken"], time: "02:10" },
  { name: "Housekeeping", color: "#3B82F6", lines: ["Room 204", "Extra towels", "Laundry"], time: "01:45" },
  { name: "Counter", color: "#22C55E", lines: ["Order #18", "Hair oil", "Braiding"], time: "00:40" },
];

function ArrowRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function JourneyStep({ num, title, text, tag, media, mediaClass = "", last }) {
  return (
    <div className="group relative">
      <article className="flex h-full flex-col rounded-3xl border border-neutral-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(0,0,0,0.18)]">
        <div className={`relative h-52 overflow-hidden rounded-2xl bg-neutral-100 ${mediaClass}`}>
          {media}
          <span className="absolute top-3 left-3 z-10 rounded-full bg-neutral-950/85 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white backdrop-blur">
            STEP {String(num).padStart(2, "0")}
          </span>
        </div>

        <div className="flex flex-1 flex-col px-3 pt-5 pb-3">
          <h3 className="text-xl font-extrabold tracking-tight text-neutral-950">{title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-500">{text}</p>
          <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
            <Check />
            {tag}
          </span>
        </div>
      </article>

      {!last && (
        <div className="absolute -right-[18px] top-24 z-20 hidden h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-red-600 shadow-sm lg:flex">
          <ArrowRight />
        </div>
      )}
    </div>
  );
}

function How() {
  const steps = [
    {
      title: "Scan",
      text: "Customer scans your QR code, on a table, hotel room, counter or shop shelf, with their phone camera.",
      tag: "No app to download",
      media: (
        <>
          <img
            src={restaurantHeroImage}
            alt="Chef plating a meal in a welcoming restaurant"
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-24 w-24">
              <span className="absolute top-0 left-0 h-5 w-5 rounded-tl-lg border-t-[3px] border-l-[3px] border-white" />
              <span className="absolute top-0 right-0 h-5 w-5 rounded-tr-lg border-t-[3px] border-r-[3px] border-white" />
              <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-[3px] border-l-[3px] border-white" />
              <span className="absolute right-0 bottom-0 h-5 w-5 rounded-br-lg border-r-[3px] border-b-[3px] border-white" />
            </div>
          </div>
        </>
      ),
    },
    {
      title: "Order & Pay",
      text: "Browse your full catalogue with photos, options and add-ons, then pay by card, transfer, USSD, cash or POS. Money goes straight to you.",
      tag: "Straight to your account",
      mediaClass: "bg-gradient-to-br from-orange-50 to-red-50",
      media: (
        <div aria-hidden="true" className="flex h-full items-end justify-center px-5 pt-10">
          <div className="w-full max-w-[210px] rounded-t-2xl border border-b-0 border-neutral-200 bg-white p-3 shadow-xl">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 shrink-0 rounded-lg bg-gradient-to-br from-orange-300 to-red-400" />
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[11px] text-neutral-950">Featured Item</b>
                <small className="text-[10px] text-neutral-500">₦6,500 × 2</small>
              </div>
              <b className="text-[11px] text-neutral-950">₦13,000</b>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {JOURNEY_PAY_METHODS.map((method, index) => (
                <span
                  key={method}
                  className={`rounded-md border px-1.5 py-1.5 text-center text-[10px] font-semibold ${index === 0 ? "border-red-600 bg-red-50 text-red-600" : "border-neutral-200 text-neutral-600"}`}
                >
                  {method}
                </span>
              ))}
            </div>
            <div className="mt-2.5 rounded-md bg-red-600 py-1.5 text-center text-[11px] font-bold text-white">Pay ₦13,000</div>
          </div>
        </div>
      ),
    },
    {
      title: "Routed to the Right Team",
      text: "Each order goes straight to the right department: kitchen, front desk, housekeeping or counter. No manual sorting.",
      tag: "Zero manual sorting",
      mediaClass: "bg-[#1F1C1A]",
      media: (
        <div aria-hidden="true" className="flex h-full items-end justify-center gap-2 px-3 pt-12 pb-4">
          {JOURNEY_DEPARTMENTS.map((department) => (
            <div
              key={department.name}
              className="flex-1 rounded-lg bg-[#2B2724] p-2 text-white"
              style={{ borderTop: `3px solid ${department.color}` }}
            >
              <b className="block text-[9px] font-semibold text-neutral-300">{department.name}</b>
              <p className="mt-1.5 text-[10px] leading-snug font-bold">
                {department.lines.map((line, index) => (
                  <Fragment key={line}>
                    {line}
                    {index < department.lines.length - 1 && <br />}
                  </Fragment>
                ))}
              </p>
              <small className="mt-2 block text-[9px] text-neutral-500">{department.time}</small>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: "Ready & Delivered",
      text: "Your team marks it ready and delivers it to the customer. Done.",
      tag: "Happy customer",
      media: (
        <>
          <img
            src={hotelHeroImage}
            alt="Guest being welcomed at a boutique hotel reception"
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
            <Check />
            Order ready
          </span>
        </>
      ),
    },
  ];

  return (
    <section id="how" aria-labelledby="how-title" className="bg-[#F6F4F1] py-16 sm:py-24">
      <div id="industries" className="page-wrap">
        <header className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-red-600 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
            The customer-to-team journey
          </div>
          <h2 id="how-title" className="mt-3 text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            From scan to served in seconds
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-neutral-500">
            Restaurants, hotels, salons, shops, whatever you run. Less chasing orders, more time serving people. No app to download and no one needed to take the order. Just a phone camera and a QR code.
          </p>
        </header>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {steps.map((step, index) => (
            <JourneyStep key={step.title} num={index + 1} last={index === steps.length - 1} {...step} />
          ))}
        </div>
      </div>
    </section>
  );
}

const BUSINESSES = [
  {
    title: "Clothing brands",
    text: "Showcase new drops, take orders from every channel and keep stock in sync.",
    image: retailHeroImage,
  },
  {
    title: "Furniture Stores",
    text: "Share your catalogue, accept part payments and track every delivery.",
    image: hotelHeroImage,
  },
  {
    title: "Electronics & Phone stores",
    text: "Manage high-value inventory, invoices and warranties in one place.",
    image: headphonesImage,
  },
  {
    title: "Beauty & Crafts",
    text: "Turn your followers into repeat buyers with a storefront and loyalty offers.",
    image: handbagImage,
  },
];

function BusinessCard({ item, hidden = false }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className="business-marquee__card"
    >
      <img src={item.image} alt="" loading="lazy" />
      <div className="business-marquee__caption">
        <h3>{item.title}</h3>
        <p>{item.text}</p>
      </div>
    </li>
  );
}

function BusinessMarquee() {
  return (
    <section className="business-marquee-section pt-16 pb-16 md:pt-24 md:pb-24">
      <div className="page-wrap grid gap-6 md:grid-cols-2 md:items-end md:gap-16">
        <div>
          <p className="text-xs text-brand-muted md:text-sm">ScanServe for businesses</p>
          <h2 className="mt-3 font-brand-sans text-3xl leading-tight text-brand-ink md:text-[40px] md:leading-[1.3]">
            Built to serve entrepreneurs, however they operate
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-neutral-700 md:ml-auto md:pb-3">
          Stop wasting time and money on multiple subscriptions. Instead of
          juggling inventory software, payment apps, and accounting tools,
          you&apos;ll manage everything from one intelligent dashboard, reducing
          errors and increasing efficiency.
        </p>
      </div>

      <div
        className="business-marquee__viewport group mt-12 md:mt-16"
        role="region"
        aria-label="Business examples"
        tabIndex={0}
      >
        <ul className="business-marquee__track">
          {BUSINESSES.map((item) => (
            <BusinessCard key={item.title} item={item} />
          ))}
          {BUSINESSES.map((item) => (
            <BusinessCard key={`${item.title}-duplicate`} item={item} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}


/* ---------- Numbers band ---------- */
function Band() {
  return (
    <section className="bg-brand-tomato py-8 text-white md:py-10">
      <div className="page-wrap grid grid-cols-1 gap-6 text-center lg:grid-cols-3">
        <div>
          <b className="block font-brand-serif text-[clamp(44px,6vw,72px)] leading-none">0</b>
          <span className="font-medium opacity-90">apps for customers to download</span>
        </div>
        <div>
          <b className="block font-brand-serif text-[clamp(44px,6vw,72px)] leading-none">1</b>
          <span className="font-medium opacity-90">scan to reach your business page</span>
        </div>
        <div>
          <b className="block font-brand-serif text-[clamp(44px,6vw,72px)] leading-none">100%</b>
          <span className="font-medium opacity-90">of payments go to your business</span>
        </div>
      </div>
    </section>
  );
}

/* ---------- Pricing and billing ---------- */
function Pricing() {
  const [cycle, setCycle] = useState("monthly");
  const selectedCycle = BILLING_CYCLES.find((item) => item.id === cycle);
  const formatNaira = (amount) =>
    `₦${Math.round(amount).toLocaleString("en-NG")}`;

  return (
    <section className="section pricing" id="pricing">
      <div className="wrap">
        <div className="pricing__heading">
          <p className="kicker">Simple pricing</p>
          <h2>
            Start simple. Serve customers your way. Grow when you're ready.
          </h2>
          <p>
            14 days free with every feature, no card required. Cancel or switch
            plans any time.
          </p>
        </div>

        <div
          className="pricing__toggle"
          role="group"
          aria-label="Billing frequency"
        >
          {BILLING_CYCLES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cycle === item.id ? "is-active" : ""}
              aria-pressed={cycle === item.id}
              onClick={() => setCycle(item.id)}
            >
              {item.label}
              {item.badge && <span>{item.badge}</span>}
            </button>
          ))}
        </div>

        <div className="price-grid">
          {BILLING_PLANS.map((plan) => {
            const price = plan.monthlyPrice * (1 - selectedCycle.discount);
            return (
              <article
                className={`price-card ${plan.popular ? "price-card--popular" : ""}`}
                key={plan.name}
              >
                {plan.popular && (
                  <span className="popular-tag">Most popular</span>
                )}
                <h3>{plan.name}</h3>
                <p className="price-card__description">{plan.description}</p>
                <p className="price-amount">
                  {formatNaira(price)}
                  <span>/month</span>
                </p>
                <p className="price-save">
                  {selectedCycle.discount
                    ? `Save ${formatNaira(plan.monthlyPrice * selectedCycle.discount)} per month`
                    : "Billed monthly"}
                </p>
                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span className="price-check" aria-hidden="true">
                        ✓
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href="/signup/"
                  className={`btn price-card__button ${plan.popular ? "btn--tomato" : "btn--outline"}`}
                >
                  Start free trial
                </a>
              </article>
            );
          })}
        </div>

        <div className="pricing-bands">
          <article className="pricing-band pricing-band--store">
            <div>
              <h3>Just need a simple business page?</h3>
              <p>
                For small businesses: your own page for products or services,
                with a simple way for customers to reach you. 14 days free, then
                ₦5,500 a month.
              </p>
            </div>
            <a className="btn btn--dark" href="/sell/">
              Create your page
            </a>
          </article>
          <article className="pricing-band pricing-band--enterprise">
            <div>
              <h3>Running a chain or need something custom?</h3>
              <p>
                Have a larger business or a specific setup in mind? Let's talk.
              </p>
            </div>
            <a
              className="btn pricing-band__contact"
              href="mailto:hello@chopfast.co?subject=ChopFast%20Enterprise"
            >
              Contact sales
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="pt-10 pb-[72px] md:pt-12" id="faq">
      <div className="wrap faq">
        <div>
          <p className="kicker">FAQ</p>
          <h2>Good questions, short answers.</h2>
        </div>
        <div className="faq__list">
          {FAQ.map((item, i) => (
            <div className={`qa ${open === i ? "is-open" : ""}`} key={item.q}>
              <button className="text-brand-ink" onClick={() => setOpen(open === i ? -1 : i)}>
                {item.q} <span>{open === i ? "–" : "+"}</span>
              </button>
              {open === i && <p>{item.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section id="get-started" className="page-wrap">
      <div className="relative mb-20 overflow-hidden rounded-[36px] bg-brand-green px-6 py-20 text-center text-white before:absolute before:-top-40 before:-right-24 before:size-[380px] before:rounded-full before:bg-brand-saffron/15">
        <h2 className="relative text-[clamp(34px,5vw,58px)]">Put your business one scan away.</h2>
        <p className="relative my-3.5 mb-8 text-lg text-[#bcd3c8]">Give customers a direct way to find you, order or make a request.</p>
        <a href="/signup" className="relative inline-flex items-center justify-center rounded-full bg-brand-tomato px-[34px] py-[18px] text-[17px] font-bold text-white shadow-[0_10px_24px_rgba(232,85,45,.3)] transition hover:-translate-y-0.5">
          Get your business page
        </a>
      </div>
    </section>
  );
}

function PhoneIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" />
    </svg>
  );
}

function Support() {
  return (
    <section className="page-wrap" aria-labelledby="support-title">
      <div className="mb-[90px] flex flex-col items-start justify-between gap-8 rounded-[28px] border border-[#f3d3c3] bg-[#fbe9df] px-[26px] py-8 lg:flex-row lg:items-center lg:px-11 lg:py-10">
        <div className="max-w-[520px]">
          <p className="mb-3.5 text-[13px] font-bold tracking-[.12em] text-brand-tomato uppercase">Setup and support</p>
          <h3 className="mb-2.5 text-[clamp(26px,3vw,34px)] leading-[1.1]" id="support-title">Need a hand getting set up?</h3>
          <p className="text-[17px] text-brand-muted">
            Talk to a real person about adding your items or services, creating
            your QR codes, taking payments, or anything that isn't working.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-3 lg:w-auto">
          <a
            className="flex w-full items-center gap-3.5 rounded-[18px] bg-brand-green px-[18px] py-4 text-white shadow-[0_12px_26px_rgba(18,55,42,.25)] transition hover:-translate-y-0.5 lg:w-auto lg:px-6"
            href={`tel:${digits(SUPPORT_PHONE)}`}
          >
            <PhoneIcon />
            <span>
              <small>Call us</small>
              <b>{SUPPORT_PHONE}</b>
            </span>
          </a>
          <a
            className="flex w-full items-center gap-3.5 rounded-[18px] border border-brand-line bg-white px-[18px] py-4 text-brand-ink transition hover:-translate-y-0.5 lg:w-auto lg:px-6 [&>svg]:text-[#1f9d55]"
            href={`https://wa.me/${digits(SUPPORT_WHATSAPP).replace("+", "")}`}
            target="_blank"
            rel="noreferrer"
          >
            <ChatIcon />
            <span>
              <small>WhatsApp us</small>
              <b>{SUPPORT_WHATSAPP}</b>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-brand-green pt-[72px] text-white">
      <div className="page-wrap grid grid-cols-2 gap-x-5 gap-y-[30px] pb-14 md:grid-cols-3 md:gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="col-span-full lg:col-span-1">
          <a href="#" className="inline-flex items-center gap-2.5 font-brand-serif text-[21px] font-extrabold text-white">
            <span className="inline-block size-[18px] rounded-[50%_50%_50%_4px] bg-brand-tomato" /> {BRAND}
          </a>
          <p className="mt-4 max-w-[300px] text-[15px] text-[#bcd3c8]">
            One QR code takes customers straight to your business to order, book
            and pay. No app to download.
          </p>
        </div>

        {FOOTER_COLS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h4 className="mb-[18px] font-brand-sans text-xs font-bold tracking-[.12em] text-brand-saffron uppercase">{col.title}</h4>
            <ul className="grid gap-3">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <a className="text-[15px] text-[#e9efe9] transition hover:text-brand-saffron" href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="page-wrap flex flex-wrap justify-between gap-4 border-t border-white/15 py-6">
        <small className="text-[#9fbdae]">
          © {new Date().getFullYear()} {BRAND}. All rights reserved.
        </small>
        <small className="text-[#9fbdae]">Scan. Order. Done.</small>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
       
        <How />
        <Showcase />
        <BusinessMarquee />
      
        <Band />
        <Pricing />
        <Faq />
        <Cta />
        <Support />
      </main>
      <Footer />
    </>
  );
}
