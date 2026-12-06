// Andie's December 6 messages, 5:47–11:35 AM. Model/coverage limitations stay explicit.
const companyIntro = 'ANDNET SOLUTIONS is a trusted supply and installation company based on Rukiidi III Street, Fort Portal, Uganda.\n\nWe are experts in the supply, installation, and maintenance of:\n• Commercial and domestic solar systems\n• CCTV cameras and security systems\n• Internet solutions\n\nOur motto is simple: Solving Problems, Satisfying Needs - we deliver reliable, affordable, and professional services to homes, businesses, lodges, and institutions; countrywide.';
const serviceIcon = (id) => `/images/service-icons/${id}.webp`;
const services = {
  cctv: {
    title: 'CCTV',
    summary: 'Protecting People, Projects, and Property.\n\nSee everything. Miss nothing. CCTV for your home and business, protected 24/7.',
    items: [
      { title: 'Site Assessment', description: 'We review your location, risks, goals, and operating conditions before recommending the right solution. Our team helps identify camera placement, coverage needs, power options, connectivity, and service requirements.', image: serviceIcon('site-assessment') },
      { title: 'Installation', description: 'Andnet handles delivery, setup, and system configuration so your solution is ready to support your security, safety, monitoring, or project goals. Our engineers manage the installation with minimal disruption.', image: serviceIcon('installation') },
      { title: 'Connectivity', description: 'We provide the connectivity needed to support live monitoring, remote access, alerts, reporting, and cloud-based visibility. This helps customers deploy systems in locations without fixed internet or existing infrastructure.', image: serviceIcon('connectivity') },
      { title: 'Live Monitoring', description: 'When alerts are triggered, trained operators access live footage, verify activity, and follow agreed escalation procedures. This supports faster response and helps reduce the pressure on your internal teams. Monitoring arrangements and response scope are agreed for each installation.', image: serviceIcon('live-monitoring') },
      { title: 'Maintenance and Support', description: 'Our team keeps your systems performing with technical support, remote diagnostics, maintenance, and account management. We help resolve issues quickly and keep your solution aligned with changing needs.', image: serviceIcon('maintenance-support') },
      { title: 'Reporting and Access', description: 'Authorised users can access footage, alerts, reports, and key system information through a dedicated cloud platform where supported. This gives your teams a clearer view of activity, incidents, and performance across their locations.', image: serviceIcon('reporting-access') },
    ],
  },
  internet: {
    title: 'Internet',
    summary: 'Fast Internet That Never Lets You Down.\n\nWork, Study & Stream Without Buffering.',
    items: [
      { title: 'Internet Site Assessment', description: 'An Internet site assessment involves planning, measuring, and validating network coverage, capacity, and interference in a building to make sure internet equipment performs reliably. It combines floor-plan modelling before installation with real-world measurements afterward.', icon: 'clipboard-check' },
      { title: 'Internet Installation', description: 'Internet installation involves surveying your space, running network cabling, mounting access points or routers, and configuring security and coverage for reliable connectivity.', icon: 'router' },
      { title: 'Maintenance and Support', description: 'Internet maintenance and support covers proactive upkeep, coverage audits, hardware servicing, and troubleshooting for networks across homes, offices, or multi-site facilities.', icon: 'wrench' },
    ],
  },
  solar: {
    title: 'Solar',
    summary: 'Say Goodbye to Blackouts. Power Your Home & Business With the Sun, Day & Night.',
    items: [
      { title: 'Site Assessment', description: 'A solar site assessment evaluates a property’s sunlight exposure, roof or ground space, structure, and electrical setup before designing or installing a solar system. It ensures the system fits safely, avoids shading losses, and matches your actual energy needs.', icon: 'clipboard-check' },
      { title: 'Installation', description: 'Solar installation involves assessing the location, mounting the panels and electrical hardware, wiring the system, and testing it before commissioning.', icon: 'sun' },
      { title: 'Maintenance and Support', description: 'Regular maintenance keeps a solar system running safely and protects its output. Dirt, dust and electrical wear can reduce generation. We provide panel cleaning, electrical and hardware checks, inverter and battery health checks, performance monitoring, and replacement of damaged components.', icon: 'wrench' },
    ],
  },
};
const solutions = [
  {
    id: 'cctv', title: 'CCTV', promise: 'Security',
    note: 'Remote viewing and audio features depend on compatible equipment, working power and internet access. Monitoring services and escalation arrangements are agreed separately.',
    items: [
      { title: 'Desktop & remote access', description: 'We connect your DVR or NVR to a router via Ethernet, install Video Management Software (VMS) on your PC, and enable remote viewing.', icon: 'monitor' },
      { title: 'Mobile viewing', description: 'We connect your camera or DVR/NVR to the internet and pair it with a mobile app so you can start viewing remotely online.', icon: 'smartphone' },
      { title: 'Monitor or TV Display', description: 'We connect your DVR/NVR’s HDMI or VGA output directly to a compatible HDMI/VGA input on a monitor or TV so you can view your cameras on site.', icon: 'tv' },
    ],
  },
  {
    id: 'internet', title: 'Internet', promise: 'Connectivity',
    note: 'Connection availability, speeds, pricing and performance depend on provider coverage, plans, equipment and site conditions. We confirm the suitable option before installation.',
    items: [
      { title: 'Broadband internet', description: 'High-speed, always-on internet delivered via wireless/4G/5G home routers using compatible ISP SIM cards, subject to local network coverage.', icon: 'router' },
      { title: 'Microwave', description: 'We install a fixed wireless broadband connection that transmits data using high-frequency radio waves between a service provider’s tower or point of presence (PoP) and a receiver dish or antenna mounted at your location.', icon: 'radio-tower' },
      { title: 'Fiber internet', description: 'If fiber internet is within your reach, we connect you for fast web browsing, heavy online gaming and downloads, multiple-device streaming, video and music streaming, CCTV connectivity and more through a reliable fiber cable connection.', icon: 'cable' },
      { title: 'Starlink', description: 'Fast internet options for rural and remote places where other connections may be difficult to install. We help assess a suitable Starlink setup and available plans, subject to service availability, the selected plan and a clear view of the sky.', icon: 'satellite' },
    ],
  },
  {
    id: 'solar', title: 'Solar', promise: 'Reliable power',
    note: 'We size panels, inverters and batteries for your loads. Battery runtime depends on usage and available charge; backup capacity is not unlimited.',
    items: [
      { title: 'When sunshine is sufficient', description: 'Suitable hybrid / pass-through inverter systems can supply connected loads directly from solar, without drawing on the batteries when solar output covers demand.', icon: 'sun' },
      { title: 'Store the extra energy', description: 'Available surplus solar energy can charge the batteries, subject to inverter settings and battery capacity.', icon: 'battery-charging' },
      { title: 'When solar output falls', description: 'At night or when sunlight is insufficient, stored battery energy can power connected loads within the system’s configured operating limits.', icon: 'moon' },
    ],
  },
];
const productBenefits = {
  'range-wifi-cameras': {
    features: ['Designed to minimise video loss', 'No network cable needed', 'Easy to install', 'Two-way audio on supported models'],
    featureNote: 'Confirm features for the exact model. Wireless cameras still need suitable power, Wi-Fi and recording storage; uninterrupted recording cannot be guaranteed.',
  },
  'range-ip-cameras': {
    features: ['Crystal-clear image quality', 'Clear sound quality on supported models', 'Two-way audio on supported models', 'Premium product options'],
    featureNote: 'Image resolution, audio and two-way communication depend on the exact camera and recorder model. Ask us to confirm the specification.',
  },
};
module.exports = { companyIntro, services, solutions, productBenefits };
