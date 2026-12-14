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
      'Tryon is about 8 minutes north on US 176, and Campobello is about 10 minutes south. Greer is about 30 minutes down SC 14. Spartanburg is about 35 minutes by Interstate 26. Hendersonville is about 35 minutes the other way, north on the same interstate.',
    ],
    hero: photo('storefront', 'The Foothills Amish Furniture storefront on E. Rutherford St in downtown Landrum', 'The storefront on E. Rutherford St, in downtown Landrum.'),
    photos: [
      photo('coll-dining-tables', 'A round dark wood dining table with cross back chairs and a glass door sideboard', 'Dining tables and chairs from the collection on the Landrum floor.'),
      photo('coll-beds', 'A solid wood bed from the Foothills bedroom collection', 'Beds you can look at in the showroom, not only in a photo.'),
      photo('coll-sofas-loveseats', 'Upholstered seating from the Foothills living room collection', 'Sofas and loveseats. Pieces that are not Amish made are labeled.'),
    ],
    nearby: ['amish-furniture-greer-sc', 'amish-furniture-spartanburg-sc', 'amish-furniture-hendersonville-nc', 'amish-furniture-boiling-springs-sc'],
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
      'Boiling Springs is a shorter version of the same interstate trip, about 25 minutes. Greer is about 30 minutes from the showroom on SC 14, without the interstate. Gaffney is farther east, about 55 minutes.',
    ],
    hero: photo('showroom-floor', 'Rows of solid wood dining tables and hutches on the Landrum showroom floor under a dark tin ceiling', 'The main floor in Landrum, about 35 minutes from downtown Spartanburg.'),
    photos: [
      photo('coll-dining-chairs', 'Dining chairs from the Foothills dining collection', 'Dining chairs you can pull out and sit in.'),
      photo('coll-dressers', 'A dresser from the Foothills bedroom collection', 'Dressers in solid wood, most of them Amish made.'),
      photo('coll-occasional-tables', 'Occasional tables from the Foothills living room collection', 'Smaller tables for living rooms. Labels mark anything not Amish made.'),
    ],
    nearby: ['amish-furniture-boiling-springs-sc', 'amish-furniture-greer-sc', 'amish-furniture-gaffney-sc', 'amish-furniture-landrum-sc'],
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
      'Taylors is south of you on US 29, about 35 minutes from the showroom if you start there. Spartanburg is about 35 minutes by Interstate 26. Landrum neighbors who use this road every day are even closer: the store is the north end of the drive you already know.',
    ],
    hero: photo('showroom-interior', 'Dining and living furniture arranged on the Landrum showroom floor', 'Showroom rooms in Landrum, a straight SC 14 drive from Greer.'),
    photos: [
      photo('coll-dining-benches', 'A dining bench from the Foothills dining collection', 'Dining benches, built to sit with the tables on the floor.'),
      photo('coll-nightstands', 'Nightstands from the Foothills bedroom collection', 'Nightstands you can match to a bed in person.'),
      photo('coll-office-tables', 'Office tables from the Foothills office collection', 'Office tables. Ask us which pieces are Amish made. The others are labeled.'),
    ],
    nearby: ['amish-furniture-taylors-sc', 'amish-furniture-spartanburg-sc', 'amish-furniture-landrum-sc', 'amish-furniture-travelers-rest-sc'],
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
    nearby: ['amish-furniture-hendersonville-nc', 'amish-furniture-landrum-sc', 'amish-furniture-greenville-sc'],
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
      'Flat Rock and Laurel Park are neighbors of yours. The showroom is the next stop south, across the state line. We recommend you choose the piece here. If you would rather order by phone or email, we still ship nationwide.',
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
    nearby: ['amish-furniture-asheville-nc', 'amish-furniture-landrum-sc', 'amish-furniture-greenville-sc'],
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
    nearby: ['amish-furniture-spartanburg-sc', 'amish-furniture-gaffney-sc', 'amish-furniture-landrum-sc', 'amish-furniture-greer-sc'],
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
      'Mauldin is the nearer neighbor, about 55 minutes from the showroom. Greenville is about 50 minutes. If you are starting in Simpsonville, do not cut over to Hendersonville first. The interstate route above is the direct one.',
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
