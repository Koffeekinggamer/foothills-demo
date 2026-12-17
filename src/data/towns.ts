/** Town landing pages within about an hour of the Landrum showroom.
 *  Drive minutes are free-flow estimates (OSRM, Dec 2026) from each town center
 *  to 106 E. Rutherford St, rounded for customers. They are not live traffic.
 *  Copy rules: no em dashes, en dashes, or hyphens. No online cart language.
 *  Origin stays honest: mostly Amish made in Ohio and Indiana, and labeled when not.
 */
export interface TownPhoto { name: string; alt: string; caption: string }
export interface TownLink { href: string; label: string }
export interface Town {
  slug: string; city: string; region: 'SC' | 'NC'; crumb: string;
  h1: string; title: string; description: string;
  eyebrow: string; lede: string; blurb: string;
  driveMinutes: number; driveLabel: string;
  proofHeading: string; proof: string[];
  driveHeading: string; drive: string[];
  hero: TownPhoto; photos: TownPhoto[];
  nearby: string[]; collections: TownLink[];
}

export const COPY = {
  order: "Can't make the drive? Call {phone} or email us to order, and we ship nationwide.",
  recommend: "Buying in the showroom is what we recommend. Wood, size, and finish are easier to judge in person than in a photo.",
  lead: "Most custom orders ship in about 8 to 10 weeks. Some are ready sooner, and some take longer.",
  hours: "Monday to Saturday, 10 a.m. to 5 p.m. Closed Sunday.",
  book: "Book a visit",
  bookLede: "One hour with a Sales & Design Consultant. Please book at least 24 hours ahead.",
  photosHeading: "On the showroom floor",
  nearbyHeading: "Nearby towns",
  collectionsHeading: "Furniture to look at first",
  visitHeading: "The Landrum showroom",
};

const h1 = (city: string, region: string) => `Amish Furniture in ${city}, ${region}`;
const title = (city: string, region: string) => `${h1(city, region)} | Foothills`;
const photo = (name: string, alt: string, caption: string): TownPhoto => ({ name, alt, caption });

export const HUB = {
  slug: "areas-we-serve",
  crumb: "Areas we serve",
  h1: "Areas we serve",
  title: "Areas We Serve | Foothills Amish Furniture",
  description: "Towns within about an hour of the showroom in Landrum, SC. Compare drive times, then book a visit. We ship nationwide.",
  eyebrow: "Landrum, South Carolina",
  lede: "One showroom, in downtown Landrum. Every town below is within about an hour by car. Come see the furniture, or call and we ship nationwide.",
};

export const TOWNS: Town[] = [
  {
    slug: "amish-furniture-landrum-sc", city: "Landrum", region: "SC", crumb: "Landrum, SC",
    h1: h1("Landrum", "SC"), title: title("Landrum", "SC"),
    description: "The showroom is at 106 E. Rutherford St in Landrum, SC. See solid wood from Ohio and Indiana, book a visit, or call and we ship nationwide.",
    eyebrow: "Downtown Landrum",
    lede: "The front door is on E. Rutherford St. Most of the wood inside was built by Amish workshops in Ohio and Indiana, and you can see it today.",
    blurb: "The showroom itself, on E. Rutherford St.",
    driveMinutes: 0, driveLabel: "The showroom is in town",
    proofHeading: "Wood you can open, on your own street",
    proof: [
      "Most of the floor is solid hardwood from Ohio and Indiana: dining, bedroom, living, and office. A few pieces are not Amish made. Those are labeled, so you never have to guess.",
      "There is no online cart. Size and finish are easier to judge in the room than in a photo. If you already know the piece, call or email and we ship nationwide.",
    ],
    driveHeading: "You are already here",
    drive: [
      "The address is 106 E. Rutherford St, Landrum, SC 29356. SC 14 comes into town as Rutherford Street. Interstate 26 passes just west of the city.",
      "Hours are Monday to Saturday, 10 a.m. to 5 p.m. Sunday is closed. Tryon is about 8 minutes north on US 176. Campobello is about 10 minutes south, Inman about 20, and Columbus about 15 by NC 108 and Interstate 26.",
    ],
    hero: photo("storefront", "The Foothills Amish Furniture storefront on E. Rutherford St in downtown Landrum", "The storefront on E. Rutherford St."),
    photos: [
      photo("coll-dining-tables", "A round dark wood dining table with cross back chairs and a glass door sideboard", "Dining tables and chairs from the collection."),
      photo("coll-beds", "A solid wood bed from the Foothills bedroom collection", "Beds you can look at in the showroom."),
      photo("coll-sofas-loveseats", "Upholstered seating from the Foothills living room collection", "Sofas and loveseats. Pieces that are not Amish made are labeled."),
    ],
    nearby: ["amish-furniture-tryon-nc", "amish-furniture-campobello-sc", "amish-furniture-inman-sc", "amish-furniture-columbus-nc"],
    collections: [
      { href: "/collections/dining-tables", label: "Dining tables" },
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
      { href: "/collections/living-room-furniture", label: "Living room" },
    ],
  },
  {
    slug: "amish-furniture-greenville-sc", city: "Greenville", region: "SC", crumb: "Greenville, SC",
    h1: h1("Greenville", "SC"), title: title("Greenville", "SC"),
    description: "About 50 minutes from Falls Park in Greenville to the Landrum showroom. See solid wood in person, or call and we ship nationwide.",
    eyebrow: "From Falls Park",
    lede: "From Falls Park on the Reedy, plan on about 50 minutes. A clear drive is US 29 or Interstate 85 toward Greer, then SC 14 north.",
    blurb: "About 50 minutes from downtown, by way of Greer and SC 14.",
    driveMinutes: 48, driveLabel: "About 50 minutes",
    proofHeading: "A floor you will not find downtown",
    proof: [
      "Plenty of stores sell furniture closer to home. This floor is rooms of solid wood, most of it from Amish workshops in Ohio and Indiana. Pieces from other makers are labeled.",
      "Bring measurements and a photo of the space. We would rather you buy it after you have seen the wood. If the drive does not work, call or email and we ship nationwide.",
    ],
    driveHeading: "From Falls Park to Rutherford Street",
    drive: [
      "SC 14 becomes Rutherford Street in Landrum. The showroom is at 106 E. Rutherford St.",
      "Taylors and Travelers Rest sit on the Greenville side of that drive. Mauldin is south of downtown and still under an hour. Spartanburg is closer to the showroom if you are comparing days.",
    ],
    hero: photo("dining-showroom", "Solid wood dining tables and chairs set out on the Landrum showroom floor", "Dining rooms set out on the Landrum floor."),
    photos: [
      photo("coll-dining-sets", "A dining set from the Foothills dining collection", "Dining sets you can sit at before you decide."),
      photo("coll-bedroom-sets", "A bedroom set from the Foothills bedroom collection", "Bedroom sets in solid wood, built mostly in Ohio and Indiana."),
      photo("coll-living-room-furniture", "Living room furniture from the Foothills collection", "Living room pieces. Anything not Amish made is labeled."),
    ],
    nearby: ["amish-furniture-taylors-sc", "amish-furniture-travelers-rest-sc", "amish-furniture-mauldin-sc", "amish-furniture-greer-sc"],
    collections: [
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/beds", label: "Beds" },
      { href: "/collections/amish-office-furniture", label: "Office" },
    ],
  },
  {
    slug: "amish-furniture-spartanburg-sc", city: "Spartanburg", region: "SC", crumb: "Spartanburg, SC",
    h1: h1("Spartanburg", "SC"), title: title("Spartanburg", "SC"),
    description: "Landrum is in Spartanburg County, about 35 minutes up Interstate 26. See solid wood in person. We ship nationwide.",
    eyebrow: "Same county",
    lede: "Landrum is in the same county, about 35 minutes up the road. The floor is set up so you can sit with a piece instead of guessing from a photo.",
    blurb: "About 35 minutes north on Interstate 26, then SC 14.",
    driveMinutes: 35, driveLabel: "About 35 minutes",
    proofHeading: "Close enough to treat as a local trip",
    proof: [
      "The furniture is primarily Amish made in Ohio and Indiana, in solid hardwood. A few pieces are not. Those are labeled. We will not call every item in the building Amish.",
      "Open the drawers. Look under a table if you want. That is the reason to come. Nationwide shipping is there if you already know the piece.",
    ],
    driveHeading: "Interstate 26 north, then SC 14",
    drive: [
      "Interstate 85 Business connects the middle of town to Interstate 26. Go north to the SC 14 exit. SC 14 turns into Rutherford Street, and the door is 106 E. Rutherford St.",
      "Cowpens is nearby, east toward Gaffney, and does not have its own page. Boiling Springs is about 25 minutes. Inman is about 20, and Chesnee is about 35.",
    ],
    hero: photo("showroom-floor", "Rows of solid wood dining tables and hutches on the Landrum showroom floor under a dark tin ceiling", "The main floor, under the dark tin ceiling."),
    photos: [
      photo("coll-dining-chairs", "Dining chairs from the Foothills dining collection", "Dining chairs you can pull out and sit in."),
      photo("coll-dressers", "A dresser from the Foothills bedroom collection", "Dressers in solid wood, most of them Amish made."),
      photo("coll-occasional-tables", "Occasional tables from the Foothills living room collection", "Smaller tables. Labels mark anything not Amish made."),
    ],
    nearby: ["amish-furniture-inman-sc", "amish-furniture-chesnee-sc", "amish-furniture-boiling-springs-sc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/dining-chairs", label: "Dining chairs" },
      { href: "/collections/dressers", label: "Dressers" },
      { href: "/collections/amish-outdoor-furniture", label: "Outdoor" },
    ],
  },
  {
    slug: "amish-furniture-greer-sc", city: "Greer", region: "SC", crumb: "Greer, SC",
    h1: h1("Greer", "SC"), title: title("Greer", "SC"),
    description: "Follow SC 14 north from Greer and the Landrum showroom is about 30 minutes away. See the wood, or call and we ship nationwide.",
    eyebrow: "Straight up SC 14",
    lede: "Stay on SC 14 north and you are at the door in about 30 minutes. No interstate is required.",
    blurb: "About 30 minutes. SC 14 runs straight to Rutherford Street.",
    driveMinutes: 30, driveLabel: "About 30 minutes",
    proofHeading: "One road, half an hour",
    proof: [
      "The showroom at the end of SC 14 is full of solid wood, primarily Amish made in Ohio and Indiana. Some pieces are from other makers, and those are labeled.",
      "If you are near the Greenville Spartanburg airport, you are already on the way. The airport sits by Greer, and SC 14 continues north.",
    ],
    driveHeading: "SC 14, all the way in",
    drive: [
      "In Landrum that highway is Rutherford Street. Park and you are at 106 E. Rutherford St.",
      "Taylors is south on US 29, about 35 minutes from the showroom if you start there. Duncan and Lyman each take about 35 minutes by SC 292 and US 176.",
    ],
    hero: photo("showroom-interior", "Dining and living furniture arranged on the Landrum showroom floor", "Showroom rooms at the end of SC 14."),
    photos: [
      photo("coll-dining-benches", "A dining bench from the Foothills dining collection", "Dining benches, built to sit with the tables."),
      photo("coll-nightstands", "Nightstands from the Foothills bedroom collection", "Nightstands you can match to a bed in person."),
      photo("coll-office-tables", "Office tables from the Foothills office collection", "Office tables. The ones that are not Amish made are labeled."),
    ],
    nearby: ["amish-furniture-duncan-sc", "amish-furniture-lyman-sc", "amish-furniture-landrum-sc", "amish-furniture-spartanburg-sc"],
    collections: [
      { href: "/collections/dining-benches", label: "Dining benches" },
      { href: "/collections/amish-bedroom-furniture", label: "Bedroom" },
      { href: "/collections/living-room-furniture", label: "Living room" },
    ],
  },
  {
    slug: "amish-furniture-asheville-nc", city: "Asheville", region: "NC", crumb: "Asheville, NC",
    h1: h1("Asheville", "NC"), title: title("Asheville", "NC"),
    description: "About an hour from downtown Asheville to the Landrum showroom, or 45 minutes from the south side. Book a visit. We ship nationwide.",
    eyebrow: "Down Interstate 26",
    lede: "Give yourself about an hour from downtown on Interstate 26. The south side of the city, near the airport, is closer to 45 minutes.",
    blurb: "About an hour from downtown on Interstate 26. Closer from the south side.",
    driveMinutes: 61, driveLabel: "About an hour from downtown",
    proofHeading: "The photos come from a real floor",
    proof: [
      "Most of the wood furniture is Amish made in Ohio and Indiana. Some of it is not, including pieces you should not assume are from an Amish shop, and those are labeled.",
      "Live edge tables, reclaimed tops, and plain solid wood sets share the same floor. If a piece has to fit a mountain room, seeing it is worth the drive.",
      "If you cannot make the hour, call or email. We ship nationwide.",
    ],
    driveHeading: "Interstate 26 south to SC 14",
    drive: [
      "From downtown, take Interstate 240 to Interstate 26 south, then SC 14. The showroom is at 106 E. Rutherford St, where SC 14 is Rutherford Street.",
      "Hendersonville is the city you pass, about 35 minutes from the showroom, and a shorter first trip if you want one. Fletcher sits on the same interstate.",
    ],
    hero: photo("live-edge-dining", "A live edge walnut dining table with a blue resin center, a bench, and upholstered chairs in the Landrum showroom", "A live edge table on the Landrum floor."),
    photos: [
      photo("live-edge-slabs", "Live edge wood slabs standing in the Foothills showroom", "Slabs you can look at before a table is built."),
      photo("live-edge-desk", "A live edge desk in the Foothills showroom", "A live edge desk. Labels cover what is not Amish made."),
      photo("coll-reclaimed-wood-dining-furniture", "Reclaimed wood dining furniture from the Foothills collection", "Reclaimed wood dining, mostly from shops in Ohio and Indiana."),
    ],
    nearby: ["amish-furniture-fletcher-nc", "amish-furniture-hendersonville-nc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/reclaimed-wood-dining-furniture", label: "Reclaimed wood dining" },
      { href: "/pages/live-edge-furniture", label: "Live edge" },
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
    ],
  },
  {
    slug: "amish-furniture-taylors-sc", city: "Taylors", region: "SC", crumb: "Taylors, SC",
    h1: h1("Taylors", "SC"), title: title("Taylors", "SC"),
    description: "About 35 minutes from Taylors, toward Greer and then north on SC 14, to the Landrum showroom. We ship nationwide.",
    eyebrow: "Between two cities",
    lede: "US 29 runs between Greenville and Greer here. Head north and the showroom is about 35 minutes away.",
    blurb: "About 35 minutes. US 29, then SC 101 over to SC 14.",
    driveMinutes: 36, driveLabel: "About 35 minutes",
    proofHeading: "The wood is farther up the road",
    proof: [
      "Ordinary furniture retail is close by. The Amish made wood is in Landrum: solid hardwood from Ohio and Indiana, plus pieces that are not Amish made and are labeled.",
      "Bring the room size. Finishes are easier to compare side by side than on a screen. Call or email when you cannot get here. We ship nationwide.",
    ],
    driveHeading: "US 29, then over to SC 14",
    drive: [
      "The shorter local roads are US 29, then SC 101 across to SC 14. Through Greer on SC 14 the whole way is simpler, and it can run a little longer than 35 minutes.",
      "Greer is the next town north and about 30 minutes from the showroom. Greenville is the other way, about 50 minutes. Travelers Rest is west, about 40.",
    ],
    hero: photo("bedroom-showroom", "Bedroom furniture on display in the Landrum showroom", "Bedroom furniture on the Landrum floor."),
    photos: [
      photo("coll-buffets", "A buffet from the Foothills dining collection", "Buffets and side pieces you can see with the tables."),
      photo("coll-chest-of-drawers", "A chest of drawers from the Foothills bedroom collection", "Chests in solid wood, most of them Amish made."),
      photo("coll-bookcases-book-cabinets", "Bookcases from the Foothills collection", "Bookcases. Labels identify pieces that are not Amish made."),
    ],
    nearby: ["amish-furniture-greer-sc", "amish-furniture-greenville-sc", "amish-furniture-travelers-rest-sc", "amish-furniture-mauldin-sc"],
    collections: [
      { href: "/collections/buffets", label: "Buffets" },
      { href: "/collections/nightstands", label: "Nightstands" },
      { href: "/collections/sofas-loveseats", label: "Sofas" },
    ],
  },
  {
    slug: "amish-furniture-hendersonville-nc", city: "Hendersonville", region: "NC", crumb: "Hendersonville, NC",
    h1: h1("Hendersonville", "NC"), title: title("Hendersonville", "NC"),
    description: "About 35 minutes south from Hendersonville to the Landrum showroom. See solid wood in person. We ship nationwide.",
    eyebrow: "Just up the interstate",
    lede: "Main Street to US 64, then Interstate 26 south, is about 35 minutes. SC 14 is the short hop into downtown Landrum after that.",
    blurb: "About 35 minutes south on Interstate 26, then SC 14.",
    driveMinutes: 38, driveLabel: "About 35 minutes",
    proofHeading: "The closest city north of the door",
    proof: [
      "Solid wood, finished before it reaches Landrum, so you can see the color in the room and not only on a chip. It is primarily Amish made in Ohio and Indiana. Pieces that are not Amish made are labeled.",
      "Laurel Park, on the west side of town, does not have its own page. Flat Rock is just south. The showroom is the next stop, across the state line.",
    ],
    driveHeading: "US 64 to the interstate, then SC 14",
    drive: [
      "From Main Street, US 64 takes you to Interstate 26. Go south, take the SC 14 exit, and follow Rutherford Street to 106 E. Rutherford St.",
      "Asheville is farther up the interstate, about an hour from Landrum if you start downtown there. Travelers Rest is west of the interstate, a different 40 minute trip.",
    ],
    hero: photo("showroom-living", "Sofas, chairs, and occasional tables in the Landrum showroom living area", "Living room furniture in the Landrum showroom."),
    photos: [
      photo("coll-hutches", "A hutch from the Foothills dining collection", "Hutches you can open and look inside."),
      photo("coll-bedroom-armoires-wardrobes", "An armoire from the Foothills bedroom collection", "Armoires and wardrobes in solid wood."),
      photo("coll-entertainment-centers", "An entertainment center from the Foothills living room collection", "Entertainment centers. The floor label says if a piece is not Amish made."),
    ],
    nearby: ["amish-furniture-flat-rock-nc", "amish-furniture-fletcher-nc", "amish-furniture-asheville-nc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/hutches", label: "Hutches" },
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
      { href: "/collections/amish-office-furniture", label: "Office" },
    ],
  },
  {
    slug: "amish-furniture-boiling-springs-sc", city: "Boiling Springs", region: "SC", crumb: "Boiling Springs, SC",
    h1: h1("Boiling Springs", "SC"), title: title("Boiling Springs", "SC"),
    description: "About 25 minutes from Boiling Springs to Landrum, via Interstate 26 and SC 14. Book a visit. We ship nationwide.",
    eyebrow: "A short hop",
    lede: "Twenty five minutes is the whole trip: SC 9 to Interstate 26, then SC 14.",
    blurb: "About 25 minutes, one of the shorter drives.",
    driveMinutes: 26, driveLabel: "About 25 minutes",
    proofHeading: "Short enough to come see it",
    proof: [
      "That drive reaches Amish made solid wood. The workshops are in Ohio and Indiana. The floor is in Landrum. A few items are not Amish made, and they are labeled rather than folded into the rest.",
      "Come sit at the table. If you already did and need another piece later, call or email and we ship nationwide.",
    ],
    driveHeading: "SC 9 to Interstate 26, then SC 14",
    drive: [
      "Take SC 9 toward Interstate 26. SC 292 is the short connector. Go north to SC 14, which becomes Rutherford Street. The door is 106 E. Rutherford St.",
      "Spartanburg is the larger city just south, about 35 minutes from the same showroom. Inman and Campobello are closer. Gaffney is east, about 55 minutes.",
    ],
    hero: photo("showroom-floor-2", "Another view of dining sets lined up on the Landrum showroom floor", "Dining sets lined up on the showroom floor."),
    photos: [
      photo("p-amish-reclaimed-barnwood-1869-dining-collection-0", "A reclaimed barnwood dining table with a bench, from the Foothills collection", "A reclaimed barnwood table you can see before you order."),
      photo("coll-bedroom-accent-furniture", "Bedroom accent furniture from the Foothills collection", "Smaller bedroom pieces in solid wood."),
      photo("coll-living-room-chairs-recliners", "Living room chairs from the Foothills collection", "Living room chairs. The label tells you if a piece is Amish made."),
    ],
    nearby: ["amish-furniture-inman-sc", "amish-furniture-campobello-sc", "amish-furniture-spartanburg-sc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/dining-tables", label: "Dining tables" },
      { href: "/collections/beds", label: "Beds" },
      { href: "/collections/poly-outdoor-chairs", label: "Poly outdoor chairs" },
    ],
  },
  {
    slug: "amish-furniture-mauldin-sc", city: "Mauldin", region: "SC", crumb: "Mauldin, SC",
    h1: h1("Mauldin", "SC"), title: title("Mauldin", "SC"),
    description: "About 55 minutes from Mauldin, US 276 to Interstate 85 and then SC 14, to the Landrum showroom. We ship nationwide.",
    eyebrow: "South of Greenville",
    lede: "Set aside about 55 minutes. The measured drive is US 276 to Interstate 85, then SC 14 north.",
    blurb: "About 55 minutes. US 276 to Interstate 85, then SC 14 north.",
    driveMinutes: 55, driveLabel: "About 55 minutes",
    proofHeading: "Worth seeing before you order from a photo",
    proof: [
      "Most of this furniture is Amish made in Ohio and Indiana, solid wood, finished in a way a screen does not show. The pieces that are not Amish made are labeled.",
      "If you can spare a late morning, book an hour so someone can stay with you. If you cannot, call or email. We ship nationwide.",
    ],
    driveHeading: "US 276, Interstate 85, SC 14",
    drive: [
      "Rutherford Street is SC 14 once you are in Landrum. The showroom is at 106 E. Rutherford St.",
      "Simpsonville is a few minutes farther, about an hour. Greenville is closer, about 50 minutes. Taylors is about 35 minutes from Landrum if you are already up that way.",
    ],
    hero: photo("showroom-wide", "A wide view of the Landrum showroom floor with dining and living furniture", "A wide view of dining and living furniture."),
    photos: [
      photo("p-barrel-amish-solid-wood-dining-collection-0", "A solid wood dining collection table from Foothills", "A solid wood dining table from the Amish made collections."),
      photo("coll-chests-trunks", "A chest from the Foothills living room collection", "Chests and trunks for the rooms between dining and bedroom."),
      photo("coll-desks", "A desk from the Foothills office collection", "Desks. If a piece is not Amish made, the label says so."),
    ],
    nearby: ["amish-furniture-simpsonville-sc", "amish-furniture-greenville-sc", "amish-furniture-taylors-sc", "amish-furniture-greer-sc"],
    collections: [
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/living-room-furniture", label: "Living room" },
      { href: "/collections/desks", label: "Desks" },
    ],
  },
  {
    slug: "amish-furniture-simpsonville-sc", city: "Simpsonville", region: "SC", crumb: "Simpsonville, SC",
    h1: h1("Simpsonville", "SC"), title: title("Simpsonville", "SC"),
    description: "About an hour from Simpsonville to the Landrum showroom, by Interstate 385, Interstate 85, and SC 14. We ship nationwide.",
    eyebrow: "The far end of the drive",
    lede: "An hour is a real trip. Interstate 385, Interstate 85, and SC 14 still get you to the same door.",
    blurb: "About an hour, by Interstate 385, Interstate 85, and SC 14.",
    driveMinutes: 58, driveLabel: "About an hour",
    proofHeading: "Plain talk about what is at the end",
    proof: [
      "The showroom sells solid wood that is primarily Amish made in Ohio and Indiana. It also sells some pieces that are not Amish made. Those are labeled. See both before you decide.",
      "If you already know the piece, call or email. We ship nationwide. Coming in is still the better first step when a table has to fit a specific room.",
    ],
    driveHeading: "Interstate 385 to Interstate 85, then SC 14",
    drive: [
      "SC 14 and SC 417 get you to Interstate 385. Go north to Interstate 85, then SC 14 again, the same number, north into Landrum.",
      "That road becomes Rutherford Street. The address is 106 E. Rutherford St. Woodruff, to the northwest, does not have its own page. Mauldin is about 55 minutes, and Greenville about 50.",
    ],
    hero: photo("hero-living", "A living room arrangement in the Landrum showroom, with seating and tables under tall windows", "Living room seating under the tall windows."),
    photos: [
      photo("p-almanzo-amish-reclaimed-wood-dining-collection-0", "A reclaimed wood dining table from the Foothills collection", "Reclaimed wood dining you can stand next to."),
      photo("coll-curio-cabinets", "A curio cabinet from the Foothills collection", "Curio cabinets in the showroom."),
      photo("coll-file-cabinets", "A file cabinet from the Foothills office collection", "Office file cabinets. Labels mark what is not Amish made."),
    ],
    nearby: ["amish-furniture-mauldin-sc", "amish-furniture-greenville-sc", "amish-furniture-taylors-sc"],
    collections: [
      { href: "/collections/dining-benches", label: "Dining benches" },
      { href: "/collections/dressers", label: "Dressers" },
      { href: "/collections/occasional-tables", label: "Occasional tables" },
    ],
  },
  {
    slug: "amish-furniture-gaffney-sc", city: "Gaffney", region: "SC", crumb: "Gaffney, SC",
    h1: h1("Gaffney", "SC"), title: title("Gaffney", "SC"),
    description: "About 55 minutes west from Gaffney to the Landrum showroom. See solid wood in person, or call and we ship nationwide.",
    eyebrow: "Cherokee County",
    lede: "The peach water tower is the landmark everyone uses. The showroom is about 55 minutes west of it.",
    blurb: "About 55 minutes west, through Interstate 85 and Interstate 26.",
    driveMinutes: 54, driveLabel: "About 55 minutes",
    proofHeading: "West of the water tower",
    proof: [
      "This is the seat of Cherokee County. The furniture is in Landrum, primarily made in Ohio and Indiana, in solid wood.",
      "Some pieces on that floor are not Amish made. They are labeled, the same as they are for everyone else. Book an hour and a specialist will stay with you.",
    ],
    driveHeading: "Interstate 85, SC 11, Interstate 26, SC 14",
    drive: [
      "The measured route uses US 29 out of town, then SC 11, the Cherokee Foothills Scenic Highway, then Interstate 85 and Interstate 26, and finally SC 14.",
      "Rutherford Street is that last road. The showroom is at 106 E. Rutherford St. Spartanburg is about 35 minutes if you started there. Boiling Springs is about 25.",
    ],
    hero: photo("collection-dining", "Dining furniture from the Foothills collection, shown as a set", "Dining furniture from the Landrum collection."),
    photos: [
      photo("p-amish-arts-and-crafts-pub-dining-collection-0", "An arts and crafts dining set from the Foothills collection", "An arts and crafts dining set you can see assembled."),
      photo("coll-office-chairs", "An office chair from the Foothills office collection", "Office chairs. The label on the piece says if it is Amish made."),
      photo("tile-outdoor", "A porch swing on a wooden deck, from the Foothills outdoor collection", "Outdoor seating, including poly pieces made to stay outside."),
    ],
    nearby: ["amish-furniture-spartanburg-sc", "amish-furniture-boiling-springs-sc", "amish-furniture-greer-sc"],
    collections: [
      { href: "/collections/dining-chairs", label: "Dining chairs" },
      { href: "/collections/amish-bedroom-furniture", label: "Bedroom" },
      { href: "/collections/amish-outdoor-furniture", label: "Outdoor" },
    ],
  },
  {
    slug: "amish-furniture-travelers-rest-sc", city: "Travelers Rest", region: "SC", crumb: "Travelers Rest, SC",
    h1: h1("Travelers Rest", "SC"), title: title("Travelers Rest", "SC"),
    description: "About 40 minutes from Travelers Rest to the Landrum showroom. See solid wood in person. We ship nationwide.",
    eyebrow: "Off the trail",
    lede: "Leave the Swamp Rabbit Trail for a separate errand. The showroom is about 40 minutes away, by US 25, SC 414, SC 101, and SC 14.",
    blurb: "About 40 minutes, by US 25, SC 414, SC 101, and SC 14.",
    driveMinutes: 41, driveLabel: "About 40 minutes",
    proofHeading: "Not part of the downtown walk",
    proof: [
      "Downtown is on US 25. The showroom is in Landrum, and the wood there is primarily Amish made in Ohio and Indiana. A portion of the floor is not Amish made. Those pieces are labeled.",
      "Come for the part a photo cannot do: the weight of a drawer, and one stain next to another. Call or email if you need to order without the drive. We ship nationwide.",
    ],
    driveHeading: "US 25 to SC 414, SC 101, and SC 14",
    drive: [
      "Leave town on US 25, Poinsett Highway, then SC 414 and SC 101 over to SC 14. SC 14 is Rutherford Street in Landrum. The showroom is at 106 E. Rutherford St.",
      "Greenville is south and about 50 minutes from the showroom. Taylors and Greer are east, about 35 and 30 minutes from Landrum.",
    ],
    hero: photo("dining-chairs-room", "Dining chairs pulled up to solid wood tables in a Landrum showroom room", "Dining chairs pulled up to solid wood tables."),
    photos: [
      photo("coll-islands", "A kitchen island from the Foothills collection", "Islands you can walk around in the showroom."),
      photo("coll-rockers-gliders", "Rockers and gliders from the Foothills collection", "Rockers and gliders, indoors, ready to sit in."),
      photo("coll-poly-outdoor-chairs", "Poly outdoor chairs from the Foothills outdoor collection", "Poly outdoor chairs made for weather."),
    ],
    nearby: ["amish-furniture-greenville-sc", "amish-furniture-taylors-sc", "amish-furniture-greer-sc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/dining-tables", label: "Dining tables" },
      { href: "/collections/living-room-furniture", label: "Living room" },
      { href: "/collections/amish-office-furniture", label: "Office" },
    ],
  },
  {
    slug: "amish-furniture-tryon-nc", city: "Tryon", region: "NC", crumb: "Tryon, NC",
    h1: h1("Tryon", "NC"), title: title("Tryon", "NC"),
    description: "About 8 minutes south from Tryon on US 176 to the Landrum showroom. See solid wood, or call and we ship nationwide.",
    eyebrow: "Next town north",
    lede: "Eight minutes south on US 176, about 4 miles, and you are on E. Rutherford St.",
    blurb: "About 8 minutes south on US 176, just across the state line.",
    driveMinutes: 8, driveLabel: "About 8 minutes",
    proofHeading: "The closest North Carolina town to the floor",
    proof: [
      "The two towns share a road and little else in the way of furniture stores. The showroom is full of solid wood, primarily Amish made in Ohio and Indiana. A few pieces are not Amish made. Those are labeled.",
      "There is no reason to choose from a photograph. Come sit down. If you already know the piece, call or email and we ship nationwide.",
    ],
    driveHeading: "US 176, straight into Landrum",
    drive: [
      "Stay on US 176 south. It becomes the road into downtown Landrum. The showroom is at 106 E. Rutherford St, which is SC 14 once you are in town.",
      "Columbus, the Polk County seat, is about 15 minutes from the showroom. Saluda is west, up on the ridge, about 25 minutes. Campobello is about 10 minutes past Landrum.",
    ],
    hero: photo("store-exterior", "The Foothills Amish Furniture sign and awning on the brick storefront in downtown Landrum", "The storefront, a few minutes down US 176."),
    photos: [
      photo("wood-closeup", "Close up of a hand finished solid wood tabletop", "A tabletop you can see in daylight."),
      photo("stain-samples", "Wood and stain sample blocks in the Landrum showroom", "Stain samples for comparing color in person."),
      photo("leather-sofa", "A dark leather sofa in the Foothills showroom", "Leather seating. If a piece is not Amish made, it is labeled."),
    ],
    nearby: ["amish-furniture-landrum-sc", "amish-furniture-columbus-nc", "amish-furniture-saluda-nc", "amish-furniture-campobello-sc"],
    collections: [
      { href: "/collections/dining-tables", label: "Dining tables" },
      { href: "/collections/beds", label: "Beds" },
      { href: "/collections/living-room-furniture", label: "Living room" },
    ],
  },
  {
    slug: "amish-furniture-campobello-sc", city: "Campobello", region: "SC", crumb: "Campobello, SC",
    h1: h1("Campobello", "SC"), title: title("Campobello", "SC"),
    description: "About 10 minutes north from Campobello on US 176 to the Landrum showroom. Book a visit. We ship nationwide.",
    eyebrow: "Next town south",
    lede: "Head north on US 176 and the showroom is about 10 minutes away.",
    blurb: "About 10 minutes north on US 176.",
    driveMinutes: 10, driveLabel: "About 10 minutes",
    proofHeading: "The next town already has the floor",
    proof: [
      "Landrum is the next town north, and the showroom holds solid wood that is primarily Amish made in Ohio and Indiana. Pieces from other makers are labeled on the floor.",
      "A 10 minute drive is easier than guessing a finish from a photo. Call or email if you cannot come. We ship nationwide.",
    ],
    driveHeading: "US 176 north",
    drive: [
      "US 176 runs straight into downtown Landrum. The address is 106 E. Rutherford St. Interstate 26 is just west if you would rather come in on SC 14. US 176 is the direct road.",
      "Inman is south, about 20 minutes from the showroom. Tryon is the other direction, about 8 minutes past Landrum into North Carolina.",
    ],
    hero: photo("showroom-012", "Furniture arranged along the Landrum showroom floor", "Furniture arranged along the showroom floor."),
    photos: [
      photo("fabric-sofa", "An upholstered sofa in the Foothills showroom", "Upholstered seating. Labels mark pieces that are not Amish made."),
      photo("living-sofa", "A sofa styled with tables in a living room setting", "A sofa you can sit on before you decide."),
      photo("design-consult", "A specialist and customers looking at furniture together in the showroom", "Time with a specialist, which is what a booking holds."),
    ],
    nearby: ["amish-furniture-landrum-sc", "amish-furniture-inman-sc", "amish-furniture-tryon-nc", "amish-furniture-spartanburg-sc"],
    collections: [
      { href: "/collections/dining-chairs", label: "Dining chairs" },
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
      { href: "/collections/sofas-loveseats", label: "Sofas" },
    ],
  },
  {
    slug: "amish-furniture-columbus-nc", city: "Columbus", region: "NC", crumb: "Columbus, NC",
    h1: h1("Columbus", "NC"), title: title("Columbus", "NC"),
    description: "About 15 minutes south from Columbus by NC 108 and Interstate 26 to the Landrum showroom. We ship nationwide.",
    eyebrow: "Polk County seat",
    lede: "The courthouse is here. The furniture is about 15 minutes south, by NC 108 and Interstate 26, roughly 8 miles.",
    blurb: "About 15 minutes. NC 108 to Interstate 26, then SC 14.",
    driveMinutes: 14, driveLabel: "About 15 minutes",
    proofHeading: "One short interstate hop",
    proof: [
      "The solid wood is in Landrum: primarily Amish made in Ohio and Indiana, brought down so you can open a drawer and compare stains. Anything that is not Amish made is labeled.",
      "Fifteen minutes is still a local errand. We would rather you buy it after you have seen it. Phone and email orders ship nationwide.",
    ],
    driveHeading: "NC 108, Interstate 26, SC 14",
    drive: [
      "NC 108 takes you to Interstate 26. Go south to the SC 14 exit. SC 14 is Rutherford Street in Landrum, and the showroom is at 106 E. Rutherford St.",
      "Tryon is between here and the state line, about 8 minutes from the showroom if you started there. Saluda is west, about 25 minutes. Lake Lure is east, about 40.",
    ],
    hero: photo("showroom-014", "Another angle of the Landrum showroom, with wood furniture set out in rows", "Showroom rows a short hop down the interstate."),
    photos: [
      photo("tile-bedroom", "A bedroom set in the Landrum showroom", "Bedroom furniture you can walk around."),
      photo("tile-office", "A desk and chair in the Landrum showroom", "Office furniture on the same floor as the dining sets."),
      photo("tile-live-edge", "A live edge tabletop in the Foothills showroom", "A live edge top. The label matches what we tell you."),
    ],
    nearby: ["amish-furniture-tryon-nc", "amish-furniture-saluda-nc", "amish-furniture-landrum-sc", "amish-furniture-lake-lure-nc"],
    collections: [
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/amish-bedroom-furniture", label: "Bedroom" },
      { href: "/collections/amish-office-furniture", label: "Office" },
    ],
  },
  {
    slug: "amish-furniture-inman-sc", city: "Inman", region: "SC", crumb: "Inman, SC",
    h1: h1("Inman", "SC"), title: title("Inman", "SC"),
    description: "About 20 minutes north from Inman on US 176 to the Landrum showroom. See solid wood. We ship nationwide.",
    eyebrow: "Up US 176",
    lede: "US 176 runs north through Campobello and into Landrum. The showroom is about 20 minutes that way.",
    blurb: "About 20 minutes north on US 176.",
    driveMinutes: 20, driveLabel: "About 20 minutes",
    proofHeading: "Closer than downtown Spartanburg",
    proof: [
      "You are in the middle of the county, closer to Landrum than downtown Spartanburg is. The furniture is solid wood, primarily Amish made in Ohio and Indiana. Some pieces are not, and those are labeled.",
      "Twenty minutes is worth it if you want to see the wood. If you already chose, call or email and we ship nationwide.",
    ],
    driveHeading: "US 176 north through Campobello",
    drive: [
      "From here, US 176 is the measured route and the simpler one. You can also reach Interstate 26 and come off at SC 14. The showroom is at 106 E. Rutherford St.",
      "Campobello is the town you pass, about 10 minutes from the showroom. Boiling Springs is southeast, about 25 minutes by the interstate. Spartanburg is about 35.",
    ],
    hero: photo("showroom-033", "Dining and case pieces on the Landrum showroom floor", "Case pieces and tables on the showroom floor."),
    photos: [
      photo("associate-counter", "A sales associate at the showroom counter in Landrum", "The counter where a visit starts."),
      photo("contact-counter", "The showroom counter where visitors check in", "Another view of that counter. A person answers, not a recording."),
      photo("hardware-knobs", "Black knobs on a glass front solid wood cabinet", "Hardware you can compare on the cabinet."),
    ],
    nearby: ["amish-furniture-campobello-sc", "amish-furniture-landrum-sc", "amish-furniture-boiling-springs-sc", "amish-furniture-spartanburg-sc"],
    collections: [
      { href: "/collections/buffets", label: "Buffets" },
      { href: "/collections/dressers", label: "Dressers" },
      { href: "/collections/dining-benches", label: "Dining benches" },
    ],
  },
  {
    slug: "amish-furniture-saluda-nc", city: "Saluda", region: "NC", crumb: "Saluda, NC",
    h1: h1("Saluda", "NC"), title: title("Saluda", "NC"),
    description: "About 25 minutes from Saluda, down to Interstate 26 and SC 14, to the Landrum showroom. We ship nationwide.",
    eyebrow: "Down off the ridge",
    lede: "The old Saluda Grade is the steep part. Once you are off the ridge, the showroom is about 25 minutes, mostly interstate, about 16 miles.",
    blurb: "About 25 minutes, down off the ridge to Interstate 26.",
    driveMinutes: 24, driveLabel: "About 25 minutes",
    proofHeading: "A simple drive once you are off the ridge",
    proof: [
      "The furniture is not built up here, and the showroom is not up here either. The wood in Landrum is primarily Amish made in Ohio and Indiana. A smaller share is not Amish made, and those pieces are labeled.",
      "Come see the piece. Phone and email orders still ship nationwide.",
    ],
    driveHeading: "Off the ridge to Interstate 26, then SC 14",
    drive: [
      "Local roads drop you onto Interstate 26. Go south, exit at SC 14, and follow Rutherford Street to 106 E. Rutherford St.",
      "Tryon is east and lower, about 8 minutes from the showroom if you started there. Columbus, the county seat, is about 15 minutes. Hendersonville is about 35.",
    ],
    hero: photo("showroom-075", "A furnished corner of the Landrum showroom", "A furnished corner of the showroom."),
    photos: [
      photo("live-edge-outdoor", "Outdoor wood furniture beside the showroom collection", "Wood meant for outside, shown with the indoor pieces."),
      photo("craft-kitchen", "Amish built cabinetry and dining furniture shown together", "Cabinetry and dining wood. The label says what is Amish made."),
      photo("dec-sale-dining", "A solid wood dining table and chairs from the Foothills collection", "A dining set you can measure against your room."),
    ],
    nearby: ["amish-furniture-tryon-nc", "amish-furniture-columbus-nc", "amish-furniture-landrum-sc", "amish-furniture-hendersonville-nc"],
    collections: [
      { href: "/collections/reclaimed-wood-dining-furniture", label: "Reclaimed wood dining" },
      { href: "/pages/live-edge-furniture", label: "Live edge" },
      { href: "/collections/dining-tables", label: "Dining tables" },
    ],
  },
  {
    slug: "amish-furniture-lyman-sc", city: "Lyman", region: "SC", crumb: "Lyman, SC",
    h1: h1("Lyman", "SC"), title: title("Lyman", "SC"),
    description: "About 35 minutes from Lyman to Landrum by SC 292 and US 176. Book a visit. We ship nationwide.",
    eyebrow: "Beside Duncan",
    lede: "Duncan is the town next door, between Greer and Spartanburg. From here the showroom is about 35 minutes, by SC 292 and US 176.",
    blurb: "About 35 minutes. SC 292 to US 176, then north.",
    driveMinutes: 33, driveLabel: "About 35 minutes",
    proofHeading: "A different trip from the interstate stores",
    proof: [
      "A lot of ordinary retail sits along the interstate. This showroom is north, in Landrum. The wood is primarily Amish made in Ohio and Indiana. Pieces from other makers are labeled.",
      "Compare two finishes side by side before you buy. If the day does not work, call or email. We ship nationwide.",
    ],
    driveHeading: "SC 292 to US 176",
    drive: [
      "The measured drive uses SC 292, then US 176 north. The showroom is at 106 E. Rutherford St, where SC 14 comes through downtown. US 176 and SC 14 meet there.",
      "Duncan is the same drive time from the showroom. Greer is about 30 minutes on SC 14 if you start there. Spartanburg is about 35 minutes by Interstate 26.",
    ],
    hero: photo("room-dining", "A dining table with a bench and chairs in the Landrum showroom", "A dining table with a bench and chairs."),
    photos: [
      photo("dec-sale-bed", "A solid wood bed from the Foothills bedroom collection", "A bed you can see built, not only listed."),
      photo("dec-sale-dresser", "A solid wood dresser from the Foothills collection", "A dresser in solid wood, most of this work Amish made."),
      photo("dec-sale-sideboard", "A solid wood sideboard from the Foothills dining collection", "A sideboard. Labels cover anything not Amish made."),
    ],
    nearby: ["amish-furniture-duncan-sc", "amish-furniture-greer-sc", "amish-furniture-spartanburg-sc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/beds", label: "Beds" },
      { href: "/collections/hutches", label: "Hutches" },
    ],
  },
  {
    slug: "amish-furniture-duncan-sc", city: "Duncan", region: "SC", crumb: "Duncan, SC",
    h1: h1("Duncan", "SC"), title: title("Duncan", "SC"),
    description: "About 35 minutes north from Duncan by SC 292 and US 176 to the Landrum showroom. We ship nationwide.",
    eyebrow: "Beside Lyman",
    lede: "Lyman is the neighbor on your shoulder. The showroom is about 35 minutes north of both towns.",
    blurb: "About 35 minutes north, by SC 292 and US 176.",
    driveMinutes: 36, driveLabel: "About 35 minutes",
    proofHeading: "North of the corridor",
    proof: [
      "Greer and Spartanburg are handy, and neither has this floor. Landrum does. The furniture is solid wood, primarily Amish made in Ohio and Indiana, with pieces that are not Amish made labeled in plain sight.",
      "A half hour north is the whole ask. Nationwide shipping covers a later order, by phone or email, once you know what you want.",
    ],
    driveHeading: "SC 292, then US 176 north",
    drive: [
      "The measured route follows SC 292 to US 176 and stays on US 176 toward Landrum. The showroom is at 106 E. Rutherford St. SC 14 is the other way in, up through Greer.",
      "Lyman is the same drive time. Greer is about 30 minutes from Landrum on SC 14. Inman is about 20 minutes from the store if you are already up that way.",
    ],
    hero: photo("room-bedroom", "A hardwood bedroom with a sleigh bed, chest, and dresser in the showroom", "A bedroom with a sleigh bed, chest, and dresser."),
    photos: [
      photo("dec-sale-hero", "A wide photograph of furniture styled for the Foothills showroom", "Furniture styled the way it sits on the floor."),
      photo("coll-wine-cabinets", "A wine cabinet from the Foothills dining collection", "Wine cabinets in solid wood."),
      photo("coll-credenzas", "A credenza from the Foothills office collection", "Credenzas. If one is not Amish made, the label says so."),
    ],
    nearby: ["amish-furniture-lyman-sc", "amish-furniture-greer-sc", "amish-furniture-spartanburg-sc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
      { href: "/collections/desks", label: "Desks" },
      { href: "/collections/dining-chairs", label: "Dining chairs" },
    ],
  },
  {
    slug: "amish-furniture-flat-rock-nc", city: "Flat Rock", region: "NC", crumb: "Flat Rock, NC",
    h1: h1("Flat Rock", "NC"), title: title("Flat Rock", "NC"),
    description: "About 35 minutes south from Flat Rock by US 25 and Interstate 26 to the Landrum showroom. We ship nationwide.",
    eyebrow: "South of Hendersonville",
    lede: "The Carl Sandburg Home is the stop people know. The showroom is about 35 minutes farther south, by US 25 and Interstate 26.",
    blurb: "About 35 minutes south. US 25 to Interstate 26, then SC 14.",
    driveMinutes: 35, driveLabel: "About 35 minutes",
    proofHeading: "Quiet road, furniture farther south",
    proof: [
      "The Sandburg home is the landmark, not a furniture floor. Most of the wood in Landrum is Amish made in Ohio and Indiana. Some pieces are not, and they are labeled.",
      "East Flat Rock, just east of you, does not have its own page. The showroom serves both. Come look, or call and we ship nationwide.",
    ],
    driveHeading: "US 25 to Interstate 26, then SC 14",
    drive: [
      "US 25 and US 25 Business lead to Interstate 26. Go south and take SC 14. Rutherford Street is that exit road. The showroom is at 106 E. Rutherford St.",
      "Hendersonville is just north, also about 35 minutes by a slightly different ramp. Saluda is west, up the ridge, about 25 minutes. Fletcher is about 40.",
    ],
    hero: photo("room-living", "A sofa and chairs on the Landrum showroom floor under high windows", "A sofa and chairs under the high windows."),
    photos: [
      photo("coll-tv-stands-media-consoles", "A media console from the Foothills living room collection", "Media consoles in solid wood."),
      photo("coll-ottomans", "An ottoman from the Foothills living room collection", "Ottomans you can pair with a chair on the floor."),
      photo("coll-mattresses", "A mattress display in the Foothills bedroom collection", "Mattresses beside the bedroom furniture. Ask what is Amish made."),
    ],
    nearby: ["amish-furniture-hendersonville-nc", "amish-furniture-fletcher-nc", "amish-furniture-landrum-sc", "amish-furniture-saluda-nc"],
    collections: [
      { href: "/collections/living-room-furniture", label: "Living room" },
      { href: "/collections/bedroom-sets", label: "Bedroom sets" },
      { href: "/collections/occasional-tables", label: "Occasional tables" },
    ],
  },
  {
    slug: "amish-furniture-forest-city-nc", city: "Forest City", region: "NC", crumb: "Forest City, NC",
    h1: h1("Forest City", "NC"), title: title("Forest City", "NC"),
    description: "About 40 minutes west from Forest City on US 74 and Interstate 26 to the Landrum showroom. We ship nationwide.",
    eyebrow: "Rutherford County",
    lede: "US 74 is the commercial strip. The showroom is about 40 minutes west of it, then south on Interstate 26, about 30 miles.",
    blurb: "About 40 minutes. US 74 west to Interstate 26, then SC 14.",
    driveMinutes: 39, driveLabel: "About 40 minutes",
    proofHeading: "Off the usual shopping strip",
    proof: [
      "The Amish made wood is not on that strip. It is in Landrum, solid hardwood from workshops in Ohio and Indiana. Pieces that are not Amish made are labeled, even when they sit beside ones that are.",
      "Forty minutes is a fair trade for seeing the table before it is yours. Book the hour if you want someone with you. Otherwise call or email. We ship nationwide.",
    ],
    driveHeading: "US 74 to Interstate 26, then SC 14",
    drive: [
      "US 74 runs west to Interstate 26. Go south to the SC 14 exit and into downtown Landrum. The showroom is at 106 E. Rutherford St.",
      "Rutherfordton is just west on that same US 74, also about 40 minutes. Spindale sits between the two towns and is covered on the Rutherfordton page. Chesnee is about 35 minutes from Landrum.",
    ],
    hero: photo("bedroom-four-post", "A four poster bed in the Landrum showroom", "A four poster bed in the showroom."),
    photos: [
      photo("coll-office-hutches", "An office hutch from the Foothills collection", "Office hutches you can open."),
      photo("coll-office-furniture-collections", "An office furniture collection in the Foothills showroom", "Office sets, most of the wood Amish made."),
      photo("coll-living-room-collections", "A living room collection arranged in the showroom", "Living room collections. Labels mark what is not Amish made."),
    ],
    nearby: ["amish-furniture-rutherfordton-nc", "amish-furniture-chesnee-sc", "amish-furniture-lake-lure-nc", "amish-furniture-spartanburg-sc"],
    collections: [
      { href: "/collections/amish-office-furniture", label: "Office" },
      { href: "/collections/beds", label: "Beds" },
      { href: "/collections/dining-tables", label: "Dining tables" },
    ],
  },
  {
    slug: "amish-furniture-rutherfordton-nc", city: "Rutherfordton", region: "NC", crumb: "Rutherfordton, NC",
    h1: h1("Rutherfordton", "NC"), title: title("Rutherfordton", "NC"),
    description: "About 40 minutes from Rutherfordton by US 74 and Interstate 26 to the Landrum showroom. Book a visit. We ship nationwide.",
    eyebrow: "The county seat",
    lede: "US 221 meets US 74 here, and the showroom is about 40 minutes on from that junction.",
    blurb: "About 40 minutes. US 221 to US 74, then Interstate 26 and SC 14.",
    driveMinutes: 40, driveLabel: "About 40 minutes",
    proofHeading: "Courthouse town, then the highway",
    proof: [
      "The furniture showroom is not here. It is in Landrum, and the wood is primarily Amish made in Ohio and Indiana. When a piece is not Amish made, it is labeled.",
      "Spindale, the town between here and Forest City, does not have its own page. Both communities use the same drive west. Come choose, or call and we ship nationwide.",
    ],
    driveHeading: "US 221 to US 74, then Interstate 26",
    drive: [
      "US 221 brings you to US 74. Follow US 74 west to Interstate 26, go south, and exit at SC 14. That road is Rutherford Street. The door is 106 E. Rutherford St.",
      "Forest City is the larger neighbor east of Spindale, also about 40 minutes. Lake Lure is northwest, about 40 minutes by NC 9 and US 74. Chesnee is about 35 minutes from Landrum.",
    ],
    hero: photo("bedroom-set", "A bedroom set with bed, nightstands, and a dresser in the showroom", "A bedroom set with bed, nightstands, and a dresser."),
    photos: [
      photo("coll-living-room-accent-furniture", "Living room accent furniture from the Foothills collection", "Smaller living room pieces you can see up close."),
      photo("coll-amish-dining-room-furniture", "Amish made dining furniture from the Foothills collection", "Dining furniture from the Amish made collections."),
      photo("coll-amish-bedroom-furniture", "Amish made bedroom furniture from the Foothills collection", "Bedroom furniture from workshops in Ohio and Indiana."),
    ],
    nearby: ["amish-furniture-forest-city-nc", "amish-furniture-lake-lure-nc", "amish-furniture-chesnee-sc", "amish-furniture-columbus-nc"],
    collections: [
      { href: "/collections/amish-bedroom-furniture", label: "Bedroom" },
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/nightstands", label: "Nightstands" },
    ],
  },
  {
    slug: "amish-furniture-fletcher-nc", city: "Fletcher", region: "NC", crumb: "Fletcher, NC",
    h1: h1("Fletcher", "NC"), title: title("Fletcher", "NC"),
    description: "About 40 minutes south from Fletcher on Interstate 26 to the Landrum showroom. See solid wood. We ship nationwide.",
    eyebrow: "Near the airport",
    lede: "People use this name when they mean the airport side of Asheville. The showroom is about 40 minutes south on Interstate 26.",
    blurb: "About 40 minutes south on Interstate 26.",
    driveMinutes: 42, driveLabel: "About 40 minutes",
    proofHeading: "South of the airport",
    proof: [
      "The furniture is farther down Interstate 26, in Landrum. It is primarily Amish made in Ohio and Indiana, in solid wood. Pieces that are not Amish made are labeled.",
      "Mills River, west along the river, does not have its own page. The same showroom covers that drive. Book a visit, or call and we ship nationwide.",
    ],
    driveHeading: "US 25 to Interstate 26, then SC 14",
    drive: [
      "US 25 gets you onto Interstate 26. Stay south, past Hendersonville, and leave at SC 14. Rutherford Street is the last mile. The showroom is at 106 E. Rutherford St.",
      "Hendersonville is the city you pass, about 35 minutes from the showroom. Asheville is the other way, about an hour from downtown and closer from this side. Flat Rock is about 35 minutes too.",
    ],
    hero: photo("store-interior-wide", "A wide interior view of the Landrum showroom", "A wide view inside the showroom."),
    photos: [
      photo("coll-amish-office-furniture", "Amish made office furniture from the Foothills collection", "Office furniture from Amish workshops."),
      photo("coll-amish-hardwood-furniture", "Solid hardwood furniture from the Foothills Amish collection", "Solid hardwood from the Amish made lines."),
      photo("coll-amish-outdoor-furniture", "Amish made outdoor furniture from the Foothills collection", "Outdoor furniture. The label tells you the maker."),
    ],
    nearby: ["amish-furniture-hendersonville-nc", "amish-furniture-asheville-nc", "amish-furniture-flat-rock-nc", "amish-furniture-landrum-sc"],
    collections: [
      { href: "/collections/amish-office-furniture", label: "Office" },
      { href: "/collections/amish-outdoor-furniture", label: "Outdoor" },
      { href: "/collections/dining-tables", label: "Dining tables" },
    ],
  },
  {
    slug: "amish-furniture-chesnee-sc", city: "Chesnee", region: "SC", crumb: "Chesnee, SC",
    h1: h1("Chesnee", "SC"), title: title("Chesnee", "SC"),
    description: "About 35 minutes from Chesnee by SC 11 and Interstate 26 to the Landrum showroom. We ship nationwide.",
    eyebrow: "On SC 11",
    lede: "SC 11, the Cherokee Foothills Scenic Highway, runs toward the mountains. The showroom is about 35 minutes west, about 22 miles.",
    blurb: "About 35 minutes. SC 11 to Interstate 26, then SC 14.",
    driveMinutes: 34, driveLabel: "About 35 minutes",
    proofHeading: "A scenic highway, then a real floor",
    proof: [
      "This is a small town on the way to the mountains, not a place with a floor full of Amish furniture. That floor is in Landrum. The wood is primarily Amish made in Ohio and Indiana.",
      "Some pieces are not Amish made, and those are labeled, the same as they are for every other town. Call or email if you cannot make the trip, and we ship nationwide.",
    ],
    driveHeading: "SC 11 to Interstate 26, then SC 14",
    drive: [
      "SC 11 runs west to Interstate 26. Go north a short way, then exit at SC 14. In Landrum, SC 14 is Rutherford Street. The showroom is at 106 E. Rutherford St.",
      "Spartanburg is south, about 35 minutes by a more urban route. Gaffney is east, about 55 minutes. Boiling Springs is about 25. Cowpens is closer to Spartanburg, and that page mentions it.",
    ],
    hero: photo("tile-dining", "A solid wood dining table and chairs on the Landrum showroom floor", "A solid wood dining table and chairs on the floor."),
    photos: [
      photo("coll-poly-outdoor-tables", "Poly outdoor tables from the Foothills collection", "Poly outdoor tables made to stay outside."),
      photo("coll-poly-outdoor-swings", "Poly outdoor swings from the Foothills collection", "Outdoor swings on display with the other poly pieces."),
      photo("coll-poly-outdoor-benches", "Poly outdoor benches from the Foothills collection", "Outdoor benches. Ask which lines are Amish made."),
    ],
    nearby: ["amish-furniture-spartanburg-sc", "amish-furniture-gaffney-sc", "amish-furniture-boiling-springs-sc", "amish-furniture-inman-sc"],
    collections: [
      { href: "/collections/amish-outdoor-furniture", label: "Outdoor" },
      { href: "/collections/dining-sets", label: "Dining sets" },
      { href: "/collections/poly-outdoor-chairs", label: "Poly outdoor chairs" },
    ],
  },
  {
    slug: "amish-furniture-lake-lure-nc", city: "Lake Lure", region: "NC", crumb: "Lake Lure, NC",
    h1: h1("Lake Lure", "NC"), title: title("Lake Lure", "NC"),
    description: "About 40 minutes from Lake Lure by NC 9, US 74, and Interstate 26 to the Landrum showroom. We ship nationwide.",
    eyebrow: "By the water",
    lede: "Chimney Rock is the gorge beside the lake. The showroom is about 40 minutes away, by NC 9, US 74, and Interstate 26, about 23 miles.",
    blurb: "About 40 minutes. NC 9 and US 74 to Interstate 26, then SC 14.",
    driveMinutes: 38, driveLabel: "About 40 minutes",
    proofHeading: "The lake is why people visit",
    proof: [
      "People come for the water and for Chimney Rock, not for a showroom of solid wood. That showroom is in Landrum. The furniture is primarily Amish made in Ohio and Indiana.",
      "Pieces that are not Amish made are labeled, so a house at the lake and a house in town get the same answer. If the day is too long, call or email and we ship nationwide.",
    ],
    driveHeading: "NC 9 and US 74, then Interstate 26 south",
    drive: [
      "US 64, US 74, and NC 9 leave the lake and meet NC 108, then US 74. Stay on US 74 to Interstate 26, then go south.",
      "SC 14 brings you into downtown Landrum, at 106 E. Rutherford St. Rutherfordton is about 40 minutes on US 74. Columbus is about 15 minutes from the store, and Hendersonville about 35.",
    ],
    hero: photo("tile-living", "A sofa, armchair, and ottoman styled in the Landrum showroom", "A sofa, armchair, and ottoman in the showroom."),
    photos: [
      photo("coll-poly-outdoor-rockers-gliders", "Poly outdoor rockers and gliders from the Foothills collection", "Outdoor rockers for a porch. Ask which are Amish made."),
      photo("coll-poly-outdoor-furniture-accessories", "Outdoor furniture accessories from the Foothills collection", "Smaller outdoor pieces shown with the poly furniture."),
      photo("cat-amish-furniture-living-room-furniture", "Living room furniture from the Foothills Amish collection", "Living room pieces from the Amish made wood lines."),
    ],
    nearby: ["amish-furniture-rutherfordton-nc", "amish-furniture-columbus-nc", "amish-furniture-hendersonville-nc", "amish-furniture-forest-city-nc"],
    collections: [
      { href: "/collections/living-room-furniture", label: "Living room" },
      { href: "/collections/amish-outdoor-furniture", label: "Outdoor" },
      { href: "/collections/occasional-tables", label: "Occasional tables" },
    ],
  },
];

export const TOWN_BY_SLUG = new Map(TOWNS.map((t) => [t.slug, t]));

/** Split the shared order line so the phone and the words "email us" can be links. */
export function orderParts(phone: string) {
  const order = COPY.order.replace('{phone}', phone);
  const [beforePhone, afterPhone] = order.split(phone);
  const [between, afterEmail] = afterPhone.split('email us');
  return { beforePhone, between, afterEmail };
}

export function copyStrings(town: Town): string[] {
  return [
    town.h1, town.title, town.description, town.eyebrow, town.lede, town.blurb,
    town.driveLabel, town.proofHeading, town.driveHeading,
    ...town.proof, ...town.drive, town.hero.alt, town.hero.caption,
    ...town.photos.flatMap((p) => [p.alt, p.caption]),
    ...town.collections.map((c) => c.label),
  ];
}

export function hubStrings(): string[] {
  return [HUB.h1, HUB.title, HUB.description, HUB.eyebrow, HUB.lede, HUB.crumb, ...Object.values(COPY)];
}
