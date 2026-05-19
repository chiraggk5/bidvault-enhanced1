// Auto-respawn pool: when an auction ends, a new one from this pool is created
const RESPAWN_POOL = [
  {
    title: 'Apple AirPods Pro 2nd Gen — Sealed',
    description: 'Brand new sealed Apple AirPods Pro 2nd generation. Active Noise Cancellation, Transparency mode, USB-C charging case. Full warranty.',
    highlights: ['Active Noise Cancellation', 'USB-C case', 'H2 chip', 'Full warranty'],
    category: 'Electronics', emoji: '🎧', startingPrice: 22000, minBidIncrement: 200
  },
  {
    title: 'Titan Edge Slimmest Watch — Special Edition',
    description: 'Titan Edge, world\'s slimmest watch. Sapphire crystal, titanium case. Special Edition with engraved dial. Box and papers.',
    highlights: ['World\'s slimmest', 'Sapphire crystal', 'Titanium case', 'Special Edition'],
    category: 'Watches', emoji: '⌚', startingPrice: 18000, minBidIncrement: 300
  },
  {
    title: 'Handwoven Banarasi Silk Saree — Pure Zari',
    description: 'Exquisite handwoven Banarasi silk saree in royal blue with gold zari work. Comes with matching blouse piece. Weaver certified.',
    highlights: ['Pure silk', 'Gold zari', 'Handwoven', 'Weaver certified'],
    category: 'Fashion', emoji: '👗', startingPrice: 35000, minBidIncrement: 500
  },
  {
    title: 'Nikon Z6 III Mirrorless Camera Body',
    description: 'Latest Nikon Z6 III with partial-stacked sensor. 24.5MP, 6K RAW video, 120fps. Under 500 actuations. Comes with body cap and strap.',
    highlights: ['24.5MP sensor', '6K RAW video', 'Under 500 actuations', 'Full frame'],
    category: 'Electronics', emoji: '📷', startingPrice: 215000, minBidIncrement: 2000
  },
  {
    title: 'Rare 100-Year Old Teak Rocking Chair',
    description: 'Antique teak rocking chair with carved back. Circa 1920s. Fully restored, original finish preserved. Strong and comfortable.',
    highlights: ['Circa 1920s', 'Teak wood', 'Professionally restored', 'Carved back'],
    category: 'Antiques', emoji: '🪑', startingPrice: 45000, minBidIncrement: 1000
  },
  {
    title: 'MS Dhoni Signed Jersey — 2011 World Cup',
    description: 'Autographed MS Dhoni Indian cricket jersey from 2011 World Cup era. Framed with authentication certificate. Collector\'s item.',
    highlights: ['Player autographed', 'Framed', 'Authentication cert', '2011 WC era'],
    category: 'Sports', emoji: '🏏', startingPrice: 120000, minBidIncrement: 2000
  },
  {
    title: 'Vintage Mysore Rosewood Chess Set',
    description: 'Hand-carved Mysore rosewood chess set with sandalwood pieces. Foldable board. Circa 1970. Excellent condition.',
    highlights: ['Rosewood & Sandalwood', 'Handcarved', 'Foldable board', 'Circa 1970'],
    category: 'Collectibles', emoji: '♟️', startingPrice: 28000, minBidIncrement: 500
  },
  {
    title: 'Emerald Pendant in 22K Gold — Natural Stone',
    description: 'Oval-cut natural Colombian emerald pendant in 22K gold. 3.5 carats, GIA certificate. Chain included.',
    highlights: ['Colombian emerald', '3.5 carats', 'GIA certified', '22K Gold'],
    category: 'Jewellery', emoji: '💚', startingPrice: 95000, minBidIncrement: 2000
  },
  {
    title: 'Bajaj Chetak Electric Scooter — 2023',
    description: 'Bajaj Chetak electric scooter, metallic blue. 3,800 km. Charged at home, full service history at Bajaj. Swap-ready battery.',
    highlights: ['Electric', '3,800 km', 'Home charging', 'Full service history'],
    category: 'Vehicles', emoji: '🛵', startingPrice: 115000, minBidIncrement: 1500
  },
  {
    title: 'Abstract Canvas Print — NFT Inspired Art',
    description: 'Large 48×48 inch abstract canvas print inspired by generative AI art. Artist-signed, limited run of 10. UV-coated, gallery wrapped.',
    highlights: ['48×48 inch', 'Limited run (10)', 'Gallery wrapped', 'Artist signed'],
    category: 'Art', emoji: '🎨', startingPrice: 40000, minBidIncrement: 1000
  }
];

// Pick a random template, set endsAt 1-6 hours from now
function getRandomRespawnAuction() {
  const template = RESPAWN_POOL[Math.floor(Math.random() * RESPAWN_POOL.length)];
  const hoursFromNow = 1 + Math.floor(Math.random() * 5); // 1–5 hours
  return {
    ...template,
    currentPrice: template.startingPrice,
    endsAt: new Date(Date.now() + hoursFromNow * 60 * 60 * 1000),
    status: 'active',
    isFeatured: false
  };
}

module.exports = { getRandomRespawnAuction };
