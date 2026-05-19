require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const auctionRoutes = require('./routes/auctions');
const adminRoutes = require('./routes/admin');
const aiRoutes = require('./routes/ai');
const Auction = require('./models/Auction');
const User = require('./models/User');
const { getRandomRespawnAuction } = require('./auctionTemplates');

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
const FRONTEND_URL = process.env.FRONTEND_URL || '';

const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'];
if (FRONTEND_URL) allowedOrigins.push(FRONTEND_URL);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(null, true); // permissive; tighten after confirming deployment URL
  },
  credentials: true
};

const app = express();
// Simple request logger to help debug 404s from the client
app.use((req, res, next) => {
  console.log('HTTP', req.method, req.originalUrl);
  next();
});
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling']
});

app.set('io', io);

app.use(cors(corsOptions));
app.use(express.json());

// ─── API ROUTES ───
app.use('/api/auth', authRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);   // FIX 4: AI assistant

// ─── SERVE REACT BUILD (only when frontend not hosted separately) ───
if (process.env.NODE_ENV === 'production' && !FRONTEND_URL) {
  const clientBuild = path.join(__dirname, '../client/dist');
  app.use(express.static(clientBuild));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuild, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ status: 'BidVault API running', version: '2.0.0' }));
}

// ─── SOCKET.IO ───
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  socket.on('disconnect', () => console.log(`❌ Disconnected: ${socket.id}`));
});

// ─── AUCTION EXPIRY CHECKER + AUTO-RESPAWN (every 30s) ───
setInterval(async () => {
  try {
    const expired = await Auction.find({ status: 'active', endsAt: { $lte: new Date() } });

    for (const auction of expired) {
      auction.status = 'ended';
      auction.winner = auction.leadingBidder || null;
      auction.winnerId = auction.leadingBidderId || null;
      await auction.save();

      if (auction.winnerId) {
        await User.findByIdAndUpdate(auction.winnerId, {
          $inc: { wonAuctions: 1, totalSpent: auction.currentPrice }
        });
      }

      io.emit('auction:ended', {
        auctionId: auction._id,
        title: auction.title,
        emoji: auction.emoji,
        winner: auction.winner,
        finalPrice: auction.currentPrice
      });
      console.log(`🏁 Auction ended: ${auction.title} — Winner: ${auction.winner || 'none'}`);

      // FIX 3: AUTO-RESPAWN — create a new auction from the pool
      try {
        const newAuction = await Auction.create(getRandomRespawnAuction());
        io.emit('auction:new', newAuction);
        console.log(`🔄 Respawned new auction: ${newAuction.title}`);
      } catch (respawnErr) {
        console.error('Respawn error:', respawnErr.message);
      }
    }
  } catch (err) {
    console.error('Expiry check error:', err.message);
  }
}, 30 * 1000);

// ─── SEED ADMIN IF NONE EXISTS ───
async function seedAdmin() {
  const adminExists = await User.findOne({ isAdmin: true });
  if (!adminExists) {
    await User.create({ email: 'admin@bidvault.com', password: 'admin123', username: 'admin', isAdmin: true });
    console.log('✅ Default admin created: admin@bidvault.com / admin123');
  }
}

// ─── CONNECT & LISTEN ───
const PORT = process.env.PORT || 5000;

if (!mongoUri) { console.error('❌ Missing MONGODB_URI in .env'); process.exit(1); }

mongoose.connect(mongoUri)
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    await seedAdmin();
    server.listen(PORT, () => console.log(`🚀 BidVault running at http://localhost:${PORT}`));
  })
  .catch(err => { console.error('❌ MongoDB connection failed:', err.message); process.exit(1); });
