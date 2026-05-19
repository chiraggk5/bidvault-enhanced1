require('dotenv').config();
const mongoose = require('mongoose');
const Auction = require('./models/Auction');
const User = require('./models/User');

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

// FIX 3: Large pool of auctions across all categories
// endsAt is set relative to now so they're always fresh
const AUCTION_TEMPLATES = [
  // ELECTRONICS
  {
    title: 'Apple MacBook Pro M3 Max 16"',
    description: 'Brand new sealed MacBook Pro with M3 Max chip, 36GB RAM, 1TB SSD. Space Black. Includes charger and documentation. Perfect for developers and creatives.',
    highlights: ['M3 Max Chip', '36GB Unified Memory', '1TB SSD', 'Space Black', 'AppleCare eligible'],
    category: 'Electronics', emoji: '💻', startingPrice: 180000, minBidIncrement: 1000, isFeatured: true, hoursFromNow: 72
  },
  {
    title: 'Sony PlayStation 5 Slim + 5 Games Bundle',
    description: 'PS5 Slim disc edition, barely used. Includes: God of War Ragnarok, Spider-Man 2, Hogwarts Legacy, FIFA 25, and Elden Ring. All cables and 2 controllers included.',
    highlights: ['PS5 Slim Disc Edition', '5 AAA Games', '2 DualSense Controllers', 'Warranty valid'],
    category: 'Electronics', emoji: '🎮', startingPrice: 55000, minBidIncrement: 500, hoursFromNow: 24
  },
  {
    title: 'Samsung 65" QN90C Neo QLED 4K TV',
    description: 'Flagship Neo QLED TV with Quantum Matrix Technology. HDR2000, 144Hz gaming mode. Wall mount included. Only 6 months old, flawless condition.',
    highlights: ['65 inch 4K Neo QLED', 'HDR2000 brightness', '144Hz Gaming Mode', 'Wall mount included'],
    category: 'Electronics', emoji: '📺', startingPrice: 120000, minBidIncrement: 2000, hoursFromNow: 48
  },
  {
    title: 'DJI Mavic 3 Pro Drone — Fly More Combo',
    description: 'Professional 3-camera drone with Hasselblad primary lens. Fly More Combo includes 3 batteries, charging hub, ND filter set, shoulder bag. Under 2 hours total flight time.',
    highlights: ['Hasselblad primary camera', '3-camera system', 'Fly More Combo', '46 min flight time'],
    category: 'Electronics', emoji: '🚁', startingPrice: 195000, minBidIncrement: 2000, isFeatured: true, hoursFromNow: 96
  },
  {
    title: 'iPhone 16 Pro Max 256GB — Desert Titanium',
    description: 'Brand new iPhone 16 Pro Max, factory sealed. Indian variant with full warranty. Desert Titanium, 256GB storage. Includes all accessories.',
    highlights: ['A18 Pro chip', '5x Optical Zoom', 'Action button', 'Indian warranty'],
    category: 'Electronics', emoji: '📱', startingPrice: 130000, minBidIncrement: 1000, hoursFromNow: 36
  },

  // WATCHES
  {
    title: 'Rolex Submariner Date 2022 — Blue Dial',
    description: 'Authentic Rolex Submariner Date in Oystersteel and yellow gold. Reference 126613LB, blue dial/bezel. Box and papers. Serviced 2024.',
    highlights: ['Box & Papers', 'Serviced 2024', 'Ref. 126613LB', '300m water resistant'],
    category: 'Watches', emoji: '⌚', startingPrice: 1500000, minBidIncrement: 10000, isFeatured: true, hoursFromNow: 120
  },
  {
    title: 'Omega Speedmaster Professional Moonwatch',
    description: 'The iconic Moonwatch — manual winding chronograph. Reference 310.30.42.50.01.001. Unpolished case, hesalite crystal. Full set with box and papers.',
    highlights: ['Manual wind', 'Hesalite crystal', 'Full set', 'Calibre 3861'],
    category: 'Watches', emoji: '🕐', startingPrice: 500000, minBidIncrement: 5000, hoursFromNow: 84
  },
  {
    title: 'Casio G-Shock MT-G MTG-B3000 Limited',
    description: 'Limited edition G-Shock with full metal case and Bluetooth. Solar charging, Multi-Band 6 atomic timekeeping. Never worn, full set.',
    highlights: ['Full Metal case', 'Solar + Bluetooth', 'Multi-Band 6 Atomic', 'Limited edition'],
    category: 'Watches', emoji: '⌚', startingPrice: 85000, minBidIncrement: 1000, hoursFromNow: 30
  },

  // ART
  {
    title: 'Original Oil Painting — Sunset Over Goa',
    description: 'Large-format original oil on canvas by Mumbai artist Priya Nair. 36×48 inches. Signed, authenticated, provenance certificate included.',
    highlights: ['Original artwork', 'Signed by artist', 'Certificate of authenticity', '36×48 inches'],
    category: 'Art', emoji: '🎨', startingPrice: 85000, minBidIncrement: 2000, hoursFromNow: 48
  },
  {
    title: 'Watercolour Series — Varanasi Ghats (Set of 3)',
    description: 'A stunning triptych of Varanasi ghats at dawn, painted in 2023 by artist Arjun Mehta. Each piece 18×24 inches. Framed and ready to hang.',
    highlights: ['Set of 3 paintings', 'Framed', 'Dawn series', 'Signed by artist'],
    category: 'Art', emoji: '🖼️', startingPrice: 60000, minBidIncrement: 1500, hoursFromNow: 60
  },
  {
    title: 'Bronze Sculpture — Dancing Shiva (Modern)',
    description: 'Limited edition (5/20) bronze sculpture by Bengaluru sculptor Ramesh Iyer. 18 inches tall. Certificate of authenticity and artist bio included.',
    highlights: ['Limited edition 5/20', 'Signed sculpture', 'Certificate included', '18 inch height'],
    category: 'Art', emoji: '🗿', startingPrice: 140000, minBidIncrement: 3000, isFeatured: true, hoursFromNow: 90
  },

  // JEWELLERY
  {
    title: 'Natural Diamond Solitaire Ring — 2.5ct GIA',
    description: 'GIA-certified natural diamond solitaire in 18K white gold. 2.5 carat, VS1 clarity, E colour. Perfect for engagement or investment.',
    highlights: ['GIA Certified', '2.5ct Natural Diamond', 'VS1 / E colour', '18K White Gold'],
    category: 'Jewellery', emoji: '💍', startingPrice: 650000, minBidIncrement: 5000, isFeatured: true, hoursFromNow: 144
  },
  {
    title: 'Polki Diamond Choker Set — Rajasthani Heritage',
    description: 'Authentic Rajasthani polki diamond choker necklace with matching earrings. Set in 22K gold. Certified. Ideal for bridal or festive wear.',
    highlights: ['22K Gold', 'Polki diamonds', 'Matching earrings', 'Heritage craftsmanship'],
    category: 'Jewellery', emoji: '💎', startingPrice: 280000, minBidIncrement: 3000, hoursFromNow: 72
  },
  {
    title: 'Emerald & Gold Bangles — Hyderabadi Style (Set of 4)',
    description: 'Handcrafted 22K gold bangles with natural emerald inserts. Hyderabadi craftsmanship. Hallmarked. Set of 4 bangles, total weight ~50g.',
    highlights: ['22K Hallmarked', 'Natural emeralds', 'Set of 4', 'Handcrafted'],
    category: 'Jewellery', emoji: '📿', startingPrice: 320000, minBidIncrement: 4000, hoursFromNow: 80
  },

  // VEHICLES
  {
    title: 'Royal Enfield Bullet 350 — Signals Edition 2023',
    description: 'Barely used Royal Enfield Bullet 350 Signals Desert Sand. Only 3,200 km. Full service history. All accessories included. No accidents.',
    highlights: ['3,200 km only', 'Full service history', 'Signals Edition', 'All accessories'],
    category: 'Vehicles', emoji: '🏍️', startingPrice: 175000, minBidIncrement: 2000, hoursFromNow: 96
  },
  {
    title: 'Honda City e:HEV ZX 2023 — Pearl White',
    description: 'Hybrid Honda City ZX top variant. 22 km/l claimed efficiency. 18,000 km, single owner, all service at Honda. Sunroof, wireless carplay, ADAS.',
    highlights: ['Hybrid engine', '18,000 km', 'Single owner', 'Full Honda service'],
    category: 'Vehicles', emoji: '🚗', startingPrice: 1350000, minBidIncrement: 10000, isFeatured: true, hoursFromNow: 168
  },
  {
    title: 'Yezdi Adventure 300 — 2022 — Barely Used',
    description: 'Yezdi Adventure with Metzeler Karoo tyres, Showa suspension, slipper clutch. 4,500 km only. Full service done. Ideal for touring.',
    highlights: ['4,500 km', 'Showa suspension', 'Touring-ready', 'Full service done'],
    category: 'Vehicles', emoji: '🏕️', startingPrice: 195000, minBidIncrement: 2000, hoursFromNow: 52
  },

  // REAL ESTATE
  {
    title: '2BHK Flat — Whitefield, Bengaluru (Resale)',
    description: 'Well-maintained 2BHK in a gated community in Whitefield. 1,100 sqft, 3rd floor, East facing. Club house, gym, pool. Ready to register.',
    highlights: ['1,100 sqft', 'East facing', 'Gated community', 'Club + Pool + Gym'],
    category: 'Real Estate', emoji: '🏠', startingPrice: 7500000, minBidIncrement: 50000, isFeatured: true, hoursFromNow: 240
  },
  {
    title: 'Commercial Shop — 350 sqft, MG Road Pune',
    description: 'Ground-floor commercial shop on MG Road, Pune. High footfall area. Currently rented at ₹35,000/month. Clear title, immediate possession.',
    highlights: ['350 sqft GF', 'Rented at ₹35K/month', 'Clear title', 'MG Road, Pune'],
    category: 'Real Estate', emoji: '🏢', startingPrice: 12000000, minBidIncrement: 100000, hoursFromNow: 300
  },

  // ANTIQUES
  {
    title: 'Chola Period Brass Nataraja — 18th Century',
    description: 'Authenticated 18th century Chola-style brass Nataraja. 14 inches. Archaeological survey documentation. Acquired from a Tanjore temple collection.',
    highlights: ['Authenticated antique', 'Archaeological docs', 'Chola period', '14 inch height'],
    category: 'Antiques', emoji: '🏺', startingPrice: 320000, minBidIncrement: 5000, hoursFromNow: 168
  },
  {
    title: 'Victorian Mahogany Writing Desk — c.1880',
    description: 'Exquisite Victorian-era mahogany writing desk with brass fittings. 3 drawers, original lock and keys. Professionally restored. 140×70 cm.',
    highlights: ['Victorian era c.1880', 'Original brass fittings', 'Professionally restored', 'Original keys'],
    category: 'Antiques', emoji: '🪑', startingPrice: 185000, minBidIncrement: 3000, hoursFromNow: 120
  },
  {
    title: 'Mughal Miniature Painting — 17th Century',
    description: 'Authenticated Mughal miniature painting on mica sheet. Depicts a royal court scene. 6×9 inches. Museum-quality framing. Certificate of authenticity.',
    highlights: ['17th century', 'Mughal style', 'Museum framing', 'Authenticated'],
    category: 'Antiques', emoji: '📜', startingPrice: 450000, minBidIncrement: 10000, isFeatured: true, hoursFromNow: 200
  },

  // FASHION
  {
    title: 'Hermès Birkin 30 — Togo Rouge H, GHW',
    description: 'Authentic Hermès Birkin 30 in Rouge H Togo leather, gold hardware. Full set: dust bag, box, clochette, keys, lock. Excellent condition.',
    highlights: ['100% Authentic', 'Full set', 'Togo leather', 'Gold hardware'],
    category: 'Fashion', emoji: '👜', startingPrice: 1200000, minBidIncrement: 10000, isFeatured: true, hoursFromNow: 72
  },
  {
    title: 'Canali Navy Wool Suit — Italian Made (44R)',
    description: 'Brand new Canali suit in Super 130s wool. Navy pinstripe. 44R. Made in Italy. Full canvas construction. Includes extra button set.',
    highlights: ['Super 130s Wool', 'Full canvas', 'Made in Italy', 'Never worn'],
    category: 'Fashion', emoji: '👔', startingPrice: 85000, minBidIncrement: 1500, hoursFromNow: 40
  },

  // SPORTS
  {
    title: 'Signed Virat Kohli Cricket Bat — 2023 WC',
    description: 'Autographed SG cricket bat used during the 2023 Cricket World Cup campaign. Certificate of authenticity from BCCI. Display stand included.',
    highlights: ['Player autographed', 'BCCI certified', 'WC 2023 bat', 'Display stand'],
    category: 'Sports', emoji: '🏏', startingPrice: 250000, minBidIncrement: 5000, isFeatured: true, hoursFromNow: 96
  },
  {
    title: 'Trek Domane SL 6 Road Bike — 2023',
    description: 'Carbon fibre endurance road bike, 54cm frame. Shimano Ultegra groupset, disc brakes. Ridden only 500 km. Includes pedals, cage, computer mount.',
    highlights: ['Carbon frame', 'Shimano Ultegra', 'Disc brakes', '500 km ridden'],
    category: 'Sports', emoji: '🚴', startingPrice: 225000, minBidIncrement: 3000, hoursFromNow: 60
  },
  {
    title: 'Wilson Pro Staff RF97 — Signed by Federer',
    description: 'Roger Federer signature Wilson Pro Staff RF97 tennis racket. Authentication certificate from Wilson. Collector grade, mint condition.',
    highlights: ['Player autographed', 'Wilson certified', 'RF97 frame', 'Mint condition'],
    category: 'Sports', emoji: '🎾', startingPrice: 180000, minBidIncrement: 3000, hoursFromNow: 78
  },

  // COLLECTIBLES
  {
    title: '1952 Topps Mickey Mantle — PSA Grade 4',
    description: 'Iconic 1952 Topps Mickey Mantle baseball card, PSA graded VG-EX 4. One of the most coveted cards in the hobby. Includes PSA slab and certificate.',
    highlights: ['PSA Graded 4', '1952 Topps', 'Mickey Mantle', 'Authenticated'],
    category: 'Collectibles', emoji: '🃏', startingPrice: 800000, minBidIncrement: 20000, isFeatured: true, hoursFromNow: 192
  },
  {
    title: 'India Independence Day Stamp Collection',
    description: 'Rare first-edition stamp collection from 1947 Independence Day. 24 stamps in near-mint condition. Certified by Philatelic Society of India.',
    highlights: ['First edition 1947', '24 stamps', 'Near mint', 'PSI Certified'],
    category: 'Collectibles', emoji: '📮', startingPrice: 95000, minBidIncrement: 2000, hoursFromNow: 110
  },
  {
    title: 'Limited First Edition — Harry Potter Set (1st UK)',
    description: 'Complete Harry Potter series, UK first editions, all 7 books. Books 1-4 with original covers. Professionally stored. Minor shelf wear only.',
    highlights: ['UK First Editions', 'All 7 books', 'Original covers', 'Professionally stored'],
    category: 'Collectibles', emoji: '📚', startingPrice: 350000, minBidIncrement: 5000, hoursFromNow: 144
  }
];

async function seed() {
  if (!mongoUri) { console.error('Missing MONGODB_URI'); process.exit(1); }
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB');

  await Auction.deleteMany({});
  console.log('🗑️  Cleared existing auctions');

  // Ensure admin user
  let admin = await User.findOne({ isAdmin: true });
  if (!admin) {
    admin = await User.create({
      email: 'admin@bidvault.com',
      password: 'admin123',
      username: 'admin',
      isAdmin: true
    });
    console.log('✅ Admin user created: admin@bidvault.com / admin123');
  }

  // Create auctions with staggered end times
  const auctions = AUCTION_TEMPLATES.map(t => {
    const { hoursFromNow, ...rest } = t;
    return {
      ...rest,
      currentPrice: rest.startingPrice,
      endsAt: new Date(Date.now() + hoursFromNow * 60 * 60 * 1000),
      status: 'active'
    };
  });

  await Auction.insertMany(auctions);
  console.log(`✅ Created ${auctions.length} sample auctions across all categories`);

  await mongoose.disconnect();
  console.log('🚀 Seed complete!');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
