import { pathToFileURL } from "node:url";
import { loadEnvironment, readConfig } from "./config.js";
import { one } from "./db.js";
import { checkSchema } from "./migrate.js";
import { connectPostgres } from "./postgres.js";

const businesses = [
  { slug:"mama-put-kitchen", name:"Mama Put Kitchen", type:"restaurant", initials:"MP", accent:"#e8532b", stations:["Kitchen","Bar","Counter"], codes:["General","Table 1","Table 2","Table 3","Table 4","Table 5","Table 6","Table 7","Table 8","Table 9","Table 10","Counter"], categories:{Meals:[
    ["Jollof rice",2500,"/src/assets/menu/jollof-rice.jpg"],["Grilled chicken",4000,"/src/assets/menu/grilled-chicken.jpg"],["Fried rice",2700,"/src/assets/menu/jollof-rice.jpg"],["Ofada rice",3200,"/src/assets/menu/jollof-rice.jpg"]], Drinks:[["Chapman",1500,"/src/assets/menu/chapman.jpg"],["Zobo",1000,"/src/assets/menu/zobo.jpg"],["Malt",900,null]], Sides:[["Puff puff",700,"/src/assets/menu/puff-puff.jpg"],["Plantain",1200,null],["Coleslaw",800,null]], Swallow:[["Eba and egusi",3000,null],["Pounded yam and ogbono",3500,null]]} },
  { slug:"azure-palm-hotel", name:"Azure Palm Hotel", type:"hotel", initials:"AP", accent:"#2271b1", stations:["Front desk","Kitchen","Housekeeping","Concierge"], codes:["General","Room 101","Room 102","Room 103","Room 104","Room 105","Room 106","Room 107","Room 108","Room 109","Room 110","Reception","Poolside"], categories:{Food:[["Jollof rice",4500,"/src/assets/menu/jollof-rice.jpg"],["Grilled chicken",6500,"/src/assets/menu/grilled-chicken.jpg"]], Drinks:[["Chapman",2500,"/src/assets/menu/chapman.jpg"],["Zobo",1500,"/src/assets/menu/zobo.jpg"]], "Hotel service":[["Laundry service",5000,null],["Airport pickup",15000,null]]}, services:[
    {id:"housekeeping",title:"Housekeeping",copy:"Request cleaning or fresh towels.",station:"Housekeeping",options:["Room cleaning","Fresh towels"]},
    {id:"late-checkout",title:"Late checkout",copy:"Send a late checkout request.",station:"Front desk",options:["Request late checkout"]}] },
  { slug:"mode-and-co", name:"Mode & Co.", type:"retail", initials:"MC", accent:"#6a4bc3", stations:["Online","Shop floor","Packing","Dispatch"], codes:["General","Main store","Checkout counter","Headphones shelf","Footwear display","Instagram shop"], categories:{Electronics:[["AirBeat Pro Headphones",48500,"/src/assets/products/wireless-headphones.jpg",18],["Pulse Mini Watch",55000,"/src/assets/products/smart-watch.jpg",2],["Pocket Bluetooth Speaker",28500,"/src/assets/products/wireless-headphones.jpg",12]], Accessories:[["Sienna Leather Bag",62000,"/src/assets/products/leather-handbag.jpg",4],["Lagos Mini Bag",32000,"/src/assets/products/leather-handbag.jpg",9],["Classic Leather Belt",14500,null,15]], Footwear:[["Trailform Runners",39500,"/src/assets/products/running-shoes.jpg",27],["Aso Rock Slides",18000,"/src/assets/products/running-shoes.jpg",0],["City Court Trainers",42000,"/src/assets/products/running-shoes.jpg",11]], Lifestyle:[["Travel Tumbler",12000,null,20]]} },
  { slug:"june-hair-studio", name:"June Hair Studio", type:"service", initials:"JH", accent:"#6a4bc3", stations:["Front desk","Stylist"], codes:["General","Front desk","Window poster"], categories:{Services:[["Styling consultation",0,null],["Braiding appointment",15000,null],["Colour consultation",5000,null],["Silk press",18000,null],["Natural hair treatment",12000,null]], Products:[["Moisture hair cream",6500,null,14],["Edge control",4500,null,20],["Satin bonnet",5000,null,8],["Hair growth oil",7500,null,0]]}, services:[
    {id:"styling-consultation",name:"Styling consultation",duration:"30 minutes",price:null},
    {id:"braiding-appointment",name:"Braiding appointment",duration:"By appointment",price:15000},
    {id:"colour-consultation",name:"Colour consultation",duration:"By appointment",price:5000},{id:"silk-press",name:"Silk press",duration:"90 minutes",price:18000},{id:"natural-treatment",name:"Natural hair treatment",duration:"60 minutes",price:12000}] },
];

export async function seedDatabase(db) {
  return db.transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(61837002)");
    const created = new Map();
    for (const business of businesses) {
      const inserted = await one(client, `INSERT INTO businesses (slug, name, type, initials, accent, stations, services, is_demo)
        VALUES ($1, $2, $3, $4, $5, $6, $7, true) ON CONFLICT (slug) DO NOTHING RETURNING id`, [
        business.slug, business.name, business.type, business.initials, business.accent,
        JSON.stringify(business.stations), JSON.stringify(business.services || []),
      ]);
      if (!inserted) continue;
      created.set(business.slug, inserted.id);
      for (const [order, [category, items]] of Object.entries(business.categories).entries()) {
        const { id } = await one(client, "INSERT INTO categories (business_id, name, sort_order) VALUES ($1, $2, $3) RETURNING id",
          [inserted.id, category, order]);
        for (const [name, price, image, stock] of items) {
          await client.query("INSERT INTO items (business_id, category_id, name, price, image, stock) VALUES ($1, $2, $3, $4, $5, $6)",
            [inserted.id, id, name, price, image, stock ?? null]);
        }
      }
      for (const [index, label] of business.codes.entries()) {
        await client.query("INSERT INTO tables_or_rooms (business_id, label, code) VALUES ($1, $2, $3)",
          [inserted.id, label, `${business.slug}-${index + 1}`]);
      }
    }
    const examples = [
      ["mama-put-kitchen", "Table 5", [{ name: "Jollof rice", quantity: 2 }, { name: "Chapman", quantity: 1 }], 6500, "Kitchen", "new", "paid", "Test card", 2],
      ["mama-put-kitchen", "Counter", [{ name: "Zobo", quantity: 1 }, { name: "Puff puff", quantity: 1 }], 1700, "Bar", "preparing", "unpaid", "Cash", 9],
      ["azure-palm-hotel", "Room 101", [{ name: "Jollof rice", quantity: 1 }, { name: "Chapman", quantity: 1 }], 7000, "Kitchen", "preparing", "paid", "Test card", 12],
      ["mode-and-co", "Website QR", [{ name: "AirBeat Pro Headphones", quantity: 1 }], 48500, "Packing", "new", "paid", "Test transfer", 4],
    ];
    for (const [slug, location, items, total, station, status, payment, method, minutes] of examples) {
      if (!created.has(slug)) continue;
      await client.query(`INSERT INTO orders (business_id, location_label, items_json, total, station, status, payment_status,
        payment_method, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now() - $9 * interval '1 minute')`,
      [created.get(slug), location, JSON.stringify(items), total, station, status, payment, method, minutes]);
    }
    if (created.has("azure-palm-hotel")) {
      await client.query(`INSERT INTO requests (business_id, location_label, service, details, station, payment_status, payment_method)
        VALUES ($1, 'Room 204', 'Housekeeping', 'Fresh towels', 'Housekeeping', 'paid', 'Included')`, [created.get("azure-palm-hotel")]);
    }
    return created.size;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnvironment();
  if (!readConfig().demo) throw new Error("Seeding requires ENABLE_LOCAL_DEMOS=true outside production");
  if (process.argv.length > 2) throw new Error("Seed no longer resets data. Use a separate empty database for fresh demos.");
  const db = connectPostgres();
  try {
    await checkSchema(db);
    console.log(`Added ${await seedDatabase(db)} demo businesses.`);
  } finally {
    await db.close();
  }
}
