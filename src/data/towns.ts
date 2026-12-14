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
  recommend: 'Buying in the showroom is what we recommend. Wood, size, and finish are easier to judge in person than in a photo.',
  lead: 'Most custom orders ship in about 8 to 10 weeks. Some are ready sooner, and some take longer.',
  hours: 'Monday to Saturday, 10 a.m. to 5 p.m. Closed Sunday.',
  book: 'Book a visit',
  bookLede: 'One hour with a furniture specialist. Please book at least 24 hours ahead.',
  photosHeading: 'On the showroom floor',
  nearbyHeading: 'Nearby towns',
  collectionsHeading: 'Furniture to look at first',
  visitHeading: 'The Landrum showroom',
};

const h1 = (city: string, region: string) => `Amish Furniture in ${city}, ${region}`;
const title = (city: string, region: string) => `${h1(city, region)} | Foothills`;
const photo = (name: string, alt: string, caption: string): TownPhoto => ({ name, alt, caption });

export const HUB = {
  slug: 'areas-we-serve',
  crumb: 'Areas we serve',
  h1: 'Areas we serve',
  title: 'Areas We Serve | Foothills Amish Furniture',
  description: 'Towns within about an hour of the Foothills Amish Furniture showroom in Landrum, SC. Compare drive times, then book a visit. We ship nationwide.',
  eyebrow: 'Landrum, South Carolina',
  lede: 'The showroom is in downtown Landrum. These towns are within about an hour by car. Come see the furniture, or call and we ship nationwide.',
};

export const TOWNS: Town[] = [
  {
    slug: 'amish-furniture-landrum-sc', city: 'Landrum', region: 'SC', crumb: 'Landrum, SC',
    h1: h1('Landrum', 'SC'), title: title('Landrum', 'SC'),
    description: 'Amish furniture in Landrum, SC, at 106 E. Rutherford St. See solid wood made in Ohio and Indiana, book a visit, or call and we ship nationwide.',
    eyebrow: 'Downtown Landrum',
    lede: 'The showroom is on your main street. Most of the wood furniture inside was built by Amish workshops in Ohio and Indiana, and you can walk in and see it today.',
    blurb: 'The showroom itself, on E. Rutherford St in downtown Landrum.',
    driveMinutes: 0, driveLabel: 'The showroom is in town',
    proofHeading: 'Made in Ohio and Indiana, shown on Rutherford Street',
    proof: [
      'Foothills Amish Furniture fills a storefront on E. Rutherford St. The wood furniture is primarily Amish made in Ohio and Indiana: solid hardwood dining, bedroom, living, and office pieces, brought here so you can open a drawer and look at the finish in daylight. A few pieces are not Amish made. Those are labeled on the floor, so you are not left to guess.',
      'There is no online cart. Buying in the showroom is what we recommend, because size and wood are hard to judge from a picture. If you already know what you want, you can call or email and we ship nationwide.',
    ],
    driveHeading: 'You are already here',
    drive: [
      'The address is 106 E. Rutherford St, Landrum, SC 29356. SC 14 comes into town as Rutherford Street. Interstate 26 passes just west of the city. Hours are Monday to Saturday, 10 a.m. to 5 p.m. Sunday is closed.',
      'Tryon is about 8 minutes north on US 176, across the state line. Campobello is about 10 minutes south on that same road, and Inman is about 20 minutes. Columbus, the Polk County seat just past Tryon, is about 15 minutes by NC 108 and Interstate 26.',
    ],
    hero: photo('storefront', 'The Foothills Amish Furniture storefront on E. Rutherford St in downtown Landrum', 'The storefront on E. Rutherford St, in downtown Landrum.'),
    photos: [
      photo('coll-dining-tables', 'A round dark wood dining table with cross back chairs and a glass door sideboard', 'Dining tables and chairs from the collection on the Landrum floor.'),
      photo('coll-beds', 'A solid wood bed from the Foothills bedroom collection', 'Beds you can look at in the showroom, not only in a photo.'),
      photo('coll-sofas-loveseats', 'Upholstered seating from the Foothills living room collection', 'Sofas and loveseats. Pieces that are not Amish made are labeled.'),
    ],
    nearby: ['amish-furniture-tryon-nc', 'amish-furniture-campobello-sc', 'amish-furniture-inman-sc', 'amish-furniture-columbus-nc'],
    collections: [
      { href: '/collections/dining-tables', label: 'Dining tables' },
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
      { href: '/collections/living-room-furniture', label: 'Living room' },
    ],
  },
  {
    slug: 'amish-furniture-greenville-sc', city: 'Greenville', region: 'SC', crumb: 'Greenville, SC',
    h1: h1('Greenville', 'SC'), title: title('Greenville', 'SC'),
    description: 'Amish furniture in Greenville, SC. The Landrum showroom is about 50 minutes from Falls Park. Book a visit to see solid wood in person. We ship nationwide.',
    eyebrow: 'About 50 minutes from Greenville',
    lede: 'If you are searching for Amish furniture in Greenville, the floor to see is in Landrum, about 50 minutes from Falls Park on the Reedy.',
    blurb: 'About 50 minutes from downtown, by way of Greer and SC 14.',
    driveMinutes: 48, driveLabel: 'About 50 minutes',
    proofHeading: 'What Greenville does not have in town',
    proof: [
      'Greenville has a lot of places to buy furniture. It does not have this floor. The Landrum showroom is rooms of solid wood, most of it from Amish workshops in Ohio and Indiana. Pieces that come from other makers are labeled, so the origin is on the piece, not buried in a story.',
      'People drive up to choose a table for a downtown house or a larger room outside the city. Bring measurements and a photo of the space. We would rather you buy it here, after you have seen the wood. If the drive does not work, call or email and we ship nationwide.',
    ],
    driveHeading: 'From Falls Park to Rutherford Street',
    drive: [
      'Plan on about 50 minutes from downtown Greenville. A clear way to drive it: US 29 or Interstate 85 toward Greer, then SC 14 north. SC 14 becomes Rutherford Street in Landrum. The showroom is at 106 E. Rutherford St.',
      'Taylors and Travelers Rest sit on the Greenville side of that drive. Mauldin is the other direction, south of downtown, and still under an hour to the same door. Spartanburg is closer to the showroom than Greenville is, if you are comparing days.',
    ],
    hero: photo('dining-showroom', 'Solid wood dining tables and chairs set out on the Landrum showroom floor', 'Dining rooms on the Landrum floor, about 50 minutes from Greenville.'),
    photos: [
      photo('coll-dining-sets', 'A dining set from the Foothills dining collection', 'Dining sets you can sit at in Landrum before you decide.'),
      photo('coll-bedroom-sets', 'A bedroom set from the Foothills bedroom collection', 'Bedroom sets in solid wood, built mostly in Ohio and Indiana.'),
      photo('coll-living-room-furniture', 'Living room furniture from the Foothills collection', 'Living room pieces. Anything not Amish made is labeled in the showroom.'),
    ],
    nearby: ['amish-furniture-taylors-sc', 'amish-furniture-travelers-rest-sc', 'amish-furniture-mauldin-sc', 'amish-furniture-greer-sc'],
    collections: [
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/beds', label: 'Beds' },
      { href: '/collections/amish-office-furniture', label: 'Office' },
    ],
  },
  {
    slug: 'amish-furniture-spartanburg-sc', city: 'Spartanburg', region: 'SC', crumb: 'Spartanburg, SC',
    h1: h1('Spartanburg', 'SC'), title: title('Spartanburg', 'SC'),
    description: 'Amish furniture in Spartanburg, SC. The Landrum showroom is in the same county, about 35 minutes up Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'Same county, about 35 minutes',
    lede: 'Landrum is in Spartanburg County. The showroom is about 35 minutes from downtown, and it is set up so you can sit with the furniture instead of guessing from a photo.',
    blurb: 'About 35 minutes north on Interstate 26, then SC 14 into Landrum.',
    driveMinutes: 35, driveLabel: 'About 35 minutes',
    proofHeading: 'A showroom in the same county',
    proof: [
      'Spartanburg shoppers are close enough to treat Landrum as a local trip. The furniture is primarily Amish made in Ohio and Indiana, in solid hardwood, and a few pieces are not. Those are labeled. You will not hear us call every item in the building Amish.',
      'Open the drawers. Look at the underside of a table if you want. That is the reason to come, and it is why we recommend buying in the showroom. Nationwide shipping is there if you already know the piece and cannot get here.',
    ],
    driveHeading: 'Interstate 26 north, then SC 14',
    drive: [
      'About 35 minutes from downtown Spartanburg. Interstate 85 Business connects the middle of town to Interstate 26. Go north to the SC 14 exit. SC 14 turns into Rutherford Street, and the showroom is at 106 E. Rutherford St.',
      'Cowpens is also nearby, east of downtown toward Gaffney, and does not have its own page. Boiling Springs is a shorter version of the interstate trip, about 25 minutes. Inman is north of town, about 20 minutes from the showroom, and Chesnee is about 35.',
    ],
    hero: photo('showroom-floor', 'Rows of solid wood dining tables and hutches on the Landrum showroom floor under a dark tin ceiling', 'The main floor in Landrum, about 35 minutes from downtown Spartanburg.'),
    photos: [
      photo('coll-dining-chairs', 'Dining chairs from the Foothills dining collection', 'Dining chairs you can pull out and sit in.'),
      photo('coll-dressers', 'A dresser from the Foothills bedroom collection', 'Dressers in solid wood, most of them Amish made.'),
      photo('coll-occasional-tables', 'Occasional tables from the Foothills living room collection', 'Smaller tables for living rooms. Labels mark anything not Amish made.'),
    ],
    nearby: ['amish-furniture-inman-sc', 'amish-furniture-chesnee-sc', 'amish-furniture-boiling-springs-sc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/dining-chairs', label: 'Dining chairs' },
      { href: '/collections/dressers', label: 'Dressers' },
      { href: '/collections/amish-outdoor-furniture', label: 'Outdoor' },
    ],
  },
  {
    slug: 'amish-furniture-greer-sc', city: 'Greer', region: 'SC', crumb: 'Greer, SC',
    h1: h1('Greer', 'SC'), title: title('Greer', 'SC'),
    description: 'Amish furniture in Greer, SC. Follow SC 14 north to the Landrum showroom in about 30 minutes. See solid wood in person, or call and we ship nationwide.',
    eyebrow: 'About 30 minutes up SC 14',
    lede: 'Follow SC 14 north out of Greer and you arrive at the Landrum showroom in about 30 minutes. That is the whole route.',
    blurb: 'About 30 minutes. SC 14 runs from Greer to Rutherford Street.',
    driveMinutes: 30, driveLabel: 'About 30 minutes',
    proofHeading: 'A half hour up the same road',
    proof: [
      'Greer is one of the easier trips we have. The showroom at the end of SC 14 is full of solid wood furniture, primarily Amish made in Ohio and Indiana. Some pieces are from other makers, and those are labeled. We do not hide that, and we do not need to. The wood is here either way.',
      'If you are near the Greenville Spartanburg airport, you are already on the way: the airport sits by Greer, and SC 14 continues north. Come look before you buy. Shipping nationwide is for the day you cannot.',
    ],
    driveHeading: 'SC 14, all the way in',
    drive: [
      'About 30 minutes, and the measured drive stays on SC 14. In Landrum that highway is Rutherford Street. Park and you are at 106 E. Rutherford St. No interstate is required.',
      'Taylors is south of you on US 29, about 35 minutes from the showroom if you start there. Duncan and Lyman sit between Greer and Spartanburg. Each is about 35 minutes from Landrum by SC 292 and US 176, a different road from SC 14.',
    ],
    hero: photo('showroom-interior', 'Dining and living furniture arranged on the Landrum showroom floor', 'Showroom rooms in Landrum, a straight SC 14 drive from Greer.'),
    photos: [
      photo('coll-dining-benches', 'A dining bench from the Foothills dining collection', 'Dining benches, built to sit with the tables on the floor.'),
      photo('coll-nightstands', 'Nightstands from the Foothills bedroom collection', 'Nightstands you can match to a bed in person.'),
      photo('coll-office-tables', 'Office tables from the Foothills office collection', 'Office tables. Ask us which pieces are Amish made. The others are labeled.'),
    ],
    nearby: ['amish-furniture-duncan-sc', 'amish-furniture-lyman-sc', 'amish-furniture-landrum-sc', 'amish-furniture-spartanburg-sc'],
    collections: [
      { href: '/collections/dining-benches', label: 'Dining benches' },
      { href: '/collections/amish-bedroom-furniture', label: 'Bedroom' },
      { href: '/collections/living-room-furniture', label: 'Living room' },
    ],
  },
  {
    slug: 'amish-furniture-asheville-nc', city: 'Asheville', region: 'NC', crumb: 'Asheville, NC',
    h1: h1('Asheville', 'NC'), title: title('Asheville', 'NC'),
    description: 'Amish furniture in Asheville, NC. About an hour from downtown to our Landrum showroom, or 45 minutes from the south side. Book a visit. We ship nationwide.',
    eyebrow: 'About an hour from downtown',
    lede: 'Downtown Asheville to the Landrum showroom is about an hour on Interstate 26. The south side of the city is closer to 45 minutes. Either way, the furniture is here to see in person.',
    blurb: 'About an hour from downtown on Interstate 26. Closer from the south side.',
    driveMinutes: 61, driveLabel: 'About an hour from downtown',
    proofHeading: 'An hour south, and the wood is on the floor',
    proof: [
      'Asheville searches for Amish furniture usually end at a photo. The showroom those photos come from is in Landrum, South Carolina. Most of the wood furniture is Amish made in Ohio and Indiana. Some of it is not, including pieces you should not assume are from an Amish shop, and those are labeled.',
      'Live edge tables, reclaimed tops, and plain solid wood sets are all on the same floor. Buying here is what we recommend, especially if the piece has to fit a mountain room. If you cannot make the hour, call or email. We ship nationwide.',
    ],
    driveHeading: 'Interstate 26 south to SC 14',
    drive: [
      'From downtown, take Interstate 240 to Interstate 26 south, then SC 14 into Landrum. That drive is about an hour, and about 45 minutes if you start on the south side of Asheville, near the airport. The showroom is at 106 E. Rutherford St, where SC 14 is Rutherford Street.',
      'Hendersonville is the city you pass, about 35 minutes from the showroom and a natural stop if you want a shorter first trip. Fletcher sits along the same interstate, between Asheville and Hendersonville.',
    ],
    hero: photo('live-edge-dining', 'A live edge walnut dining table with a blue resin center, a bench, and upholstered chairs in the Landrum showroom', 'A live edge table on the Landrum floor, about an hour from downtown Asheville.'),
    photos: [
      photo('live-edge-slabs', 'Live edge wood slabs standing in the Foothills showroom', 'Slabs you can look at in person before a table is built.'),
      photo('live-edge-desk', 'A live edge desk in the Foothills showroom', 'A live edge desk. Ask which pieces are Amish made. Labels cover the rest.'),
      photo('coll-reclaimed-wood-dining-furniture', 'Reclaimed wood dining furniture from the Foothills collection', 'Reclaimed wood dining, mostly from Amish shops in Ohio and Indiana.'),
    ],
    nearby: ['amish-furniture-fletcher-nc', 'amish-furniture-hendersonville-nc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/reclaimed-wood-dining-furniture', label: 'Reclaimed wood dining' },
      { href: '/pages/live-edge-furniture', label: 'Live edge' },
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
    ],
  },
  {
    slug: 'amish-furniture-taylors-sc', city: 'Taylors', region: 'SC', crumb: 'Taylors, SC',
    h1: h1('Taylors', 'SC'), title: title('Taylors', 'SC'),
    description: 'Amish furniture in Taylors, SC. The Landrum showroom is about 35 minutes away, toward Greer and then north on SC 14. Book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes from Taylors',
    lede: 'Taylors sits on US 29 between Greenville and Greer. The showroom is about 35 minutes from there once you are headed north toward Landrum.',
    blurb: 'About 35 minutes. Taylors is on US 29, between Greenville and Greer.',
    driveMinutes: 36, driveLabel: 'About 35 minutes',
    proofHeading: 'Between Greenville and Greer, the furniture is farther up the road',
    proof: [
      'Taylors is close to a lot of ordinary furniture retail. The Amish made wood is not in the neighborhood. It is in Landrum: solid hardwood from workshops in Ohio and Indiana, plus a smaller number of pieces that are not Amish made and are labeled so.',
      'A useful visit is unhurried. Bring the room size. We recommend you buy in the showroom after you have compared finishes side by side. Nationwide shipping covers the order you place by phone or email when you cannot get here.',
    ],
    driveHeading: 'US 29, then over to SC 14',
    drive: [
      'About 35 minutes by the shorter local roads: US 29, then SC 101 across to SC 14. If you would rather stay on a road you know, go through Greer and take SC 14 the whole way north. That can run a little longer than 35 minutes, and it is simpler.',
      'Greer is the next town north of you and about 30 minutes from the showroom. Greenville is the other way, about 50 minutes from Landrum. Travelers Rest is west, about 40 minutes from the same door.',
    ],
    hero: photo('bedroom-showroom', 'Bedroom furniture on display in the Landrum showroom', 'Bedroom furniture in Landrum, about 35 minutes from Taylors.'),
    photos: [
      photo('coll-buffets', 'A buffet from the Foothills dining collection', 'Buffets and side pieces you can see with the tables.'),
      photo('coll-chest-of-drawers', 'A chest of drawers from the Foothills bedroom collection', 'Chests in solid wood, most of them Amish made.'),
      photo('coll-bookcases-book-cabinets', 'Bookcases from the Foothills collection', 'Bookcases. Labels identify pieces that are not Amish made.'),
    ],
    nearby: ['amish-furniture-greer-sc', 'amish-furniture-greenville-sc', 'amish-furniture-travelers-rest-sc', 'amish-furniture-mauldin-sc'],
    collections: [
      { href: '/collections/buffets', label: 'Buffets' },
      { href: '/collections/nightstands', label: 'Nightstands' },
      { href: '/collections/sofas-loveseats', label: 'Sofas' },
    ],
  },
  {
    slug: 'amish-furniture-hendersonville-nc', city: 'Hendersonville', region: 'NC', crumb: 'Hendersonville, NC',
    h1: h1('Hendersonville', 'NC'), title: title('Hendersonville', 'NC'),
    description: 'Amish furniture in Hendersonville, NC. About 35 minutes south to the Landrum showroom. See solid wood in person and book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes south',
    lede: 'From Hendersonville, the Landrum showroom is a straight Interstate 26 drive, about 35 minutes, then a short hop on SC 14 into downtown.',
    blurb: 'About 35 minutes south on Interstate 26, then SC 14.',
    driveMinutes: 38, driveLabel: 'About 35 minutes',
    proofHeading: 'South on Interstate 26, then the showroom',
    proof: [
      'Hendersonville is the closest city of any size north of the showroom. The furniture waiting there is primarily Amish made in Ohio and Indiana. It is solid wood, and it is finished before it reaches Landrum so you can see the color in the room, not on a chip alone. Pieces that are not Amish made are labeled.',
      'Laurel Park is also nearby, on the west side of town, and does not have its own page. Flat Rock is just south. The showroom is the next stop after that, across the state line. We recommend you choose the piece here. If you would rather order by phone or email, we still ship nationwide.',
    ],
    driveHeading: 'US 64 to the interstate, then SC 14',
    drive: [
      'About 35 minutes. From Main Street, US 64 takes you to Interstate 26. Go south, take the SC 14 exit, and follow Rutherford Street to 106 E. Rutherford St. Sunday the showroom is closed. Every other day it is open 10 a.m. to 5 p.m.',
      'Asheville is farther up Interstate 26, about an hour from Landrum if you start downtown. Landrum itself is the south end of this drive. Travelers Rest is west of the interstate, a different 40 minute trip to the same showroom.',
    ],
    hero: photo('showroom-living', 'Sofas, chairs, and occasional tables in the Landrum showroom living area', 'Living room furniture in Landrum, about 35 minutes from Hendersonville.'),
    photos: [
      photo('coll-hutches', 'A hutch from the Foothills dining collection', 'Hutches you can open and look inside.'),
      photo('coll-bedroom-armoires-wardrobes', 'An armoire from the Foothills bedroom collection', 'Armoires and wardrobes in solid wood.'),
      photo('coll-entertainment-centers', 'An entertainment center from the Foothills living room collection', 'Entertainment centers. Not every piece is Amish made, and the floor label says so.'),
    ],
    nearby: ['amish-furniture-flat-rock-nc', 'amish-furniture-fletcher-nc', 'amish-furniture-asheville-nc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/hutches', label: 'Hutches' },
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
      { href: '/collections/amish-office-furniture', label: 'Office' },
    ],
  },
  {
    slug: 'amish-furniture-boiling-springs-sc', city: 'Boiling Springs', region: 'SC', crumb: 'Boiling Springs, SC',
    h1: h1('Boiling Springs', 'SC'), title: title('Boiling Springs', 'SC'),
    description: 'Amish furniture in Boiling Springs, SC. The Landrum showroom is about 25 minutes away via Interstate 26 and SC 14. Book a visit. We ship nationwide.',
    eyebrow: 'About 25 minutes',
    lede: 'Boiling Springs is one of the shorter trips: about 25 minutes to the showroom, using SC 9 to reach Interstate 26 and then SC 14.',
    blurb: 'About 25 minutes, one of the shorter drives to Landrum.',
    driveMinutes: 26, driveLabel: 'About 25 minutes',
    proofHeading: 'One of the shorter drives to this floor',
    proof: [
      'A drive of 25 minutes is short enough to treat like any other errand, and it reaches a showroom of Amish made solid wood. The workshops are in Ohio and Indiana. The floor is in Landrum. A few items are not Amish made, and they are labeled rather than folded into the rest.',
      'Because the drive is short, there is little reason to buy from a photo. Come sit at the table. If you already did that and need another piece later, call or email and we ship nationwide.',
    ],
    driveHeading: 'SC 9 to Interstate 26, then SC 14',
    drive: [
      'About 25 minutes. Take SC 9 toward Interstate 26. SC 292 is the short connector. Go north on the interstate to SC 14, which becomes Rutherford Street in Landrum. The door is 106 E. Rutherford St.',
      'Spartanburg is the larger city just south of you, about 35 minutes from the same showroom. Inman and Campobello are closer still, between Boiling Springs and Landrum. Gaffney is east, about 55 minutes from the store.',
    ],
    hero: photo('showroom-floor-2', 'Another view of dining sets lined up on the Landrum showroom floor', 'Dining sets in Landrum, about 25 minutes from Boiling Springs.'),
    photos: [
      photo('p-amish-reclaimed-barnwood-1869-dining-collection-0', 'A reclaimed barnwood dining table with a bench, from the Foothills collection', 'A reclaimed barnwood table you can see before you order it.'),
      photo('coll-bedroom-accent-furniture', 'Bedroom accent furniture from the Foothills collection', 'Smaller bedroom pieces in solid wood.'),
      photo('coll-living-room-chairs-recliners', 'Living room chairs from the Foothills collection', 'Chairs for the living room. Ask if a piece is Amish made. The label will agree.'),
    ],
    nearby: ['amish-furniture-inman-sc', 'amish-furniture-campobello-sc', 'amish-furniture-spartanburg-sc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/dining-tables', label: 'Dining tables' },
      { href: '/collections/beds', label: 'Beds' },
      { href: '/collections/poly-outdoor-chairs', label: 'Poly outdoor chairs' },
    ],
  },
  {
    slug: 'amish-furniture-mauldin-sc', city: 'Mauldin', region: 'SC', crumb: 'Mauldin, SC',
    h1: h1('Mauldin', 'SC'), title: title('Mauldin', 'SC'),
    description: 'Amish furniture in Mauldin, SC. The Landrum showroom is about 55 minutes away, US 276 to Interstate 85 and then SC 14. Book a visit. We ship nationwide.',
    eyebrow: 'About 55 minutes from Mauldin',
    lede: 'Mauldin sits between Greenville and Simpsonville. The showroom is about 55 minutes north of you, and the last leg is SC 14 into Landrum.',
    blurb: 'About 55 minutes. US 276 to Interstate 85, then SC 14 north.',
    driveMinutes: 55, driveLabel: 'About 55 minutes',
    proofHeading: 'Leave the corridor and come see the wood',
    proof: [
      'Mauldin is far enough that a furniture purchase can turn into a catalog order. We would still rather you see this furniture first. Most of it is Amish made in Ohio and Indiana, solid wood, and finished in a way a screen does not show. The pieces that are not Amish made are labeled in the showroom.',
      'If you can spare the late morning, book an hour so someone can stay with you. If you cannot, call or email the order. We ship nationwide either way, after the piece is chosen.',
    ],
    driveHeading: 'US 276, Interstate 85, SC 14',
    drive: [
      'About 55 minutes. The measured drive is US 276 to Interstate 85, then SC 14 north into Landrum. Rutherford Street is SC 14 once you are in town. The showroom is at 106 E. Rutherford St, open Monday to Saturday, 10 a.m. to 5 p.m.',
      'Simpsonville is a few minutes farther from the showroom than Mauldin, about an hour. Greenville is closer, about 50 minutes. Taylors, north of Greenville, is about 35 minutes from Landrum if you are already up that way.',
    ],
    hero: photo('showroom-wide', 'A wide view of the Landrum showroom floor with dining and living furniture', 'A wide view of the Landrum floor, about 55 minutes from Mauldin.'),
    photos: [
      photo('p-barrel-amish-solid-wood-dining-collection-0', 'A solid wood dining collection table from Foothills', 'A solid wood dining table from the Amish made collections.'),
      photo('coll-chests-trunks', 'A chest from the Foothills living room collection', 'Chests and trunks for the rooms between dining and bedroom.'),
      photo('coll-desks', 'A desk from the Foothills office collection', 'Desks. If a piece is not Amish made, the showroom label says so.'),
    ],
    nearby: ['amish-furniture-simpsonville-sc', 'amish-furniture-greenville-sc', 'amish-furniture-taylors-sc', 'amish-furniture-greer-sc'],
    collections: [
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/living-room-furniture', label: 'Living room' },
      { href: '/collections/desks', label: 'Desks' },
    ],
  },
  {
    slug: 'amish-furniture-simpsonville-sc', city: 'Simpsonville', region: 'SC', crumb: 'Simpsonville, SC',
    h1: h1('Simpsonville', 'SC'), title: title('Simpsonville', 'SC'),
    description: 'Amish furniture in Simpsonville, SC. The Landrum showroom is about an hour away. Book a visit to see solid wood in person. We ship nationwide.',
    eyebrow: 'About an hour from Simpsonville',
    lede: 'Simpsonville is the far edge of this drive and still about an hour away. Interstate 385, Interstate 85, and SC 14 get you to the showroom.',
    blurb: 'About an hour, by Interstate 385, Interstate 85, and SC 14.',
    driveMinutes: 58, driveLabel: 'About an hour',
    proofHeading: 'An hour away, and the furniture is here to touch',
    proof: [
      'An hour is a real trip, so we will be plain about what is at the end of it. The Landrum showroom sells solid wood furniture that is primarily Amish made in Ohio and Indiana. It also sells some pieces that are not Amish made. Those are labeled. You should see both before you decide, which is why the visit is the way we hope you buy.',
      'Simpsonville families who already know the piece can call or email. We ship nationwide. The showroom is still the better first step if the table has to fit a specific room.',
    ],
    driveHeading: 'Interstate 385 to Interstate 85, then SC 14',
    drive: [
      'About an hour from Simpsonville. SC 14 and SC 417 get you to Interstate 385. Take that north to Interstate 85, then SC 14 again, the same highway number, north into Landrum. It becomes Rutherford Street. The address is 106 E. Rutherford St.',
      'Woodruff is also nearby, to the northwest, and does not have its own page. Mauldin is the nearer neighbor to the showroom, about 55 minutes. Greenville is about 50 minutes. The interstate route above is the direct one from Simpsonville.',
    ],
    hero: photo('hero-living', 'A living room arrangement in the Landrum showroom, with seating and tables under tall windows', 'Living room seating in Landrum, about an hour from Simpsonville.'),
    photos: [
      photo('p-almanzo-amish-reclaimed-wood-dining-collection-0', 'A reclaimed wood dining table from the Foothills collection', 'Reclaimed wood dining you can stand next to, not only scroll past.'),
      photo('coll-curio-cabinets', 'A curio cabinet from the Foothills collection', 'Curio cabinets in the showroom.'),
      photo('coll-file-cabinets', 'A file cabinet from the Foothills office collection', 'Office file cabinets. Labels mark pieces that are not Amish made.'),
    ],
    nearby: ['amish-furniture-mauldin-sc', 'amish-furniture-greenville-sc', 'amish-furniture-taylors-sc'],
    collections: [
      { href: '/collections/dining-benches', label: 'Dining benches' },
      { href: '/collections/dressers', label: 'Dressers' },
      { href: '/collections/occasional-tables', label: 'Occasional tables' },
    ],
  },
  {
    slug: 'amish-furniture-gaffney-sc', city: 'Gaffney', region: 'SC', crumb: 'Gaffney, SC',
    h1: h1('Gaffney', 'SC'), title: title('Gaffney', 'SC'),
    description: 'Amish furniture in Gaffney, SC. The Landrum showroom is about 55 minutes west. Book a visit to see solid wood in person. We ship nationwide.',
    eyebrow: 'About 55 minutes from Gaffney',
    lede: 'Gaffney is about 55 minutes from the showroom. The drive comes west on Interstate 85, with a stretch of SC 11, then Interstate 26 and SC 14.',
    blurb: 'About 55 minutes west, through Interstate 85 and Interstate 26.',
    driveMinutes: 54, driveLabel: 'About 55 minutes',
    proofHeading: 'West from Cherokee County to the Landrum floor',
    proof: [
      'Gaffney is the seat of Cherokee County, and the peach water tower is the landmark everyone uses. The Amish furniture is not in town. It is in Landrum, primarily made in Ohio and Indiana, in solid wood. Some pieces on that floor are not Amish made. They are labeled, the same as they are for everyone else.',
      'A drive of 55 minutes is long enough that an appointment helps. Book an hour and a specialist will stay with you. Phone and email orders ship nationwide when the visit is the part you cannot do.',
    ],
    driveHeading: 'Interstate 85, SC 11, Interstate 26, SC 14',
    drive: [
      'About 55 minutes. The measured route uses US 29 out of town, then SC 11 (the Cherokee Foothills Scenic Highway) for a stretch, then Interstate 85 and Interstate 26, and finally SC 14 into Landrum. Rutherford Street is that last road. The showroom is at 106 E. Rutherford St.',
      'Spartanburg is the city between Gaffney and Landrum, about 35 minutes from the showroom if you were starting there instead. Boiling Springs is north of Spartanburg and about 25 minutes from the store.',
    ],
    hero: photo('collection-dining', 'Dining furniture from the Foothills collection, shown as a set', 'Dining furniture in the Landrum collection, about 55 minutes from Gaffney.'),
    photos: [
      photo('p-amish-arts-and-crafts-pub-dining-collection-0', 'An arts and crafts dining set from the Foothills collection', 'An arts and crafts dining set you can see assembled.'),
      photo('coll-office-chairs', 'An office chair from the Foothills office collection', 'Office chairs. Confirm which are Amish made. The label is on the piece.'),
      photo('tile-outdoor', 'A porch swing on a wooden deck, from the Foothills outdoor collection', 'Outdoor seating, including poly pieces made to stay outside.'),
    ],
    nearby: ['amish-furniture-spartanburg-sc', 'amish-furniture-boiling-springs-sc', 'amish-furniture-greer-sc'],
    collections: [
      { href: '/collections/dining-chairs', label: 'Dining chairs' },
      { href: '/collections/amish-bedroom-furniture', label: 'Bedroom' },
      { href: '/collections/amish-outdoor-furniture', label: 'Outdoor' },
    ],
  },
  {
    slug: 'amish-furniture-travelers-rest-sc', city: 'Travelers Rest', region: 'SC', crumb: 'Travelers Rest, SC',
    h1: h1('Travelers Rest', 'SC'), title: title('Travelers Rest', 'SC'),
    description: 'Amish furniture in Travelers Rest, SC. The Landrum showroom is about 40 minutes away. Book a visit to see solid wood in person. We ship nationwide.',
    eyebrow: 'About 40 minutes from Travelers Rest',
    lede: 'The Swamp Rabbit Trail stays in Travelers Rest. The showroom is a separate trip, about 40 minutes, from US 25 onto SC 414 and SC 101, then SC 14 into Landrum.',
    blurb: 'About 40 minutes, by US 25, SC 414, SC 101, and SC 14.',
    driveMinutes: 41, driveLabel: 'About 40 minutes',
    proofHeading: 'A different errand from the trail',
    proof: [
      'Travelers Rest has its own downtown on US 25. The furniture showroom is not part of that walk. It is in Landrum, and the wood furniture there is primarily Amish made in Ohio and Indiana. A portion of the floor is not Amish made. Those pieces are labeled, so a careful shopper can tell them apart without asking three times.',
      'Come for the part a photo cannot do: the weight of a drawer, the color of a stain next to another stain. That is the visit we recommend. Call or email if you need to order without the drive. We ship nationwide.',
    ],
    driveHeading: 'US 25 to SC 414, SC 101, and SC 14',
    drive: [
      'About 40 minutes. Leave town on US 25 (Poinsett Highway), then SC 414 and SC 101 over to SC 14. SC 14 is Rutherford Street when you reach Landrum. The showroom is at 106 E. Rutherford St, open Monday to Saturday from 10 a.m. to 5 p.m.',
      'Greenville is south of you and about 50 minutes from the showroom. Taylors and Greer are east, about 35 and 30 minutes from Landrum. If you are already in Travelers Rest, you are on the foothills side of Greenville, which is the right direction.',
    ],
    hero: photo('dining-chairs-room', 'Dining chairs pulled up to solid wood tables in a Landrum showroom room', 'Dining chairs in Landrum, about 40 minutes from Travelers Rest.'),
    photos: [
      photo('coll-islands', 'A kitchen island from the Foothills collection', 'Islands you can walk around in the showroom.'),
      photo('coll-rockers-gliders', 'Rockers and gliders from the Foothills collection', 'Rockers and gliders, indoors, ready to sit in.'),
      photo('coll-poly-outdoor-chairs', 'Poly outdoor chairs from the Foothills outdoor collection', 'Poly outdoor chairs made for weather, on display with the rest.'),
    ],
    nearby: ['amish-furniture-greenville-sc', 'amish-furniture-taylors-sc', 'amish-furniture-greer-sc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/dining-tables', label: 'Dining tables' },
      { href: '/collections/living-room-furniture', label: 'Living room' },
      { href: '/collections/amish-office-furniture', label: 'Office' },
    ],
  },
  {
    slug: 'amish-furniture-tryon-nc', city: 'Tryon', region: 'NC', crumb: 'Tryon, NC',
    h1: h1('Tryon', 'NC'), title: title('Tryon', 'NC'),
    description: 'Amish furniture in Tryon, NC. The Landrum showroom is about 8 minutes south on US 176. See solid wood in person and book a visit. We ship nationwide.',
    eyebrow: 'About 8 minutes south',
    lede: 'Tryon is the next town north of the showroom. US 176 crosses the state line and reaches E. Rutherford St in about 8 minutes.',
    blurb: 'About 8 minutes south on US 176, just across the state line.',
    driveMinutes: 8, driveLabel: 'About 8 minutes',
    proofHeading: 'The closest North Carolina town to the floor',
    proof: [
      'Tryon and Landrum share a road and little else in the way of furniture stores. The showroom at the south end of US 176 is full of solid wood, primarily Amish made in Ohio and Indiana. A few pieces are not Amish made. Those are labeled before you ever have to ask.',
      'Eight minutes is a short enough drive that there is no reason to choose from a photograph. Come sit down. If you already know the piece, call or email and we ship nationwide.',
    ],
    driveHeading: 'US 176, straight into Landrum',
    drive: [
      'About 8 minutes and about 4 miles. Stay on US 176 south. It becomes the road into downtown Landrum. The showroom is at 106 E. Rutherford St, which is SC 14 once you are in town. Hours are Monday to Saturday, 10 a.m. to 5 p.m.',
      'Columbus is a few minutes farther north, the Polk County seat, about 15 minutes from the showroom. Saluda is west, up on the ridge, about 25 minutes. Campobello is the first town on the South Carolina side, about 10 minutes past Landrum.',
    ],
    hero: photo('store-exterior', 'The Foothills Amish Furniture sign and awning on the brick storefront in downtown Landrum', 'The Landrum storefront, about 8 minutes from Tryon.'),
    photos: [
      photo('wood-closeup', 'Close up of a hand finished solid wood tabletop', 'A tabletop you can see in daylight, not only on a screen.'),
      photo('stain-samples', 'Wood and stain sample blocks in the Landrum showroom', 'Stain samples for comparing color in person.'),
      photo('leather-sofa', 'A dark leather sofa in the Foothills showroom', 'Leather seating. If a piece is not Amish made, it is labeled.'),
    ],
    nearby: ['amish-furniture-landrum-sc', 'amish-furniture-columbus-nc', 'amish-furniture-saluda-nc', 'amish-furniture-campobello-sc'],
    collections: [
      { href: '/collections/dining-tables', label: 'Dining tables' },
      { href: '/collections/beds', label: 'Beds' },
      { href: '/collections/living-room-furniture', label: 'Living room' },
    ],
  },
  {
    slug: 'amish-furniture-campobello-sc', city: 'Campobello', region: 'SC', crumb: 'Campobello, SC',
    h1: h1('Campobello', 'SC'), title: title('Campobello', 'SC'),
    description: 'Amish furniture in Campobello, SC. The Landrum showroom is about 10 minutes north on US 176. Book a visit to see solid wood. We ship nationwide.',
    eyebrow: 'About 10 minutes north',
    lede: 'Campobello is the first town south of Landrum. The showroom is about 10 minutes back up US 176.',
    blurb: 'About 10 minutes north on US 176.',
    driveMinutes: 10, driveLabel: 'About 10 minutes',
    proofHeading: 'Ten minutes up the road you already use',
    proof: [
      'Campobello does not need a furniture warehouse of its own. Landrum is the next town north, and the showroom there holds solid wood that is primarily Amish made in Ohio and Indiana. Pieces from other makers are labeled on the floor.',
      'Buying in the showroom is what we recommend, because a 10 minute drive is easier than guessing a finish from a photo. Call or email if you cannot come. We ship nationwide.',
    ],
    driveHeading: 'US 176 north, then you are there',
    drive: [
      'About 10 minutes. US 176 runs from Campobello into downtown Landrum. The address is 106 E. Rutherford St. Interstate 26 is just west of town if you would rather come in on SC 14, but US 176 is the direct road.',
      'Inman is south of Campobello, about 20 minutes from the showroom. Tryon is the other direction, about 8 minutes past Landrum into North Carolina. Both are easy add ons if you are already out.',
    ],
    hero: photo('showroom-012', 'Furniture arranged along the Landrum showroom floor', 'The Landrum floor, about 10 minutes from Campobello.'),
    photos: [
      photo('fabric-sofa', 'An upholstered sofa in the Foothills showroom', 'Upholstered seating. Labels mark pieces that are not Amish made.'),
      photo('living-sofa', 'A sofa styled with tables in a living room setting', 'A sofa you can sit on before you decide.'),
      photo('design-consult', 'A specialist and customers looking at furniture together in the showroom', 'The kind of visit a booking holds: time with a specialist.'),
    ],
    nearby: ['amish-furniture-landrum-sc', 'amish-furniture-inman-sc', 'amish-furniture-tryon-nc', 'amish-furniture-spartanburg-sc'],
    collections: [
      { href: '/collections/dining-chairs', label: 'Dining chairs' },
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
      { href: '/collections/sofas-loveseats', label: 'Sofas' },
    ],
  },
  {
    slug: 'amish-furniture-columbus-nc', city: 'Columbus', region: 'NC', crumb: 'Columbus, NC',
    h1: h1('Columbus', 'NC'), title: title('Columbus', 'NC'),
    description: 'Amish furniture in Columbus, NC. The Landrum showroom is about 15 minutes south by NC 108 and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 15 minutes south',
    lede: 'Columbus is the Polk County seat, a few minutes north of Tryon. The showroom is about 15 minutes south, by NC 108 and Interstate 26.',
    blurb: 'About 15 minutes. NC 108 to Interstate 26, then SC 14.',
    driveMinutes: 14, driveLabel: 'About 15 minutes',
    proofHeading: 'County seat to showroom, one short interstate hop',
    proof: [
      'Columbus is a courthouse town, not a furniture market. The solid wood is in Landrum: primarily Amish made in Ohio and Indiana, brought down so you can open a drawer and compare stains. Anything that is not Amish made is labeled.',
      'Fifteen minutes is still a local errand. We would rather you buy it after you have seen it. Nationwide shipping is for the order you place by phone or email when the drive does not work.',
    ],
    driveHeading: 'NC 108, Interstate 26, SC 14',
    drive: [
      'About 15 minutes and about 8 miles. NC 108 takes you to Interstate 26. Go south to the SC 14 exit. SC 14 is Rutherford Street in Landrum, and the showroom is at 106 E. Rutherford St.',
      'Tryon is between you and the state line, about 8 minutes from the showroom if you started there instead. Saluda is west, about 25 minutes from Landrum. Lake Lure is east, about 40 minutes from the same door.',
    ],
    hero: photo('showroom-014', 'Another angle of the Landrum showroom, with wood furniture set out in rows', 'Showroom rows in Landrum, about 15 minutes from Columbus.'),
    photos: [
      photo('tile-bedroom', 'A bedroom set in the Landrum showroom', 'Bedroom furniture you can walk around.'),
      photo('tile-office', 'A desk and chair in the Landrum showroom', 'Office furniture on the same floor as the dining sets.'),
      photo('tile-live-edge', 'A live edge tabletop in the Foothills showroom', 'A live edge top. Ask which pieces are Amish made. The label will match.'),
    ],
    nearby: ['amish-furniture-tryon-nc', 'amish-furniture-saluda-nc', 'amish-furniture-landrum-sc', 'amish-furniture-lake-lure-nc'],
    collections: [
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/amish-bedroom-furniture', label: 'Bedroom' },
      { href: '/collections/amish-office-furniture', label: 'Office' },
    ],
  },
  {
    slug: 'amish-furniture-inman-sc', city: 'Inman', region: 'SC', crumb: 'Inman, SC',
    h1: h1('Inman', 'SC'), title: title('Inman', 'SC'),
    description: 'Amish furniture in Inman, SC. The Landrum showroom is about 20 minutes north on US 176. Book a visit to see solid wood. We ship nationwide.',
    eyebrow: 'About 20 minutes north',
    lede: 'Inman is on US 176 south of Campobello. The showroom is about 20 minutes north, through Campobello and into Landrum.',
    blurb: 'About 20 minutes north on US 176.',
    driveMinutes: 20, driveLabel: 'About 20 minutes',
    proofHeading: 'Up US 176, before you reach Spartanburg traffic',
    proof: [
      'Inman sits in the middle of Spartanburg County, closer to Landrum than downtown Spartanburg is. The furniture at the end of the drive is solid wood, primarily Amish made in Ohio and Indiana. Some pieces are not, and those are labeled rather than blended in.',
      'Twenty minutes is worth it if you want to see the wood. That is the visit we recommend. If you already chose, call or email and we ship nationwide.',
    ],
    driveHeading: 'US 176 north through Campobello',
    drive: [
      'About 20 minutes. From Inman, US 176 runs north through Campobello and into Landrum. The showroom is at 106 E. Rutherford St. You can also reach Interstate 26 and come off at SC 14, but US 176 is the measured route and the simpler one.',
      'Campobello is the town you pass, about 10 minutes from the showroom. Boiling Springs is southeast of Inman, about 25 minutes from Landrum by the interstate. Spartanburg is farther south, about 35 minutes from the same door.',
    ],
    hero: photo('showroom-033', 'Dining and case pieces on the Landrum showroom floor', 'Case pieces and tables in Landrum, about 20 minutes from Inman.'),
    photos: [
      photo('associate-counter', 'A sales associate at the showroom counter in Landrum', 'The counter where a visit starts.'),
      photo('contact-counter', 'The showroom counter where visitors check in', 'Another view of the counter. A person answers, not a recording.'),
      photo('hardware-knobs', 'Black knobs on a glass front solid wood cabinet', 'Hardware you can compare on the cabinet, not from a chart alone.'),
    ],
    nearby: ['amish-furniture-campobello-sc', 'amish-furniture-landrum-sc', 'amish-furniture-boiling-springs-sc', 'amish-furniture-spartanburg-sc'],
    collections: [
      { href: '/collections/buffets', label: 'Buffets' },
      { href: '/collections/dressers', label: 'Dressers' },
      { href: '/collections/dining-benches', label: 'Dining benches' },
    ],
  },
  {
    slug: 'amish-furniture-saluda-nc', city: 'Saluda', region: 'NC', crumb: 'Saluda, NC',
    h1: h1('Saluda', 'NC'), title: title('Saluda', 'NC'),
    description: 'Amish furniture in Saluda, NC. The Landrum showroom is about 25 minutes away, down to Interstate 26 and SC 14. Book a visit. We ship nationwide.',
    eyebrow: 'About 25 minutes down the ridge',
    lede: 'Saluda sits up on the ridge, above the old Saluda Grade railroad. The showroom is about 25 minutes down to Interstate 26 and SC 14.',
    blurb: 'About 25 minutes, down off the ridge to Interstate 26.',
    driveMinutes: 24, driveLabel: 'About 25 minutes',
    proofHeading: 'Down off the ridge, then the wood',
    proof: [
      'Saluda is a small mountain town. It is not where the furniture is built, and it is not where the showroom is. The wood furniture in Landrum is primarily Amish made in Ohio and Indiana. A smaller share is not Amish made, and those pieces are labeled.',
      'The grade into town is steep. The drive to the showroom is not. About 25 minutes, mostly interstate once you are off the ridge. Come see the piece. Phone and email orders still ship nationwide.',
    ],
    driveHeading: 'Off the ridge to Interstate 26, then SC 14',
    drive: [
      'About 25 minutes and about 16 miles. Local roads drop you onto Interstate 26. Go south, exit at SC 14, and follow Rutherford Street to 106 E. Rutherford St. The showroom is open Monday to Saturday, 10 a.m. to 5 p.m.',
      'Tryon is east and lower, about 8 minutes from the showroom if you were starting there. Columbus is the county seat to the northeast, about 15 minutes from Landrum. Hendersonville is the larger city north of you, about 35 minutes from the same showroom.',
    ],
    hero: photo('showroom-075', 'A furnished corner of the Landrum showroom', 'A furnished corner in Landrum, about 25 minutes from Saluda.'),
    photos: [
      photo('live-edge-outdoor', 'Outdoor wood furniture beside the showroom collection', 'Wood meant for outside, on display with the indoor pieces.'),
      photo('craft-kitchen', 'Amish built cabinetry and dining furniture shown together', 'Cabinetry and dining wood. Ask what is Amish made. The label is on the piece.'),
      photo('dec-sale-dining', 'A solid wood dining table and chairs from the Foothills collection', 'A dining set you can measure against your room.'),
    ],
    nearby: ['amish-furniture-tryon-nc', 'amish-furniture-columbus-nc', 'amish-furniture-landrum-sc', 'amish-furniture-hendersonville-nc'],
    collections: [
      { href: '/collections/reclaimed-wood-dining-furniture', label: 'Reclaimed wood dining' },
      { href: '/pages/live-edge-furniture', label: 'Live edge' },
      { href: '/collections/dining-tables', label: 'Dining tables' },
    ],
  },
  {
    slug: 'amish-furniture-lyman-sc', city: 'Lyman', region: 'SC', crumb: 'Lyman, SC',
    h1: h1('Lyman', 'SC'), title: title('Lyman', 'SC'),
    description: 'Amish furniture in Lyman, SC. The Landrum showroom is about 35 minutes away by SC 292 and US 176. Book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes north',
    lede: 'Lyman and Duncan sit side by side between Greer and Spartanburg. From Lyman the showroom is about 35 minutes, by SC 292 and US 176.',
    blurb: 'About 35 minutes. SC 292 to US 176, then north.',
    driveMinutes: 33, driveLabel: 'About 35 minutes',
    proofHeading: 'Not the interstate, and not a catalog',
    proof: [
      'Lyman is close to a lot of ordinary retail along the interstate. This showroom is a different trip, north to Landrum. The wood furniture there is primarily Amish made in Ohio and Indiana. Pieces that come from other makers are labeled, so you can tell them apart on the floor.',
      'We recommend you buy in the showroom after you have compared two finishes side by side. If the day does not work, call or email. We ship nationwide.',
    ],
    driveHeading: 'SC 292 to US 176',
    drive: [
      'About 35 minutes. The measured drive uses SC 292, then US 176 north into the Landrum area. The showroom itself is at 106 E. Rutherford St, where SC 14 comes through downtown. US 176 and SC 14 meet in that same small downtown.',
      'Duncan is the town next door, also about 35 minutes from the showroom. Greer is closer to Landrum on SC 14, about 30 minutes if you start there. Spartanburg is about 35 minutes by Interstate 26, a third way to the same door.',
    ],
    hero: photo('room-dining', 'A dining table with a bench and chairs in the Landrum showroom', 'A dining table in Landrum, about 35 minutes from Lyman.'),
    photos: [
      photo('dec-sale-bed', 'A solid wood bed from the Foothills bedroom collection', 'A bed you can see built, not only listed.'),
      photo('dec-sale-dresser', 'A solid wood dresser from the Foothills collection', 'A dresser in solid wood, most of this work Amish made.'),
      photo('dec-sale-sideboard', 'A solid wood sideboard from the Foothills dining collection', 'A sideboard. Labels cover anything not Amish made.'),
    ],
    nearby: ['amish-furniture-duncan-sc', 'amish-furniture-greer-sc', 'amish-furniture-spartanburg-sc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/beds', label: 'Beds' },
      { href: '/collections/hutches', label: 'Hutches' },
    ],
  },
  {
    slug: 'amish-furniture-duncan-sc', city: 'Duncan', region: 'SC', crumb: 'Duncan, SC',
    h1: h1('Duncan', 'SC'), title: title('Duncan', 'SC'),
    description: 'Amish furniture in Duncan, SC. The Landrum showroom is about 35 minutes north by SC 292 and US 176. Book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes north',
    lede: 'Duncan is the town beside Lyman, on the corridor between Greer and Spartanburg. The showroom is about 35 minutes north.',
    blurb: 'About 35 minutes north, by SC 292 and US 176.',
    driveMinutes: 36, driveLabel: 'About 35 minutes',
    proofHeading: 'North of the interstate corridor',
    proof: [
      'Duncan is handy to Greer and to Spartanburg, and neither of those cities has this floor. Landrum does. The furniture is solid wood, primarily Amish made in Ohio and Indiana, with the pieces that are not Amish made labeled in plain sight.',
      'Plan on seeing it before you buy. A half hour north is the whole ask. Nationwide shipping covers the later order, by phone or email, once you know what you want.',
    ],
    driveHeading: 'SC 292, then US 176 north',
    drive: [
      'About 35 minutes. From Duncan the measured route follows SC 292 to US 176 and stays on US 176 toward Landrum. Downtown, the showroom is at 106 E. Rutherford St. SC 14 is the other way in, if you would rather drive up through Greer.',
      'Lyman is the neighbor on your shoulder, the same drive time from the showroom. Greer is about 30 minutes from Landrum on SC 14. Inman is northeast, about 20 minutes from the store, if you are already up that way.',
    ],
    hero: photo('room-bedroom', 'A hardwood bedroom with a sleigh bed, chest, and dresser in the showroom', 'A bedroom set in Landrum, about 35 minutes from Duncan.'),
    photos: [
      photo('dec-sale-hero', 'A wide photograph of furniture styled for the Foothills showroom', 'Furniture styled the way it sits on the floor.'),
      photo('coll-wine-cabinets', 'A wine cabinet from the Foothills dining collection', 'Wine cabinets in solid wood.'),
      photo('coll-credenzas', 'A credenza from the Foothills office collection', 'Credenzas. If it is not Amish made, the showroom label says so.'),
    ],
    nearby: ['amish-furniture-lyman-sc', 'amish-furniture-greer-sc', 'amish-furniture-spartanburg-sc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
      { href: '/collections/desks', label: 'Desks' },
      { href: '/collections/dining-chairs', label: 'Dining chairs' },
    ],
  },
  {
    slug: 'amish-furniture-flat-rock-nc', city: 'Flat Rock', region: 'NC', crumb: 'Flat Rock, NC',
    h1: h1('Flat Rock', 'NC'), title: title('Flat Rock', 'NC'),
    description: 'Amish furniture in Flat Rock, NC. The Landrum showroom is about 35 minutes south by US 25 and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes south',
    lede: 'Flat Rock is just south of Hendersonville, home of the Carl Sandburg Home. The showroom is about 35 minutes farther south, by US 25 and Interstate 26.',
    blurb: 'About 35 minutes south. US 25 to Interstate 26, then SC 14.',
    driveMinutes: 35, driveLabel: 'About 35 minutes',
    proofHeading: 'South of Hendersonville, then south again',
    proof: [
      'Flat Rock is known for the Sandburg home and a quiet main road, not for a furniture floor. That floor is in Landrum. Most of the wood furniture is Amish made in Ohio and Indiana. Some pieces are not, and they are labeled so a careful buyer can see the difference.',
      'East Flat Rock is also nearby, the community just east of you, and it does not have its own page. The showroom serves both. Come look, or call and we ship nationwide.',
    ],
    driveHeading: 'US 25 to Interstate 26, then SC 14',
    drive: [
      'About 35 minutes. From Flat Rock, US 25 and US 25 Business lead to Interstate 26. Go south and take SC 14 into Landrum. Rutherford Street is that exit road. The showroom is at 106 E. Rutherford St.',
      'Hendersonville is the city just north of you, also about 35 minutes from the showroom by a slightly different ramp. Saluda is west, up the ridge, about 25 minutes from Landrum. Fletcher is north toward Asheville, about 40 minutes from the store.',
    ],
    hero: photo('room-living', 'A sofa and chairs on the Landrum showroom floor under high windows', 'Living room seating in Landrum, about 35 minutes from Flat Rock.'),
    photos: [
      photo('coll-tv-stands-media-consoles', 'A media console from the Foothills living room collection', 'Media consoles in solid wood.'),
      photo('coll-ottomans', 'An ottoman from the Foothills living room collection', 'Ottomans you can pair with a chair on the floor.'),
      photo('coll-mattresses', 'A mattress display in the Foothills bedroom collection', 'Mattresses beside the bedroom furniture. Ask what is Amish made.'),
    ],
    nearby: ['amish-furniture-hendersonville-nc', 'amish-furniture-fletcher-nc', 'amish-furniture-landrum-sc', 'amish-furniture-saluda-nc'],
    collections: [
      { href: '/collections/living-room-furniture', label: 'Living room' },
      { href: '/collections/bedroom-sets', label: 'Bedroom sets' },
      { href: '/collections/occasional-tables', label: 'Occasional tables' },
    ],
  },
  {
    slug: 'amish-furniture-forest-city-nc', city: 'Forest City', region: 'NC', crumb: 'Forest City, NC',
    h1: h1('Forest City', 'NC'), title: title('Forest City', 'NC'),
    description: 'Amish furniture in Forest City, NC. The Landrum showroom is about 40 minutes west on US 74 and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 40 minutes west',
    lede: 'Forest City is on US 74 in Rutherford County. The showroom is about 40 minutes west, then south on Interstate 26 to SC 14.',
    blurb: 'About 40 minutes. US 74 west to Interstate 26, then SC 14.',
    driveMinutes: 39, driveLabel: 'About 40 minutes',
    proofHeading: 'West on US 74, off the usual shopping strip',
    proof: [
      'Forest City has its own commercial strip along US 74. The Amish made wood is not on that strip. It is in Landrum, solid hardwood from workshops in Ohio and Indiana. Pieces that are not Amish made are labeled, including when they sit next to ones that are.',
      'Forty minutes is a real drive and a fair trade for seeing the table before it is yours. Book the hour if you want someone to stay with you. Otherwise call or email. We ship nationwide.',
    ],
    driveHeading: 'US 74 to Interstate 26, then SC 14',
    drive: [
      'About 40 minutes and about 30 miles. US 74 runs west out of Forest City to Interstate 26. Go south to the SC 14 exit and into downtown Landrum. The showroom is at 106 E. Rutherford St.',
      'Rutherfordton is just west of you on that same US 74, about 40 minutes from the showroom as well. Spindale sits between the two towns and is covered on the Rutherfordton page. Chesnee, in South Carolina, is south, about 35 minutes from Landrum.',
    ],
    hero: photo('bedroom-four-post', 'A four poster bed in the Landrum showroom', 'A four poster bed in Landrum, about 40 minutes from Forest City.'),
    photos: [
      photo('coll-office-hutches', 'An office hutch from the Foothills collection', 'Office hutches you can open.'),
      photo('coll-office-furniture-collections', 'An office furniture collection in the Foothills showroom', 'Office sets, most of the wood Amish made.'),
      photo('coll-living-room-collections', 'A living room collection arranged in the showroom', 'Living room collections. Labels mark what is not Amish made.'),
    ],
    nearby: ['amish-furniture-rutherfordton-nc', 'amish-furniture-chesnee-sc', 'amish-furniture-lake-lure-nc', 'amish-furniture-spartanburg-sc'],
    collections: [
      { href: '/collections/amish-office-furniture', label: 'Office' },
      { href: '/collections/beds', label: 'Beds' },
      { href: '/collections/dining-tables', label: 'Dining tables' },
    ],
  },
  {
    slug: 'amish-furniture-rutherfordton-nc', city: 'Rutherfordton', region: 'NC', crumb: 'Rutherfordton, NC',
    h1: h1('Rutherfordton', 'NC'), title: title('Rutherfordton', 'NC'),
    description: 'Amish furniture in Rutherfordton, NC. The Landrum showroom is about 40 minutes away by US 74 and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 40 minutes southwest',
    lede: 'Rutherfordton is the Rutherford County seat. US 221 meets US 74 here, and the showroom is about 40 minutes on from that junction.',
    blurb: 'About 40 minutes. US 221 to US 74, then Interstate 26 and SC 14.',
    driveMinutes: 40, driveLabel: 'About 40 minutes',
    proofHeading: 'County seat, then a highway to the floor',
    proof: [
      'Rutherfordton is the courthouse town for the county. The furniture showroom is not here. It is in Landrum, and the wood is primarily Amish made in Ohio and Indiana. When a piece is not Amish made, it is labeled. That is true on every visit, not only for larger cities.',
      'Spindale is also nearby, the town between you and Forest City, and it does not have its own page. Both communities use the same drive west. Come to the showroom to choose, or call and we ship nationwide.',
    ],
    driveHeading: 'US 221 to US 74, then Interstate 26',
    drive: [
      'About 40 minutes. US 221 brings you to US 74. Follow US 74 west to Interstate 26, go south, and exit at SC 14. That road is Rutherford Street in Landrum. The door is 106 E. Rutherford St, open Monday to Saturday from 10 a.m. to 5 p.m.',
      'Forest City is the larger neighbor east of Spindale, also about 40 minutes from the showroom. Lake Lure is northwest, about 40 minutes by a different road, NC 9 and US 74. Chesnee is south of the state line, about 35 minutes from Landrum.',
    ],
    hero: photo('bedroom-set', 'A bedroom set with bed, nightstands, and a dresser in the showroom', 'A full bedroom set in Landrum, about 40 minutes from Rutherfordton.'),
    photos: [
      photo('coll-living-room-accent-furniture', 'Living room accent furniture from the Foothills collection', 'Smaller living room pieces you can see up close.'),
      photo('coll-amish-dining-room-furniture', 'Amish made dining furniture from the Foothills collection', 'Dining furniture from the Amish made collections.'),
      photo('coll-amish-bedroom-furniture', 'Amish made bedroom furniture from the Foothills collection', 'Bedroom furniture from Amish workshops in Ohio and Indiana.'),
    ],
    nearby: ['amish-furniture-forest-city-nc', 'amish-furniture-lake-lure-nc', 'amish-furniture-chesnee-sc', 'amish-furniture-columbus-nc'],
    collections: [
      { href: '/collections/amish-bedroom-furniture', label: 'Bedroom' },
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/nightstands', label: 'Nightstands' },
    ],
  },
  {
    slug: 'amish-furniture-fletcher-nc', city: 'Fletcher', region: 'NC', crumb: 'Fletcher, NC',
    h1: h1('Fletcher', 'NC'), title: title('Fletcher', 'NC'),
    description: 'Amish furniture in Fletcher, NC. The Landrum showroom is about 40 minutes south on Interstate 26. Book a visit to see solid wood. We ship nationwide.',
    eyebrow: 'About 40 minutes south',
    lede: 'Fletcher sits on Interstate 26 between Hendersonville and Asheville, near the airport. The showroom is about 40 minutes south.',
    blurb: 'About 40 minutes south on Interstate 26.',
    driveMinutes: 42, driveLabel: 'About 40 minutes',
    proofHeading: 'South of the airport, still a straightforward drive',
    proof: [
      'Fletcher is the town people name when they mean the airport side of Asheville. The furniture they are looking for is farther down Interstate 26, in Landrum. It is primarily Amish made in Ohio and Indiana, in solid wood. Pieces that are not Amish made are labeled.',
      'Mills River is also nearby, west of Fletcher along the river, and does not have its own page. The same showroom covers that drive. Book a visit, or call and we ship nationwide.',
    ],
    driveHeading: 'US 25 to Interstate 26, all the way to SC 14',
    drive: [
      'About 40 minutes. US 25 gets you onto Interstate 26. Stay south, past Hendersonville, and leave the interstate at SC 14. Rutherford Street is the last mile. The showroom is at 106 E. Rutherford St.',
      'Hendersonville is the city you pass, about 35 minutes from the showroom. Asheville is the other way: about an hour from downtown, closer if you start on the south side near Fletcher. Flat Rock is just south of Hendersonville, also about 35 minutes from Landrum.',
    ],
    hero: photo('store-interior-wide', 'A wide interior view of the Landrum showroom', 'A wide view inside the Landrum showroom, about 40 minutes from Fletcher.'),
    photos: [
      photo('coll-amish-office-furniture', 'Amish made office furniture from the Foothills collection', 'Office furniture from Amish workshops.'),
      photo('coll-amish-hardwood-furniture', 'Solid hardwood furniture from the Foothills Amish collection', 'Solid hardwood from the Amish made lines.'),
      photo('coll-amish-outdoor-furniture', 'Amish made outdoor furniture from the Foothills collection', 'Outdoor furniture. Confirm the label if you need to know the maker.'),
    ],
    nearby: ['amish-furniture-hendersonville-nc', 'amish-furniture-asheville-nc', 'amish-furniture-flat-rock-nc', 'amish-furniture-landrum-sc'],
    collections: [
      { href: '/collections/amish-office-furniture', label: 'Office' },
      { href: '/collections/amish-outdoor-furniture', label: 'Outdoor' },
      { href: '/collections/dining-tables', label: 'Dining tables' },
    ],
  },
  {
    slug: 'amish-furniture-chesnee-sc', city: 'Chesnee', region: 'SC', crumb: 'Chesnee, SC',
    h1: h1('Chesnee', 'SC'), title: title('Chesnee', 'SC'),
    description: 'Amish furniture in Chesnee, SC. The Landrum showroom is about 35 minutes away by SC 11 and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 35 minutes west',
    lede: 'Chesnee is north of Spartanburg, where SC 11, the Cherokee Foothills Scenic Highway, runs toward the mountains. The showroom is about 35 minutes west.',
    blurb: 'About 35 minutes. SC 11 to Interstate 26, then SC 14.',
    driveMinutes: 34, driveLabel: 'About 35 minutes',
    proofHeading: 'Scenic highway, then a showroom at the end',
    proof: [
      'Chesnee is a small town on the way to the mountains, not a place with a floor full of Amish furniture. That floor is in Landrum. The wood is primarily Amish made in Ohio and Indiana. Some pieces are not Amish made, and those are labeled, the same as they are for every other town.',
      'Thirty five minutes on SC 11 and the interstate is the trip. We recommend you make it before you buy. Call or email if you cannot, and we ship nationwide.',
    ],
    driveHeading: 'SC 11 to Interstate 26, then SC 14',
    drive: [
      'About 35 minutes and about 22 miles. SC 11 runs west from Chesnee to Interstate 26. Go north a short way, then exit at SC 14. In Landrum, SC 14 is Rutherford Street. The showroom is at 106 E. Rutherford St.',
      'Spartanburg is south of Chesnee, about 35 minutes from the showroom by a more urban route. Gaffney is east, about 55 minutes. Boiling Springs is southwest, about 25 minutes from Landrum. Cowpens is closer to Spartanburg than to Chesnee, and that page mentions it.',
    ],
    hero: photo('tile-dining', 'A solid wood dining table and chairs on the Landrum showroom floor', 'Dining furniture in Landrum, about 35 minutes from Chesnee.'),
    photos: [
      photo('coll-poly-outdoor-tables', 'Poly outdoor tables from the Foothills collection', 'Poly outdoor tables made to stay outside.'),
      photo('coll-poly-outdoor-swings', 'Poly outdoor swings from the Foothills collection', 'Outdoor swings on display with the other poly pieces.'),
      photo('coll-poly-outdoor-benches', 'Poly outdoor benches from the Foothills collection', 'Outdoor benches. Ask which lines are Amish made.'),
    ],
    nearby: ['amish-furniture-spartanburg-sc', 'amish-furniture-gaffney-sc', 'amish-furniture-boiling-springs-sc', 'amish-furniture-inman-sc'],
    collections: [
      { href: '/collections/amish-outdoor-furniture', label: 'Outdoor' },
      { href: '/collections/dining-sets', label: 'Dining sets' },
      { href: '/collections/poly-outdoor-chairs', label: 'Poly outdoor chairs' },
    ],
  },
  {
    slug: 'amish-furniture-lake-lure-nc', city: 'Lake Lure', region: 'NC', crumb: 'Lake Lure, NC',
    h1: h1('Lake Lure', 'NC'), title: title('Lake Lure', 'NC'),
    description: 'Amish furniture in Lake Lure, NC. The Landrum showroom is about 40 minutes away by NC 9, US 74, and Interstate 26. Book a visit. We ship nationwide.',
    eyebrow: 'About 40 minutes from the lake',
    lede: 'Lake Lure is the lake, and Chimney Rock is the gorge beside it. The showroom is about 40 minutes away, by NC 9, US 74, and Interstate 26.',
    blurb: 'About 40 minutes. NC 9 and US 74 to Interstate 26, then SC 14.',
    driveMinutes: 38, driveLabel: 'About 40 minutes',
    proofHeading: 'The lake is the landmark. The furniture is in Landrum.',
    proof: [
      'People come to Lake Lure for the water and for Chimney Rock, not for a showroom of solid wood. That showroom is southwest, in Landrum. The furniture is primarily Amish made in Ohio and Indiana. Pieces that are not Amish made are labeled, so a house at the lake and a house in town get the same honest answer.',
      'Forty minutes is the drive. Book it if you want the hour with a specialist. If the mountains make the day too long, call or email and we ship nationwide.',
    ],
    driveHeading: 'NC 9 and US 74, then Interstate 26 south',
    drive: [
      'About 40 minutes and about 23 miles. US 64, US 74, and NC 9 leave the lake and meet NC 108, then US 74. US 74 takes you to Interstate 26. Go south to SC 14 and into downtown Landrum, at 106 E. Rutherford St.',
      'Rutherfordton is south of the lake, about 40 minutes from the showroom on US 74 the whole way. Columbus is west, about 15 minutes from Landrum if you were starting at the county seat instead. Hendersonville is the other direction, north, about 35 minutes from the store.',
    ],
    hero: photo('tile-living', 'A sofa, armchair, and ottoman styled in the Landrum showroom', 'Living room furniture in Landrum, about 40 minutes from Lake Lure.'),
    photos: [
      photo('coll-poly-outdoor-rockers-gliders', 'Poly outdoor rockers and gliders from the Foothills collection', 'Outdoor rockers for a porch or a dock. Ask which are Amish made.'),
      photo('coll-poly-outdoor-furniture-accessories', 'Outdoor furniture accessories from the Foothills collection', 'Smaller outdoor pieces shown with the poly furniture.'),
      photo('cat-amish-furniture-living-room-furniture', 'Living room furniture from the Foothills Amish collection', 'Living room pieces from the Amish made wood lines.'),
    ],
    nearby: ['amish-furniture-rutherfordton-nc', 'amish-furniture-columbus-nc', 'amish-furniture-hendersonville-nc', 'amish-furniture-forest-city-nc'],
    collections: [
      { href: '/collections/living-room-furniture', label: 'Living room' },
      { href: '/collections/amish-outdoor-furniture', label: 'Outdoor' },
      { href: '/collections/occasional-tables', label: 'Occasional tables' },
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

export function openingHours(
  hours: Record<number, [number, number] | null>,
  dayNames: string[],
): { day: string; opens: string; closes: string }[] {
  const pad = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return Object.entries(hours).flatMap(([d, h]) => h ? [{ day: dayNames[+d], opens: pad(h[0]), closes: pad(h[1]) }] : []);
}

export interface StoreNap {
  name: string; origin: string; tel: string; directions: string;
  street: string; city: string; region: string; zip: string;
  lat: number; lng: number;
  hours: { day: string; opens: string; closes: string }[];
}

/** FurnitureStore / LocalBusiness for a town page. NAP is the Landrum showroom, not the town. */
export function townStoreLd(town: Town, nap: StoreNap) {
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'FurnitureStore'],
    '@id': `${nap.origin}/#store`,
    name: nap.name,
    url: nap.origin,
    telephone: nap.tel,
    hasMap: nap.directions,
    address: {
      '@type': 'PostalAddress',
      streetAddress: nap.street,
      addressLocality: nap.city,
      addressRegion: nap.region,
      postalCode: nap.zip,
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: nap.lat, longitude: nap.lng },
    openingHoursSpecification: nap.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.day,
      opens: h.opens,
      closes: h.closes,
    })),
    areaServed: { '@type': 'City', name: `${town.city}, ${town.region}` },
  };
}
