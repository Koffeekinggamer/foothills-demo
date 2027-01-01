/** Local partner businesses featured on the Partner Network.
 *  Add a future partner by appending one object and dropping its logo file
 *  into src/assets/img/partners/. */

export type Partner = {
  name: string;
  category: string;
  location: string;
  description: string;
  href: string;
  logo: string;
  logoAlt: string;
};

export const PARTNERS: Partner[] = [
  {
    name: 'Touchstone Electric',
    category: 'Electrician',
    location: 'Tryon, NC',
    description: 'Licensed electrical services in Tryon, NC and the Foothills, including panel upgrades, EV chargers, and whole-home generators.',
    href: 'https://www.touchstoneelectric.com/locations/tryon-nc',
    logo: 'touchstone-electric.png',
    logoAlt: 'Touchstone Electric logo',
  },
  {
    name: 'Vintage Homes',
    category: 'Builder',
    location: 'North Charleston, SC',
    description: 'Full-service residential construction company building custom homes in the greater Charleston area.',
    href: 'https://www.myvintagehomes.com/',
    logo: 'vintage-homes.jpg',
    logoAlt: 'Vintage Homes logo',
  },
  {
    name: 'Bridgeman Builders',
    category: 'Builder',
    location: 'Landrum, SC',
    description: 'Our recommended contractor for new home builds and large remodel projects in the South Carolina Upstate and in North Carolina.',
    href: 'https://ig.me/m/bridgeman_builders',
    logo: 'bridgeman-builders.jpg',
    logoAlt: 'Bridgeman Builders logo',
  },
  {
    name: 'Brittanya Tammearu Interiors',
    category: 'Interior designer',
    location: 'Charleston, Greenville & Asheville',
    description: 'Full-service interior design in Charleston, Greenville, and Asheville.',
    href: 'https://brittanyatammearuinteriors.com/',
    logo: 'brittanya-tammearu-interiors.webp',
    logoAlt: 'Brittanya Tammearu Interiors logo',
  },
];
