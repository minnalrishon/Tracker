import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { categorizeFund, isDirectGrowth, cleanSchemeName, Scheme, FundCategory } from './utils/fundParser';

const app = express();
const PORT = process.env.PORT || 5001;
const API_BASE_URL = 'https://api.mfapi.in/mf';

app.use(cors());
app.use(express.json());

// Global logger
app.use((req, res, next) => {
  console.log(`[BACKEND] ${req.method} ${req.url}`);
  next();
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
// Add / remove users from this list. Passwords are SHA-256 hashed.
// Default: admin@minnal.in / Admin@123  and  user@minnal.in / User@123
interface StockHolding {
  ticker: string;
  name: string;
  quantity: number;
  buyPrice: number;
  market: 'indian' | 'global';
  sector: string;
}

// Dynamic user list (In-memory for now)
let USERS: { 
  email: string; 
  hash: string; 
  name: string; 
  watchlist: number[]; 
  holdings: StockHolding[];
  indianStockWatchlist: string[];
  globalStockWatchlist: string[];
}[] = [
  { email: 'admin@minnal.in', hash: crypto.createHash('sha256').update('Admin@123').digest('hex'), name: 'Admin', watchlist: [], holdings: [], indianStockWatchlist: [], globalStockWatchlist: [] },
  { email: 'user@minnal.in',  hash: crypto.createHash('sha256').update('User@123').digest('hex'),  name: 'User', watchlist: [], holdings: [], indianStockWatchlist: [], globalStockWatchlist: [] },
];
const SESSION_SECRET = 'minnal-wealth-2026';
const GOOGLE_CLIENT_ID = '625703672287-p2ov3ilnm5eggc6rmnl8q0t2c8go5dhe.apps.googleusercontent.com'; // Should match frontend
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

// ─── Mock Stock Data ──────────────────────────────────────────────────────────
const MOCK_STOCKS = [
  { ticker: 'RELIANCE', name: 'Reliance Industries', sector: 'Energy', market: 'indian', price: 2950.45, pe: 28.4, mktCap: '19.8T', divYield: 0.3, high: 2980.00, low: 2910.15, volume: '4.5M' },
  { ticker: 'TCS',      name: 'Tata Consultancy Services', sector: 'IT', market: 'indian', price: 3820.10, pe: 31.2, mktCap: '13.9T', divYield: 1.2, high: 3850.50, low: 3790.00, volume: '2.1M' },
  { ticker: 'HDFCBANK', name: 'HDFC Bank', sector: 'Banking', market: 'indian', price: 1450.25, pe: 18.5, mktCap: '11.2T', divYield: 1.1, high: 1465.00, low: 1435.50, volume: '12.8M' },
  { ticker: 'INFY',     name: 'Infosys', sector: 'IT', market: 'indian', price: 1420.50, pe: 24.1, mktCap: '5.9T', divYield: 2.3, high: 1435.00, low: 1410.25, volume: '6.3M' },
  { ticker: 'AAPL',     name: 'Apple Inc.', sector: 'Tech', market: 'global', price: 189.45, pe: 29.8, mktCap: '2.9T', divYield: 0.5, high: 191.20, low: 187.50, volume: '45.2M' },
  { ticker: 'TSLA',     name: 'Tesla, Inc.', sector: 'Automotive', market: 'global', price: 175.20, pe: 42.5, mktCap: '550B', divYield: 0, high: 180.50, low: 172.10, volume: '88.4M' },
  { ticker: 'NVDA',     name: 'NVIDIA Corp.', sector: 'Tech', market: 'global', price: 875.10, pe: 72.4, mktCap: '2.1T', divYield: 0.01, high: 885.00, low: 860.00, volume: '32.1M' },
  { ticker: 'MSFT',     name: 'Microsoft', sector: 'Tech', market: 'global', price: 415.50, pe: 35.1, mktCap: '3.1T', divYield: 0.7, high: 418.25, low: 410.10, volume: '18.5M' },
];

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const makeToken = (email: string, name: string) => {
  const p = Buffer.from(JSON.stringify({ email, name, ts: Date.now() })).toString('base64');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(p).digest('hex');
  return `${p}.${sig}`;
};

const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: 'No token provided' });
  const [p, sig] = authHeader.split('.');
  if (!p || !sig) return res.status(401).json({ message: 'Invalid token format' });
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(p).digest('hex');
  if (sig !== expectedSig) return res.status(401).json({ message: 'Invalid token signature' });
  req.user = JSON.parse(Buffer.from(p, 'base64').toString());
  next();
};

// ─── Fund cache ───────────────────────────────────────────────────────────────
interface CachedFund {
  schemeCode: number;
  schemeName: string;
  category: FundCategory;
  cleanName: string;
}

let fundsCache: CachedFund[] = [];
let lastFetchTime: number | null = null;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

// Helper to fetch and cache master list
async function getMasterList(): Promise<CachedFund[]> {
  if (fundsCache.length > 0 && lastFetchTime && (Date.now() - lastFetchTime < CACHE_TTL)) {
    return fundsCache;
  }

  try {
    console.log('Fetching master scheme list from AMFI API...');
    // Using native fetch which is available in Node 18+
    const response = await fetch(API_BASE_URL);
    if (!response.ok) throw new Error(`Failed to fetch from AMFI: ${response.status}`);
    
    const rawData: Scheme[] = await response.json();
    
    console.log(`Received ${rawData.length} schemes. Filtering and parsing...`);
    
    // Process, filter, and categorize
    const processedList: CachedFund[] = rawData
      .filter(fund => isDirectGrowth(fund.schemeName))
      .map(fund => ({
        schemeCode: fund.schemeCode,
        schemeName: fund.schemeName,
        cleanName: cleanSchemeName(fund.schemeName),
        category: categorizeFund(fund.schemeName)
      }));

    fundsCache = processedList;
    lastFetchTime = Date.now();
    
    console.log(`Successfully cached ${fundsCache.length} direct-growth funds.`);
    return fundsCache;
  } catch (error) {
    console.error('Error fetching master list:', error);
    // Return stale cache if available, else throw
    if (fundsCache.length > 0) return fundsCache;
    throw error;
  }
}

// ─── Stock Endpoints ──────────────────────────────────────────────────────────
app.get('/api/stocks/search', (req, res) => {
  const q = ((req.query.q as string) || '').toUpperCase();
  if (!q) return res.json(MOCK_STOCKS); // Return all if no query
  const results = MOCK_STOCKS.filter(s => 
    s.ticker.includes(q) || 
    s.name.toUpperCase().includes(q)
  );
  res.json(results);
});

app.get('/api/stocks/portfolio', authenticate, (req: any, res) => {
  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  const enrichedHoldings = user.holdings.map(h => {
    const live = MOCK_STOCKS.find(s => s.ticker === h.ticker);
    return { ...h, currentPrice: live ? live.price : h.buyPrice };
  });
  res.json(enrichedHoldings);
});

app.post('/api/stocks/holdings', authenticate, (req: any, res) => {
  const { ticker, quantity, buyPrice } = req.body;
  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });

  const stock = MOCK_STOCKS.find(s => s.ticker === ticker.toUpperCase());
  if (!stock) return res.status(404).json({ message: 'Stock not found in database' });

  user.holdings.push({
    ticker: stock.ticker,
    name: stock.name,
    quantity: Number(quantity),
    buyPrice: Number(buyPrice),
    market: stock.market as 'indian' | 'global',
    sector: stock.sector
  });
  res.json({ message: 'Added to portfolio', holdings: user.holdings });
});

app.get('/api/stocks/watchlist', authenticate, (req: any, res) => {
  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({
    indian: user.indianStockWatchlist,
    global: user.globalStockWatchlist
  });
});

app.post('/api/stocks/watchlist/toggle', authenticate, (req: any, res) => {
  const { ticker, market } = req.body;
  if (!ticker || !market) return res.status(400).json({ message: 'ticker and market are required' });

  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });

  const targetList = market === 'indian' ? user.indianStockWatchlist : user.globalStockWatchlist;
  const idx = targetList.indexOf(ticker.toUpperCase());
  
  if (idx > -1) {
    targetList.splice(idx, 1);
    res.json({ message: 'Removed from watchlist', action: 'removed', [market]: targetList });
  } else {
    targetList.push(ticker.toUpperCase());
    res.json({ message: 'Added to watchlist', action: 'added', [market]: targetList });
  }
});

// Routes
app.get('/api/funds/search', async (req, res) => {
  try {
    const query = (req.query.q as string)?.toLowerCase() || '';
    const category = (req.query.category as string);
    const limit = parseInt(req.query.limit as string) || 50;

    const allFunds = await getMasterList();
    
    let filtered = allFunds;

    // Apply category filter if provided and not "All"
    if (category && category !== 'All') {
      filtered = filtered.filter(f => f.category === category);
    }

    // Apply text search if provided
    if (query) {
      filtered = filtered.filter(f => 
        f.cleanName.toLowerCase().includes(query) || 
        f.schemeCode.toString().includes(query)
      );
    }

    // Limit results
    res.json(filtered.slice(0, limit));
  } catch (error) {
    res.status(500).json({ message: 'Error searching funds' });
  }
});

// Proxy route for getting specific fund details and historical NAVs
app.get('/api/funds/:id/nav', async (req, res) => {
  try {
    const { id } = req.params;
    const response = await fetch(`${API_BASE_URL}/${id}`);
    
    if (!response.ok) {
      return res.status(response.status).json({ message: 'Failed to fetch NAV from AMFI' });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error(`Error fetching NAV for fund ${req.params.id}:`, error);
    res.status(500).json({ message: 'Error fetching fund details' });
  }
});

// ─── Auth endpoint ───────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }
  const user = USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    // Don't reveal that the email doesn't exist — generic message
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (user.hash !== sha256(password)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  const token = makeToken(user.email, user.name);
  return res.json({ token, name: user.name, email: user.email });
});

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required.' });
  }
  if (USERS.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ message: 'This email is already registered.' });
  }
  
  const newUser = {
    name,
    email: email.toLowerCase(),
    hash: sha256(password),
    watchlist: [],
    holdings: [],
    indianStockWatchlist: [],
    globalStockWatchlist: []
  };
  USERS.push(newUser);
  
  const token = makeToken(newUser.email, newUser.name);
  res.status(201).json({ token, name: newUser.name, email: newUser.email });
});

app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ message: 'No credential provided.' });

  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) return res.status(400).json({ message: 'Invalid token.' });

    const email = payload.email.toLowerCase();
    const name = payload.name || 'Google User';

    // Automatic Sign-up for Google
    let user = USERS.find(u => u.email.toLowerCase() === email);
    if (!user) {
      user = { email, name, hash: 'google-auth', watchlist: [], holdings: [], indianStockWatchlist: [], globalStockWatchlist: [] };
      USERS.push(user);
    }
    
    const token = makeToken(email, name);
    return res.json({ token, name, email });
  } catch (err) {
    console.error('Google Auth Error:', err);
    res.status(500).json({ message: 'Google authentication failed.' });
  }
});

// ─── Watchlist endpoints ──────────────────────────────────────────────────────
app.get('/api/watchlist', authenticate, async (req: any, res) => {
  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });

  const allFunds = await getMasterList();
  const watchlistFunds = allFunds.filter(f => user.watchlist.includes(f.schemeCode));
  res.json(watchlistFunds);
});

app.post('/api/watchlist/toggle', authenticate, (req: any, res) => {
  const { schemeCode } = req.body;
  if (!schemeCode) return res.status(400).json({ message: 'schemeCode is required' });

  const user = USERS.find(u => u.email.toLowerCase() === req.user.email.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });

  const idx = user.watchlist.indexOf(Number(schemeCode));
  if (idx > -1) {
    user.watchlist.splice(idx, 1);
    res.json({ message: 'Removed from watchlist', action: 'removed', watchlist: user.watchlist });
  } else {
    user.watchlist.push(Number(schemeCode));
    res.json({ message: 'Added to watchlist', action: 'added', watchlist: user.watchlist });
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', cachedFundsCount: fundsCache.length, timestamp: new Date() });
});

// Initialize cache on startup
getMasterList().catch(err => {
  console.error("Failed to initialize cache:", err);
});

const server = app.listen(PORT, () => {
  console.log(`Express Server running on port ${PORT}`);
  console.log(`Stock endpoints registered at /api/stocks/*`);
});

server.on('error', (err) => {
  console.error('Express server error:', err);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
