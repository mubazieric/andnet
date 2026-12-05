// Default site content, taken from the original Andnet Solutions website.
const { pillars, models } = require('./offerings');
// Everything here can be edited from the admin portal at /admin.

const p = (id, name, category, description, icon, featured = false, image = '') => ({
  id, name, category, description, icon, image, price: '', featured,
});

// Illustrative product photos. Replace with real product photos from /admin.
const IMG = {
  router: '/images/products/wireless-router.webp',
  rangeExtender: '/images/products/range-extenders.webp',
  ap: '/images/products/wireless-ap.webp',
  adapter: '/images/products/wireless-adapters.webp',
  bridge: '/images/products/wireless-bridge.webp',
  wifiDevices: '/images/products/wifi-devices.webp',
  wirelessCamerasNet: '/images/products/wireless-cameras-net.webp',
  dome: '/images/products/cctv-dome.webp',
  bullet: '/images/products/cctv-bullet.webp',
  ptz: '/images/products/ptz-cameras.webp',
  box: '/images/products/box-cameras.webp',
  camera360: '/images/products/360-cameras.webp',
  wirelessCameras: '/images/products/wireless-cameras.webp',
  ip: '/images/products/cctv-ip.webp',
  thermal: '/images/products/thermal-cameras.webp',
  anpr: '/images/products/anpr-cameras.webp',
  covert: '/images/products/covert-cameras.webp',
  surveillance: '/images/products/surveillance.webp',
  access: '/images/products/security-access.webp',
  intrusion: '/images/products/intrusion-detection.webp',
  perimeter: '/images/products/perimeter-security.webp',
  locks: '/images/products/locks.webp',
  lighting: '/images/products/security-lighting.webp',
  safes: '/images/products/safes.webp',
  vehicle: '/images/products/vehicle-security.webp',
  visitor: '/images/products/visitor-management.webp',
  emergency: '/images/products/emergency-comms.webp',
};

module.exports = {
  brand: {
    name: 'Andnet Solutions',
    tagline: 'Solving problems, satisfying needs',
    logo: '/images/andnet-symbol.webp',
    colors: {
       navy: '#075134',
       slate: '#217044',
       signal: '#008746',
       mist: '#DDEFE1',
       ink: '#153C28',
       paper: '#EDF7EF',
    },
  },

  seo: {
    title: 'Andnet Solutions | Internet, CCTV & Solar in Fort Portal',
    description:
      'Andnet Solutions connects and powers homes and businesses in Fort Portal and Western Uganda: internet installation, CCTV cameras, solar systems, security equipment and websites. Free site survey.',
    ogImage: '',
  },

  hero: {
    heading: 'Solving problems. Satisfying needs.',
    subheading:
      'Internet that connects. CCTV that protects. Solar that powers your day. Practical installations and support for homes and businesses, starting with a free site survey.',
    primaryCta: 'Book a free site survey',
    secondaryCta: 'Browse products',
    nodes: ['Home', 'Office', 'School', 'Shop', 'Camera', 'Gate'],
  },

  slideshow: {
    autoplay: true,
    interval: '6',
    cctvImage: '/images/cctv-remote-access-diagram.webp',
    internetImage: '/images/internet-connections-diagram.webp',
    solarImage: '/images/solar-system-diagram.webp',
    cctvCaption: 'CCTV installation & remote access',
    internetCaption: 'Internet connections',
    solarCaption: 'Solar power & battery backup',
  },

  promises: [
    { icon: 'clipboard-list', title: 'Free site survey', text: 'We visit, measure signal and plan the setup before you spend anything.' },
    { icon: 'life-buoy', title: 'Free after-installation support', text: 'Questions and fixes after we install your internet are on us.' },
    { icon: 'wrench', title: 'Free CCTV maintenance', text: 'Your camera system stays checked, cleaned and recording.' },
  ],

  services: [
    {
      id: 'internet',
      icon: 'radio-tower',
      title: 'Internet services',
      summary:
        'Fast, stable internet for homes, offices, schools and hotels. We plan coverage around your building, install and configure the network, secure it, and keep it running.',
      steps: [
        'Free site survey',
        'Planning',
        'Internet installation',
        'Internetworking',
        'Internet configuration',
        'Security and monitoring',
        'Maintenance and troubleshooting',
        'Free after-installation services',
      ],
      image: '',
    },
    {
      id: 'cctv',
      icon: 'cctv',
      title: 'CCTV camera services',
      summary:
        'Camera systems designed for your property, from a single entrance to a full compound. We pick the right cameras, install and calibrate them, train your team and set up online viewing on your phone.',
      steps: [
        'Free site survey',
        'System design',
        'Camera selection',
        'CCTV camera installation',
        'Configuration and setup',
        'System integration',
        'Testing and calibration',
        'Training',
        'Online monitoring',
        'Free maintenance and support',
      ],
      image: '/images/products/client-hd-cameras.webp',
    },
    {
      id: 'solar',
      icon: 'sun',
      title: 'Solar solutions',
      summary:
        'Power your home or business with solar. We help you plan a system around your everyday energy needs, including keeping your CCTV and internet equipment running when mains power is unavailable.',
      steps: [
        'Free site survey',
        'Energy needs assessment',
        'System planning and equipment selection',
        'Solar installation and configuration',
        'System testing and handover',
        'Maintenance and support',
      ],
      image: '/images/solar.webp',
    },
    {
      id: 'marketing',
      icon: 'megaphone',
      title: 'Online marketing',
      summary:
        'Get your business found. We run social media pages, design websites and keep them updated so customers can reach you.',
      steps: ['Social media marketing', 'Website design', 'Website development and management'],
      image: '/images/social-media-platforms.webp',
    },
  ],

  productCategories: [
    { id: 'solar', name: 'Solar power', icon: 'sun', intro: 'Panels, batteries, inverters, charge controllers, lighting and power accessories.' },
    { id: 'wireless', name: 'Wireless networking', icon: 'wifi', intro: 'Equipment to bring strong Wi‑Fi to every room, building and compound.' },
    { id: 'cctv', name: 'CCTV cameras', icon: 'cctv', intro: 'Cameras for every corner, light condition and distance.' },
    { id: 'security', name: 'Security systems', icon: 'shield-check', intro: 'Control who comes in and know the moment something goes wrong.' },
  ],

  products: [
    ...models,
    p('wireless-routers', 'Wireless routers', 'wireless', 'The heart of your home or office network. Shares your internet connection to phones, laptops and TVs over Wi‑Fi and cable.', 'router', true, IMG.router),
    p('range-extenders', 'Wireless range extenders', 'wireless', 'Pushes Wi‑Fi into rooms and floors your router cannot reach, without running new cables.', 'wifi', false, IMG.rangeExtender),
    p('access-points', 'Wireless access points', 'wireless', 'Business-grade Wi‑Fi for offices, schools, hotels and lodges where many people connect at once.', 'rss', true, IMG.ap),
    p('wireless-adapters', 'Wireless adapters', 'wireless', 'Adds Wi‑Fi to desktop computers and older devices through a USB or internal card.', 'cable', false, IMG.adapter),
    p('wireless-bridges', 'Wireless bridges', 'wireless', 'Links two buildings over the air, so a second office, store or house shares one internet line.', 'satellite-dish', true, IMG.bridge),
    p('wifi-devices', 'Wi‑Fi enabled devices', 'wireless', 'Smart plugs, printers and other devices that join your network without cables.', 'monitor', false, IMG.wifiDevices),
    p('wireless-cameras-net', 'Wireless cameras', 'wireless', 'Cameras that connect over Wi‑Fi, ideal where running cable is difficult.', 'webcam', false, IMG.wirelessCamerasNet),

    p('dome-cameras', 'Dome cameras', 'cctv', 'Discreet ceiling cameras for shops, offices, reception areas and corridors. Hard to tamper with.', 'cctv', true, IMG.dome),
    p('bullet-cameras', 'Bullet cameras', 'cctv', 'Weatherproof outdoor cameras for gates, parking and perimeter walls, with long-range night vision.', 'cctv', true, IMG.bullet),
    p('ptz-cameras', 'PTZ cameras', 'cctv', 'Pan, tilt and zoom remotely to follow movement across a large compound or car park.', 'scan-eye', false, IMG.ptz),
    p('box-cameras', 'Box cameras', 'cctv', 'Interchangeable lenses for specialised views such as counters, entrances and warehouses.', 'camera', false, IMG.box),
    p('360-cameras', '360° cameras', 'cctv', 'One fisheye camera covers a whole room, with no blind spots.', 'eye', false, IMG.camera360),
    p('wireless-cameras', 'Wireless cameras', 'cctv', 'Quick to install, no long cable runs. Good for homes and rented premises.', 'webcam', false, IMG.wirelessCameras),
    p('ip-cameras', 'IP cameras', 'cctv', 'High-definition network cameras you can view live on your phone from anywhere.', 'cctv', true, IMG.ip),
    p('thermal-cameras', 'Thermal cameras', 'cctv', 'Detect people and vehicles by heat, in total darkness, fog or smoke.', 'scan-eye', false, IMG.thermal),
    p('anpr-cameras', 'ANPR cameras', 'cctv', 'Automatic number-plate recognition for gates, car parks and fuel stations.', 'car', false, IMG.anpr),
    p('covert-cameras', 'Covert cameras', 'cctv', 'Concealed cameras for sensitive areas such as cash points and stores.', 'eye', false, IMG.covert),

    p('surveillance', 'Surveillance camera systems', 'security', 'Complete recorded camera systems with storage and remote viewing.', 'cctv', false, IMG.surveillance),
    p('access-control', 'Access control systems', 'security', 'Card, fingerprint and PIN entry so only the right people open the right doors.', 'fingerprint', true, IMG.access),
    p('intrusion-detection', 'Intrusion detection systems', 'security', 'Motion sensors, door contacts and alarms that alert you the moment someone breaks in.', 'siren', true, IMG.intrusion),
    p('perimeter-security', 'Perimeter security', 'security', 'Protect fences, walls and gates with beams, sensors and electric fencing.', 'shield-alert', false, IMG.perimeter),
    p('locks', 'Locks and locking systems', 'security', 'Heavy-duty mechanical, electronic and smart locks for doors, gates and stores.', 'lock-keyhole', false, IMG.locks),
    p('security-lighting', 'Security lighting', 'security', 'Motion-activated and dusk-to-dawn lights that deter intruders and help cameras see.', 'lightbulb', false, IMG.lighting),
    p('safes', 'Safe and vault systems', 'security', 'Fire- and burglar-resistant safes for cash, documents and valuables.', 'vault', false, IMG.safes),
    p('vehicle-security', 'Vehicle security products', 'security', 'Trackers, immobilisers and dashcams to protect cars, trucks and boda-bodas.', 'car', false, IMG.vehicle),
    p('visitor-management', 'Visitor management systems', 'security', 'Register, badge and track visitors at schools, offices and gated premises.', 'id-card', false, IMG.visitor),
    p('emergency-comms', 'Emergency communication systems', 'security', 'Panic buttons, intercoms and alert systems so help is one press away.', 'phone-call', false, IMG.emergency),
  ],

  pillars,

  about: {
    heading: 'About Andnet Solutions',
    intro:
      'ANDNET SOLUTIONS is a trusted supply and installation company based on Rukiidi III Street, Fort Portal, Uganda.\n\nWe are experts in the supply, installation, and maintenance of:\n• Commercial and domestic solar systems\n• CCTV cameras and security systems\n• Internet solutions\n\nOur motto is simple: Solving Problems, Satisfying Needs - we deliver reliable, affordable, and professional services to homes, businesses, lodges, and institutions; countrywide.',
    vision:
      'To be the leading internet service provider in the industry, through innovative and reliable internet services, exceptional customer support and a strong commitment to our customers.',
    values: ['Integrity', 'Respect', 'Teamwork', 'Innovation', 'Customer focus'],
    image: '',
  },

  testimonials: [],

  cta: {
    heading: 'Not sure what you need?',
    text: 'Tell us about your building and what you want to achieve. We will visit, survey it for free and recommend the right setup.',
    button: 'Book a free site survey',
  },

  contact: {
    address: 'Rukidi III Street',
    city: 'Fort Portal City, Western Uganda',
    phones: ['0777 607 141', '0705 196 159'],
    email: 'andymwesi10@gmail.com',
    whatsapp: '256705196159',
    hours: '08:00 – 17:30',
    mapQuery: 'Rukidi III Street, Fort Portal, Uganda',
  },

  newsletter: {
    enabled: true,
    heading: 'Get offers and tips',
    text: 'Get 10% off your first purchase when you sign up for our newsletter.',
  },

  social: { facebook: '', instagram: '', x: '', tiktok: '', linkedin: '', youtube: '' },
};
