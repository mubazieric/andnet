// Product ranges and photographs supplied by Andie on 5 December 2026.
// Photos show examples, not a promise of a particular model or current stock.
const ranges = [
  ['hd-cameras', 'HD CCTV cameras', 'cctv', 'HD camera systems with compatible recording equipment, cabling and installation.'],
  ['ip-cameras', 'IP CCTV cameras', 'cctv', 'Network camera systems with suitable recording and remote-viewing options.'],
  ['wifi-cameras', 'Wi-Fi CCTV cameras', 'cctv', 'Wireless camera options for suitable Wi-Fi coverage and supported recording.'],
  ['4g-cameras', '4G CCTV cameras', 'cctv', 'SIM-enabled cameras for sites with suitable mobile coverage. Ask about data and power requirements.'],
  ['dvr-systems', 'DVR systems', 'cctv', 'Digital video recorder systems for compatible HD cameras, with recording storage and cabling selected for your installation.', 'hd-cameras'],
  ['nvr-systems', 'NVR systems', 'cctv', 'Network video recorder systems for compatible IP cameras, with suitable network equipment and recording storage.', 'ip-cameras'],
  ['solar-cameras', 'Solar CCTV cameras', 'cctv', 'Solar-powered camera options for suitable sites. Confirm mobile coverage, battery capacity and recording requirements.', '4g-cameras'],
  ['hard-disks', 'CCTV hard disks', 'cctv', 'Recording storage selected for recorder compatibility, camera count and retention needs.'],
  ['cctv-accessories', 'CCTV camera accessories', 'cctv', 'Camera cables, connectors, power supplies, mounting hardware and installation accessories.'],
  ['wifi-routers', 'Wi-Fi routers', 'wireless', 'Routers for home and office wireless coverage and compatible internet connections.'],
  ['outdoor-routers', 'Outdoor routers', 'wireless', 'Outdoor connectivity equipment selected for your site and available network.'],
  ['simcard-routers', 'SIM card routers', 'wireless', 'Mobile broadband routers. Network compatibility, coverage and data plans must be confirmed.'],
  ['network-switches', 'Internet switches', 'wireless', 'Ethernet switches for connecting wired devices. Ask about port count and PoE requirements.'],
  ['wireless-bridges', 'Wireless bridges', 'wireless', 'Point-to-point wireless links between suitable sites, subject to a line-of-sight survey.'],
  ['access-points', 'Access points', 'wireless', 'Wireless access points for extending suitable indoor or outdoor network coverage.'],
  ['wireless-adapters', 'Wireless adapters', 'wireless', 'Wi-Fi adapters for compatible computers and devices.'],
  ['mifi', 'MiFi', 'wireless', 'Portable mobile Wi-Fi hotspots. Confirm network support, coverage and data requirements.'],
  ['internet-accessories', 'Internet accessories', 'wireless', 'Network cables, connectors, tools and accessories for a reliable installation.'],
  ['solar-panels', 'Solar panels', 'solar', 'Solar panels sized for your energy requirements, installation space and system design.'],
  ['batteries', 'Solar batteries', 'solar', 'Battery storage options matched to compatible charging equipment and backup needs.'],
  ['inverters', 'Inverters', 'solar', 'Inverter options selected for your loads, battery system and installation.'],
  ['charge-controllers', 'Charge controllers', 'solar', 'Solar charging controllers matched to panel voltage, battery type and system capacity.'],
  ['solar-lights', 'Solar lights', 'solar', 'Solar lighting options for suitable outdoor spaces and installation conditions.'],
  ['portable-power', 'Portable power stations', 'solar', 'Portable backup power options. Confirm usable capacity and supported loads before purchase.'],
  ['solar-accessories', 'Solar accessories', 'solar', 'Solar cables, connectors, protection devices, mounting hardware and installation accessories.'],
];

// Andie's quoted messages at 5:32-5:33 PM explicitly reuse these three photos.
module.exports = ranges.map(([id, name, category, description, photo = id]) => ({
  id: `range-${id}`, name, category, description,
  image: `/images/products/client-${photo}.webp`,
  icon: category === 'cctv' ? 'cctv' : category === 'solar' ? 'sun' : 'wifi',
  price: '', availability: 'on-request', featured: ['hd-cameras', 'wifi-routers', 'solar-panels'].includes(id),
  clientPhoto: true,
}));
