const products = require('./client-catalogue');
const seen = new Set();
const gallery = products.filter((p) => {
  if (seen.has(p.image)) return false;
  seen.add(p.image);
  return true;
}).map((p) => ({ title: p.name, category: p.category, image: p.image, caption: 'Client-supplied product photograph. Confirm exact models and availability with Andnet.' }));
module.exports = {
  gallery,
  navigationImages: {
    cctv: '/images/navigation/cctv.png',
    internet: '/images/navigation/internet.png',
    solar: '/images/navigation/solar.png',
  },
  logoImage: '/images/navigation/hero-logo.png',
  introAddition: 'that delivers products, services and solutions countrywide',
};
