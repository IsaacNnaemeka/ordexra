export const storefrontTemplates = {
  restaurant: { label: "Restaurant & café", catalogue: "Menu", sections: ["hero", "products", "contact"] },
  retail: { label: "Retail", catalogue: "Catalogue", sections: ["hero", "products", "contact"] },
  services: { label: "Services", catalogue: "Products", sections: ["hero", "services", "contact"] },
  hotels: { label: "Hotels & hospitality", catalogue: "Guest catalogue", sections: ["hero", "services", "products", "contact"] },
  "fashion-beauty": { label: "Fashion & beauty", catalogue: "Collection", sections: ["hero", "gallery", "products", "services", "contact"] },
  "small-business": { label: "Small business", catalogue: "Products", sections: ["hero", "text", "products", "services", "contact"] },
};

export const storefrontSections = {
  hero: "Hero", products: "Products", featured: "Featured products", services: "Services", text: "Text",
  gallery: "Gallery", promotion: "Promotion", contact: "Contact",
};
export const emptyContact = { phone: "", email: "", location: "", whatsapp: "", social: "" };
export const defaultCommerce = { pickup: true, delivery: false, deliveryFee: 0, dineIn: false };
export const physicalStoreTemplates = ["restaurant", "retail", "fashion-beauty", "small-business"];

export const mediaKinds = ["logo", "favicon", "hero", "cover", "product", "service", "gallery", "banner"];

export function templateFor(type, registeredType) {
  if (registeredType === "Salon or spa") return "fashion-beauty";
  if (registeredType === "Events or other") return "small-business";
  const byType = { restaurant: "restaurant", cafe: "restaurant", bar: "restaurant", retail: "retail", hotel: "hotels", service: "services" };
  return Object.hasOwn(byType, type) ? byType[type] : "small-business";
}

export const makeSection = (type, key = type) => ({ key, type, title: "", text: "", image: null, visible: true });

export function storefrontDefaults(business, template = templateFor(business.type, business.business_type)) {
  return {
    name: business.name, template,
    branding: { accent: "#184a39", logo: null, favicon: null, cover: null },
    sections: storefrontTemplates[template].sections.map(type => makeSection(type)),
    navigation: [], footer: "", contact: { ...emptyContact }, commerce: { ...defaultCommerce }, seo: { title: "", description: "" },
    layout: { density: "comfortable", theme: "light" }, products: [], services: [],
  };
}
