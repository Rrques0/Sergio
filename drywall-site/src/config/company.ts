/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SINGLE SOURCE OF TRUTH FOR BUSINESS IDENTITY
 *  Swap every "[PLACEHOLDER …]" value below with the real details, redeploy,
 *  and the whole site (header, footer, NAP, schema.org, texts, admin) updates.
 *  The /admin dashboard lists any placeholder still left in this file.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const company = {
  /** Full brand name as it should appear everywhere (NAP must match Google Business Profile). */
  name: "The Drywall Guys",
  /** Short name used in the logo lock-up. */
  shortName: "The Drywall Guys",
  /** Line from the logo. */
  slogan: "Quality Work • Smooth Finish • Solid Results",
  tagline: "A Construction Manager Runs Every Job.",
  phone: {
    /** Shown on screen. Example format: (918) 555-0123 */
    display: "[PLACEHOLDER PHONE]",
    /** Dialed by click-to-call links. E.164 format, e.g. +19185550123. Empty = falls back to the quote page. */
    e164: "",
  },
  email: "[PLACEHOLDER EMAIL]",
  address: {
    street: "[PLACEHOLDER ADDRESS]",
    city: "Tulsa",
    region: "OK",
    postalCode: "[PLACEHOLDER ZIP]",
    country: "US",
  },
  /** Business hours shown in the footer. Replace with real hours. */
  hours: ["[PLACEHOLDER HOURS]"],
  /** Paths under /public. logoPath = the "DG" badge used in the header and as the app icon; logoFullPath = the full logo card. */
  logoPath: "/brand/dg-badge.png",
  logoFullPath: "/brand/logo-full.jpg",
  /** Downloadable Certificate of Insurance for builders (served from /public). */
  coiPath: "/docs/coi-placeholder.pdf",
  trustBar: ["Fully Insured", "Family-Run", "Tulsa-Based"],
  promises: {
    callBackWithin: "1 hour",
    quoteWithin: "24 hours",
  },
  team: [
    {
      name: "Don",
      title: "Founder & Construction Manager",
      bio: "Don runs every job as its construction manager and works the walls himself as a drywall specialist. He is the one who calls you back, walks the job, writes the quote, and checks the finish before anyone calls it done.",
      relation: "Founder",
    },
    {
      name: "[PLACEHOLDER]",
      title: "Partner",
      bio: "Don's dad. A partner in the business and a hands-on member of the crew, bringing the steady, do-it-right habits the family business is built on.",
      relation: "Don's dad",
    },
    {
      name: "[PLACEHOLDER]",
      title: "Partner",
      bio: "Don's uncle. A partner in the business and part of the crew on hanging and finishing work, keeping jobs moving and sites clean.",
      relation: "Don's uncle",
    },
  ],
  coreValues: [
    {
      title: "Fast Quotes",
      body: "Every lead gets a call back within 1 hour and a written quote within 24 hours.",
    },
    {
      title: "Clean Job Sites",
      body: "Floors covered, dust contained, debris hauled off. We leave the room ready for paint.",
    },
    {
      title: "Show Up When Promised",
      body: "If we give you a day and a time, we are there. If anything changes, you hear it from the construction manager first.",
    },
  ],
  /** Optional social / review profile links. Leave empty strings to hide. */
  links: {
    googleBusinessProfile: "",
    facebook: "",
  },
} as const;

/* ───────────────────────────── SERVICE AREA ───────────────────────────── */

export type City = {
  slug: string;
  name: string;
  /** Position on the stylized metro map (0–100 viewBox units, not to scale). */
  map: { x: number; y: number };
  intro: string;
};

export const serviceArea: City[] = [
  {
    slug: "tulsa",
    name: "Tulsa",
    map: { x: 48, y: 44 },
    intro: "Home base. Repairs, remodels, and new-construction drywall across the city of Tulsa.",
  },
  {
    slug: "broken-arrow",
    name: "Broken Arrow",
    map: { x: 72, y: 60 },
    intro: "Drywall repair, texture matching, basement finishes, and builder work for Broken Arrow homes and job sites.",
  },
  {
    slug: "bixby",
    name: "Bixby",
    map: { x: 54, y: 78 },
    intro: "Patch-and-match repairs, remodels, and new-construction hang and finish for Bixby homeowners and builders.",
  },
  {
    slug: "jenks",
    name: "Jenks",
    map: { x: 38, y: 68 },
    intro: "Fast drywall repairs and clean remodel work for Jenks homeowners, plus scheduled sub work for builders.",
  },
  {
    slug: "owasso",
    name: "Owasso",
    map: { x: 66, y: 16 },
    intro: "Water-damage repairs, texture matching, and new-construction drywall for Owasso homes and subdivisions.",
  },
  {
    slug: "sand-springs",
    name: "Sand Springs",
    map: { x: 18, y: 40 },
    intro: "Drywall repair, hang and finish, and remodel work for Sand Springs homeowners and contractors.",
  },
];

/* ───────────────────────────── SERVICES ───────────────────────────── */

export type ServiceSlug =
  | "drywall-repair"
  | "hang-and-finish"
  | "texture-matching"
  | "remodels-and-basements"
  | "new-construction"
  | "water-damage-restoration";

export type Service = {
  slug: ServiceSlug;
  /** Matches the Prisma ServiceType enum. */
  type:
    | "DRYWALL_REPAIR"
    | "HANG_FINISH"
    | "TEXTURE_MATCHING"
    | "REMODEL_BASEMENT"
    | "NEW_CONSTRUCTION"
    | "WATER_DAMAGE_RESTORATION";
  name: string;
  short: string;
  audience: "Homeowners" | "Builders & GCs" | "Homeowners & Builders" | "Restoration Partners";
  headline: string;
  intro: string;
  includes: string[];
  goodFit: string[];
  faqs: { q: string; a: string }[];
};

export const services: Service[] = [
  {
    slug: "drywall-repair",
    type: "DRYWALL_REPAIR",
    name: "Drywall Repair",
    short: "Holes, cracks, dents, and water damage patched and blended so you can't find them.",
    audience: "Homeowners",
    headline: "Drywall repair that disappears under paint.",
    intro:
      "Doorknob holes, popped nail heads, settlement cracks, ceiling stains, cut-outs from a plumber — we patch it, match the texture, and leave a surface that is ready for paint. A construction manager walks the job, quotes it, and checks the finish.",
    includes: [
      "Small holes, doorknob punctures, and anchor damage",
      "Large patches with new board, backing, and taped seams",
      "Settlement and corner-bead cracks re-taped so they don't come back",
      "Water-stained or sagging ceiling sections cut out and replaced",
      "Texture matched to the surrounding wall or ceiling",
      "Plastic dust barriers, floor protection, and daily clean-up",
    ],
    goodFit: [
      "Repairs after a plumbing or roof leak",
      "Getting a house ready to list or rent",
      "Holes left by electricians, plumbers, or TV mounts",
    ],
    faqs: [
      {
        q: "Will I be able to see the patch?",
        a: "The goal is no. We feather the compound wide, match your existing texture, and prime-ready sand the area. Sheen differences in old paint can show, so we will tell you up front if a full wall repaint is the honest answer.",
      },
      {
        q: "Do you paint?",
        a: "We deliver the wall ready for paint. If you want us to coordinate paint, say so in your quote request and we will include it or point you to a painter we trust.",
      },
      {
        q: "How long does a repair take?",
        a: "Most small repairs need two or three short visits because joint compound has to dry between coats. Larger jobs are scheduled in your quote so you know the days before we start.",
      },
    ],
  },
  {
    slug: "hang-and-finish",
    type: "HANG_FINISH",
    name: "Hang & Finish",
    short: "New board hung, taped, and finished to the GA-214 level your paint and lighting need.",
    audience: "Homeowners & Builders",
    headline: "Straight walls, tight seams, the right finish level.",
    intro:
      "We hang, tape, and finish new drywall for additions, garages, shops, and full rooms. Before we start, we agree in writing on the GA-214 finish level, so the result matches your paint sheen and lighting — not someone's guess.",
    includes: [
      "Layout planned to reduce butt joints and waste",
      "Screw patterns to manufacturer spec",
      "Paper or mesh tape, corner bead, and trims",
      "Finish level agreed in writing (Level 0 through Level 5)",
      "Sanding with dust control and full clean-up",
    ],
    goodFit: ["Room additions and garage conversions", "Shops and outbuildings", "Full-room replacements after damage"],
    faqs: [
      {
        q: "Which finish level do I need?",
        a: "Flat paint and light texture usually call for Level 4. Glossy paint or walls hit by strong side light usually need a Level 5 skim coat. Our Finish Levels page shows the difference.",
      },
      {
        q: "Do you haul off scrap?",
        a: "Yes. Scrap board and debris are bagged and hauled. Dump fees are included in your quote, not added later.",
      },
    ],
  },
  {
    slug: "texture-matching",
    type: "TEXTURE_MATCHING",
    name: "Texture Matching",
    short: "Knockdown, orange peel, skip trowel, or smooth — matched to what is already on your walls.",
    audience: "Homeowners",
    headline: "Texture that matches the rest of the room.",
    intro:
      "A good patch is ruined by the wrong texture. We test on scrap board, match spray pattern and knockdown timing to your existing walls and ceilings, and blend the edges so the repair disappears.",
    includes: [
      "Knockdown, orange peel, skip trowel, and smooth finishes",
      "Test samples before we texture your wall",
      "Feathered blending into the existing surface",
      "Popcorn-ceiling patch blending or full removal and re-texture",
    ],
    goodFit: ["Patches in textured walls and ceilings", "Updating an old texture to smooth", "Matching additions to an existing house"],
    faqs: [
      {
        q: "Can you match a texture that is decades old?",
        a: "Usually yes. Send photos with raking light from the side and we will tell you in the quote how close we expect to get.",
      },
    ],
  },
  {
    slug: "remodels-and-basements",
    type: "REMODEL_BASEMENT",
    name: "Remodels & Basement Finishes",
    short: "Kitchens, baths, basements, and open-concept changes — hung, finished, and ready for paint.",
    audience: "Homeowners",
    headline: "Drywall for the remodel, on the remodel's schedule.",
    intro:
      "Remodels live and die by scheduling. We coordinate with your framer, electrician, and plumber, show up on the agreed day, and finish so the painter and cabinet installer can start on time.",
    includes: [
      "Moisture- and mold-resistant board in baths and basements",
      "Walls opened for wall removal tied back into existing surfaces",
      "Soffits, ceilings, and archways",
      "Finish level matched to your paint and lighting",
    ],
    goodFit: ["Basement finishes", "Kitchen and bath remodels", "Wall removals and open-concept changes"],
    faqs: [
      {
        q: "Do you work with my contractor?",
        a: "Yes. We work directly for homeowners or as the drywall sub for your general contractor.",
      },
    ],
  },
  {
    slug: "new-construction",
    type: "NEW_CONSTRUCTION",
    name: "New Construction for Builders",
    short: "A reliable drywall sub for builders and GCs: plan takeoffs, crew scheduling, one point of contact.",
    audience: "Builders & GCs",
    headline: "A drywall sub that keeps your schedule.",
    intro:
      "Send your plans, get a takeoff-based quote within 24 hours, and work with one construction manager from hang to final walk. We confirm crew dates in writing and tell you early if anything moves.",
    includes: [
      "Plan takeoffs from PDF blueprints",
      "Hang, tape, finish, and texture",
      "Certificate of Insurance on request",
      "Punch-list visits after other trades",
      "One construction manager as your single point of contact",
    ],
    goodFit: ["Custom homes", "Spec homes and subdivisions", "Light commercial interiors"],
    faqs: [
      {
        q: "How do I get a bid?",
        a: "Upload your plans on the For Builders page. We confirm receipt within 1 hour and send the quote within 24 hours.",
      },
    ],
  },
  {
    slug: "water-damage-restoration",
    type: "WATER_DAMAGE_RESTORATION",
    name: "Water-Damage Restoration Subcontracting",
    short: "Rebuild drywall for restoration and insurance partners after dry-out — documented and on time.",
    audience: "Restoration Partners",
    headline: "The rebuild crew restoration companies can hand jobs to.",
    intro:
      "After your team finishes mitigation and dry-out, we rebuild the drywall: replace cut-out sections, match texture, and leave the room ready for paint. We document the work with photos for your file and the adjuster.",
    includes: [
      "Flood-cut and ceiling replacements",
      "Texture matching to unaffected areas",
      "Before and after photos for your claim file",
      "Scheduling around your mitigation and the homeowner",
    ],
    goodFit: ["Restoration and mitigation companies", "Insurance rebuild work", "Property managers"],
    faqs: [
      {
        q: "Can you work from our scope?",
        a: "Yes. Send the scope or estimate with photos and we will quote to it.",
      },
    ],
  },
];

/* ───────────────────────────── GA-214 FINISH LEVELS ───────────────────────────── */

export type FinishLevel = {
  level: 0 | 1 | 2 | 3 | 4 | 5;
  title: string;
  definition: string;
  whereUsed: string;
  price: "$" | "$$" | "$$$" | "$$$$";
  /** Optional real photo under /public (e.g. /finish-levels/level-4.jpg). Empty = styled placeholder slot. */
  photo: string;
};

/** Gypsum Association GA-214 levels of gypsum board finish. Text is used verbatim on /finish-levels. */
export const finishLevels: FinishLevel[] = [
  {
    level: 0,
    title: "Level 0",
    definition: "No taping, finishing, or accessories.",
    whereUsed: "Temp construction / undecided decoration",
    price: "$",
    photo: "",
  },
  {
    level: 1,
    title: "Level 1",
    definition: "Tape set in joint compound; no additional coats.",
    whereUsed: "Attics, plenums, above ceilings",
    price: "$",
    photo: "",
  },
  {
    level: 2,
    title: "Level 2",
    definition: "Tape embedded plus one coat of compound over tape and fasteners.",
    whereUsed: "Garages, tile backer / moisture-resistant board",
    price: "$$",
    photo: "",
  },
  {
    level: 3,
    title: "Level 3",
    definition: "Two coats of compound over tape and fasteners.",
    whereUsed: "Under heavy or medium texture, or heavy-grade wallcoverings",
    price: "$$",
    photo: "",
  },
  {
    level: 4,
    title: "Level 4",
    definition: "Three coats of compound over tape and fasteners; standard finish.",
    whereUsed: "Flat paint and light textures",
    price: "$$$",
    photo: "",
  },
  {
    level: 5,
    title: "Level 5",
    definition: "Full skim coat of joint compound over the entire surface.",
    whereUsed: "Glossy/semi-gloss paint, harsh/raking lighting, high-end spaces",
    price: "$$$$",
    photo: "",
  },
];

/* ───────────────────────────── SAMPLE REVIEWS ───────────────────────────── */

/** Every entry is a sample. Replace with real Google reviews (with permission) before launch. */
export const SAMPLE_REVIEW_LABEL = "Sample review — replace with real Google review.";

export const sampleReviews = {
  homeowner: [
    { quote: "Called back the same hour, quoted the next morning, and you can't find the patch.", attribution: "Homeowner review placeholder" },
    { quote: "They covered the floors, hung plastic, and cleaned up every day.", attribution: "Homeowner review placeholder" },
    { quote: "The texture on the ceiling repair matches the rest of the room.", attribution: "Homeowner review placeholder" },
  ],
  builder: [
    { quote: "One point of contact, crew showed up on the day we scheduled.", attribution: "Builder review placeholder" },
    { quote: "Takeoff and number came back fast, and the punch list got handled.", attribution: "Restoration partner review placeholder" },
  ],
} as const;

/* ───────────────────────────── GALLERY ───────────────────────────── */

export type GalleryCategory = "Drywall Repair" | "Hang & Finish" | "Texture Matching" | "Remodels & Basements" | "New Construction";

export const galleryCategories: GalleryCategory[] = [
  "Drywall Repair",
  "Hang & Finish",
  "Texture Matching",
  "Remodels & Basements",
  "New Construction",
];

export type WallScene = "hole" | "water-stain" | "crack" | "studs" | "taped" | "rough-texture" | "smooth" | "knockdown" | "orange-peel" | "basement-framed";

export type GalleryItem = {
  id: string;
  title: string;
  category: GalleryCategory;
  city: string;
  summary: string;
  /** Put real photos in /public/gallery and set these paths. Until then, illustrated placeholders render. */
  beforePhoto: string;
  afterPhoto: string;
  beforeScene: WallScene;
  afterScene: WallScene;
};

export const gallery: GalleryItem[] = [
  {
    id: "repair-doorknob",
    title: "Doorknob hole patch",
    category: "Drywall Repair",
    city: "Tulsa",
    summary: "Photo placeholder. Hole cut square, backed, taped, and feathered.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "hole",
    afterScene: "smooth",
  },
  {
    id: "repair-ceiling-leak",
    title: "Ceiling leak repair",
    category: "Drywall Repair",
    city: "Broken Arrow",
    summary: "Photo placeholder. Stained section cut out, replaced, and texture-matched.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "water-stain",
    afterScene: "knockdown",
  },
  {
    id: "repair-settlement-crack",
    title: "Settlement crack",
    category: "Drywall Repair",
    city: "Jenks",
    summary: "Photo placeholder. Crack opened, re-taped, and finished flat.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "crack",
    afterScene: "smooth",
  },
  {
    id: "hang-garage",
    title: "Garage hang & finish",
    category: "Hang & Finish",
    city: "Owasso",
    summary: "Photo placeholder. Bare studs to Level 4 finish.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "studs",
    afterScene: "smooth",
  },
  {
    id: "texture-orange-peel",
    title: "Orange peel match",
    category: "Texture Matching",
    city: "Bixby",
    summary: "Photo placeholder. Patch blended into existing orange peel.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "taped",
    afterScene: "orange-peel",
  },
  {
    id: "texture-skim-smooth",
    title: "Texture to smooth",
    category: "Texture Matching",
    city: "Tulsa",
    summary: "Photo placeholder. Heavy texture skimmed to a Level 5 smooth wall.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "rough-texture",
    afterScene: "smooth",
  },
  {
    id: "remodel-basement",
    title: "Basement finish",
    category: "Remodels & Basements",
    city: "Broken Arrow",
    summary: "Photo placeholder. Framed basement hung with moisture-resistant board and finished.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "basement-framed",
    afterScene: "smooth",
  },
  {
    id: "new-construction-home",
    title: "New home drywall",
    category: "New Construction",
    city: "Sand Springs",
    summary: "Photo placeholder. Hung, taped, and textured on the builder's schedule.",
    beforePhoto: "",
    afterPhoto: "",
    beforeScene: "studs",
    afterScene: "knockdown",
  },
];

/* ───────────────────────────── HELPERS ───────────────────────────── */

export function telHref(): string {
  return company.phone.e164 ? `tel:${company.phone.e164}` : `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/quote`;
}

export function fullAddress(): string {
  const a = company.address;
  return `${a.street}, ${a.city}, ${a.region} ${a.postalCode}`;
}

export function serviceBySlug(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function cityBySlug(slug: string): City | undefined {
  return serviceArea.find((c) => c.slug === slug);
}

/** Lists config values that still contain placeholders — shown on the /admin dashboard. */
export function unresolvedPlaceholders(): string[] {
  const issues: string[] = [];
  const check = (label: string, value: string) => {
    if (value.includes("[PLACEHOLDER") || value.includes("[COMPANY NAME]")) issues.push(label);
  };
  check("Company name", company.name);
  check("Phone (display)", company.phone.display);
  if (!company.phone.e164) issues.push("Phone (click-to-call E.164 number)");
  check("Email", company.email);
  check("Street address", company.address.street);
  check("ZIP code", company.address.postalCode);
  company.hours.forEach((h) => check("Business hours", h));
  company.team.forEach((m, i) => check(`Team member ${i + 1} name`, m.name));
  if (company.coiPath.includes("placeholder")) issues.push("Certificate of Insurance PDF");
  if (gallery.some((g) => !g.beforePhoto || !g.afterPhoto)) issues.push("Gallery job photos");
  return issues;
}
