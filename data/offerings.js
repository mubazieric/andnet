// Client's CCTV / Internet / Solar structure. Model examples are not stock claims.
const pillars = [
  {
    id: 'cctv', title: 'CCTV', promise: 'Security', icon: 'cctv', category: 'cctv',
    products: ['HD CCTV cameras', 'IP CCTV cameras', 'Wi-Fi kits', '4G cameras', 'DVR systems', 'NVR systems', 'Solar CCTV cameras', 'Hard disks', 'CCTV camera accessories'],
    services: ['Installation', 'Maintenance & support', 'Troubleshooting & repairs'],
    solutions: ['Home security systems', 'Business surveillance', 'Farm & remote monitoring'],
  },
  {
    id: 'internet', title: 'Internet', promise: 'Connectivity', icon: 'wifi', category: 'wireless',
    products: ['Wi-Fi routers', 'Outdoor routers', 'SIM-card routers', 'Network switches', 'Wireless bridges', 'Access points', 'Network adapters', 'MiFis', 'Internet accessories', 'Software controllers', 'Hardware controllers'],
    services: ['Installation', 'Network setup & optimization', 'Ongoing support'],
    solutions: ['Home & office Wi-Fi', 'Business connectivity', 'Remote site internet'],
  },
  {
    id: 'solar', title: 'Solar', promise: 'Reliable power', icon: 'sun', category: 'solar',
    products: ['Solar panels', 'Solar batteries', 'Solar inverters', 'Charge controllers', 'Solar lights', 'Portable power stations', 'Solar accessories'],
    services: ['Installation', 'System maintenance', 'Battery replacement'],
    solutions: ['Home solar systems', 'Business solar power', 'Off-grid solar solutions', 'Hybrid solar systems'],
  },
];

const model = (id, name, category, description, icon, source, imageSource) => ({
  id, name, category, description, icon, source, imageSource,
  image: `/images/products/${id}.webp`, price: '', featured: true, reference: true,
});

const models = [
  model('tapo-c460', 'TP-Link Tapo C460', 'cctv',
    'Battery-powered outdoor security camera. A real-model example for wireless monitoring; compatible solar charging options can be discussed.',
    'cctv', 'https://www.tapo.com/en/product/tapo-c460-security-camera/',
    'https://static.tp-link.com/upload/image-line/Tapo_C460_US_1.0_Product_Images_03_normal_20250523212423f.jpg'),
  model('tapo-c520ws', 'TP-Link Tapo C520WS', 'cctv',
    'Outdoor pan/tilt Wi-Fi security camera with 2K QHD video and colour night vision. Discuss placement, recording and remote access with us.',
    'cctv', 'https://www.tapo.com/en/product/smart-camera/tapo-c520ws/',
    'https://static.tp-link.com/upload/image-line/Tapo_C520WS_EU_1.0_overview_01_normal_20230518095424i.jpg'),
  model('archer-be230', 'TP-Link Archer BE230', 'wireless',
    'BE3600 dual-band Wi-Fi 7 router for home and office networking. Actual internet speed depends on your connection and devices.',
    'router', 'https://www.tp-link.com/en/home-networking/wifi-router/archer-be230/',
    'https://static.tp-link.com/upload/image-line/Archer_BE230_US_1.0_01_large_20231212120701s.jpg'),
  model('archer-mr600', 'TP-Link Archer MR600', 'wireless',
    '4G+ Cat6 SIM-card router with dual-band Wi-Fi and Gigabit Ethernet. Network compatibility and local mobile coverage must be checked.',
    'router', 'https://www.tp-link.com/en/home-networking/3g-4g-router/archer-mr600/',
    'https://static.tp-link.com/upload/image-line/Archer_MR600_EU_3.0_1_large_20221107080638m.jpg'),
  model('victron-multiplus-ii', 'Victron MultiPlus-II', 'solar',
    'Inverter/charger family for appropriately designed battery and hybrid power systems. We assess the suitable model, battery bank and solar equipment for your loads.',
    'zap', 'https://www.victronenergy.com/inverters-chargers/multiplus-ii',
    'https://www.victronenergy.com/upload/products/MultiPlus-II_nw.png'),
  model('victron-smartsolar', 'Victron SmartSolar MPPT 100/50', 'solar',
    'Solar charge controller for compatible panel and battery configurations. Electrical ratings and system sizing must be checked before installation.',
    'sun', 'https://www.victronenergy.com/solar-charge-controllers/smartsolar-100-30-100-50',
    'https://www.victronenergy.com/upload/products/SmartSolar%20MPPT%20100-50%20%28top%29.png'),
];

module.exports = { pillars, models };
