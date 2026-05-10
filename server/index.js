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
const Auction = require('./models/Auction');
const User = require('./models/User');
const { ensureAdminUser, logAdminBootstrapResult } = require('./utils/adminBootstrap');

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
const FRONTEND_URL = process.env.FRONTEND_URL || '';

// Build allowed origins list
const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'];
if (FRONTEND_URL) allowedOrigins.push(FRONTEND_URL);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (curl, mobile apps) or from allowed list
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // permissive for now; tighten after confirming deployment URL
    }
  },
  credentials: true
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling']
});

app.set('io', io);

// ─── MIDDLEWARE ───
app.use(cors(corsOptions));
app.use(express.json());

// ─── API ROUTES ───
app.use('/api/auth', authRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/admin', adminRoutes);

// ─── SERVE REACT BUILD (only in production) ───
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
  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
});

// ─── AUCTION EXPIRY CHECKER (runs every 30s) ───
setInterval(async () => {
  try {
    const expired = await Auction.find({
      status: 'active',
      endsAt: { $lte: new Date() }
    });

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

      console.log(`🏁 Auction ended: ${auction.title} — Winner: ${auction.winner}`);
    }
  } catch (err) {
    console.error('Expiry check error:', err.message);
  }
}, 30 * 1000);

// ─── CONNECT & LISTEN ───
const PORT = process.env.PORT || 5000;

if (!mongoUri) {
  console.error('❌ Missing MONGODB_URI in .env');
  process.exit(1);
}

mongoose.connect(mongoUri)
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    const adminResult = await ensureAdminUser();
    logAdminBootstrapResult(adminResult);
    server.listen(PORT, () => {
      console.log(`🚀 BidVault server running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
