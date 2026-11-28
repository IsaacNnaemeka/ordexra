import { useMemo } from "react";

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function PixelMosaic({ cols = 40, rows = 16 }) {
  const cells = useMemo(() => {
    const random = seeded(7);
    const output = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const edge = Math.abs(x / cols - 0.5) * 2;
        const opacity = random() * (0.12 + edge * 0.22);
        if (opacity > 0.05) output.push({ x, y, opacity });
      }
    }
    return output;
  }, [cols, rows]);

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox={`0 0 ${cols} ${rows}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width="1"
          height="1"
          fill="#fff"
          opacity={cell.opacity}
        />
      ))}
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

const products = [
  { name: "Marcie", price: "NGN 4,500.00", bg: "from-stone-200 to-stone-100" },
  { name: "Ariana", price: "NGN 4,500.00", bg: "from-amber-100 to-stone-100" },
  { name: "Alina", price: "NGN 4,000.00", bg: "from-zinc-300 to-zinc-100" },
  { name: "Riva", price: "NGN 7,000.00", bg: "from-rose-100 to-stone-100" },
];

function LaptopMock() {
  return (
    <div className="relative w-full">
      <div className="rounded-t-[22px] bg-neutral-950 p-2.5 pb-0 shadow-2xl">
        <div className="overflow-hidden rounded-t-lg bg-white">
          <div className="flex items-center gap-3 border-b border-neutral-100 px-4 py-2.5">
            <span className="h-3.5 w-3.5 rounded-sm bg-neutral-900" />
            <div className="mx-auto w-1/2 rounded-full bg-neutral-100 px-3 py-1 text-[8px] text-neutral-400">
              Search
            </div>
            <span className="text-[8px] text-neutral-600">Home</span>
            <span className="text-[8px] text-neutral-600">Cart</span>
          </div>

          <div className="relative h-36 overflow-hidden bg-gradient-to-br from-amber-100 via-stone-100 to-orange-100 sm:h-44">
            <div className="absolute -left-6 top-4 h-28 w-28 rounded-full bg-amber-300/60 blur-sm" />
            <div className="absolute top-10 left-24 h-24 w-24 rotate-12 rounded-3xl bg-neutral-900/90" />
            <div className="absolute top-2 right-16 h-32 w-32 rounded-full bg-rose-300/70" />
            <div className="absolute right-6 bottom-3 h-10 w-24 rounded-full bg-amber-400/80" />
            <div className="absolute bottom-4 left-4 rounded-md bg-white/90 px-2.5 py-1.5 text-[9px] font-bold text-neutral-900 shadow">
              New arrivals
            </div>
          </div>

          <div className="flex justify-end px-4 py-2">
            <span className="rounded border border-neutral-200 px-2 py-0.5 text-[8px] text-neutral-500">
              Newest
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2.5 px-4 pb-4">
            {products.map((product) => (
              <div key={product.name}>
                <div className={`aspect-square rounded-md border border-neutral-100 bg-gradient-to-br ${product.bg}`}>
                  <div className="flex h-full items-center justify-center">
                    <span className="h-1/3 w-1/3 rounded-full bg-amber-500/70 shadow-inner" />
                  </div>
                </div>
                <b className="mt-1.5 block text-[8px] text-neutral-900">{product.name}</b>
                <small className="text-[7px] text-neutral-500">{product.price}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="relative mx-[-4%] h-3 rounded-b-[14px] bg-gradient-to-b from-neutral-300 to-neutral-400">
        <span className="absolute top-0 left-1/2 h-1.5 w-1/5 -translate-x-1/2 rounded-b-md bg-neutral-500/60" />
      </div>
    </div>
  );
}

function StorefrontSection() {
  return (
    <section className="px-4 sm:px-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-200 via-sky-200 to-sky-300">
        <PixelMosaic />
        <div className="relative px-7 py-12 sm:px-12 lg:min-h-[540px] lg:py-16">
          <div className="max-w-md lg:max-w-[440px]">
            <div className="text-xs font-medium tracking-wide text-blue-900/80 uppercase">
              QR menus / catalogues / storefronts
            </div>
            <h2 className="mt-8 text-4xl leading-[1.2] font-light tracking-tight text-neutral-900 sm:text-5xl">
              Get your digital menu or storefront live fast
            </h2>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-neutral-700">
              A fully customizable page to showcase your menu, rooms, services or products, and start getting paid the same day.
            </p>
          </div>

          <a
            href="#get-started"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-blue-900 transition-all hover:gap-3 lg:absolute lg:bottom-12 lg:left-12 lg:mt-0"
          >
            Get started <ArrowRight />
          </a>

          <div className="mt-10 lg:absolute lg:right-[-5rem] lg:bottom-0 lg:mt-0 lg:w-[640px] xl:w-[700px]">
            <LaptopMock />
          </div>
        </div>
      </div>
    </section>
  );
}

const stars = {
  backgroundImage: [
    "radial-gradient(1px 1px at 12% 22%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 28% 60%, #fff 50%, transparent 51%)",
    "radial-gradient(1.5px 1.5px at 45% 18%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 63% 48%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 78% 15%, #fff 50%, transparent 51%)",
    "radial-gradient(1.5px 1.5px at 90% 55%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 8% 75%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 55% 80%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 35% 35%, #fff 50%, transparent 51%)",
    "radial-gradient(1px 1px at 85% 80%, #fff 50%, transparent 51%)",
  ].join(","),
  opacity: 0.55,
};

const cityLights = [
  "radial-gradient(40px 14px at 46% 22%, rgba(255,190,90,.65), transparent 70%)",
  "radial-gradient(70px 20px at 58% 30%, rgba(255,170,70,.5), transparent 70%)",
  "radial-gradient(50px 16px at 38% 36%, rgba(255,200,120,.4), transparent 70%)",
  "radial-gradient(90px 24px at 52% 45%, rgba(255,160,60,.35), transparent 70%)",
].join(",");

function InsightsSection() {
  return (
    <section className="px-4 py-6 sm:px-6">
      <div className="relative mx-auto min-h-[640px] max-w-6xl overflow-hidden rounded-[2rem] bg-black">
        <div className="absolute inset-0" style={stars} aria-hidden="true" />

        <div
          aria-hidden="true"
          className="absolute top-[68%] left-1/2 h-[1400px] w-[1400px] -translate-x-1/2 rounded-full"
          style={{
            background: "radial-gradient(circle at 50% 8%, #16294d 0%, #0a1224 30%, #04070f 60%, #000 80%)",
            boxShadow: "0 -2px 40px 2px rgba(90,150,255,.55), inset 0 12px 50px rgba(110,170,255,.35)",
          }}
        >
          <div className="absolute inset-0 rounded-full" style={{ backgroundImage: cityLights }} />
        </div>
        <div
          aria-hidden="true"
          className="absolute top-[64%] left-1/2 h-40 w-[760px] -translate-x-1/2 rounded-full bg-blue-500/20 blur-3xl"
        />

        <div className="relative px-7 pt-12 sm:px-14 sm:pt-14">
          <h2 className="max-w-2xl text-4xl leading-[1.2] font-light tracking-tight text-white sm:text-5xl">
            Orders make the business go round, we help you see where yours is going
          </h2>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/80">
            Built-in sales tools give you full insight into orders, revenue and payments, and show you what sells best so you can grow smarter.
          </p>
        </div>

        <div className="absolute bottom-24 left-1/2 w-[270px] -translate-x-1/2 sm:bottom-28" aria-hidden="true">
          <div className="absolute -top-5 right-1 left-3 h-10 -skew-x-[18deg] rounded-t-2xl bg-[#FBF3E4]" />
          <div className="absolute -top-8 right-8 left-2 h-10 -skew-x-[22deg] rounded-t-2xl bg-orange-500" />
          <div className="relative rounded-xl border border-white/10 bg-neutral-950/95 p-4 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span>Payment received</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-500/20 text-[8px] text-green-400">↓</span>
            </div>
            <div className="mt-3 text-4xl font-light tracking-tight text-white">
              <sup className="mr-0.5 text-lg">₦</sup>40,000.00
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Showcase() {
  return (
    <div className="flex flex-col gap-5 bg-white py-6">
      <StorefrontSection />
      <InsightsSection />
    </div>
  );
}
