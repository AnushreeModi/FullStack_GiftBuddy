import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true }));
app.use(express.json());

// --- MongoDB Models ---
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const savedGiftSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: String, default: '' },
    occasion: { type: String, default: '' },
    interests: { type: String, default: '' },
    budget: { type: String, default: '' },
    title: { type: String, required: true },
    category: { type: String, default: 'General' },
    price: { type: String, default: '' },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);
const SavedGift = mongoose.models.SavedGift || mongoose.model('SavedGift', savedGiftSchema);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const normalizeRupees = (val, fallback = '₹500 - ₹1,500') => {
  const raw = String(val || fallback).replace(/\bINR\b/gi, '₹').replace(/\s+/g, ' ').trim();
  if (!raw) return fallback;
  return raw.includes('₹') ? raw : `₹${raw}`;
};

const CATEGORY_FALLBACK_IMAGES = {
  'Art & Stationery':
    'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80',
  Sentimental:
    'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=800&q=80',
  'Tech & Desk':
    'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80',
  'Foodie Treats':
    'https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80',
  'Cozy & Aesthetic':
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  Default:
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
};

const buildGiftImageUrl = (keyword, category, index) => {
  const cleanTag = encodeURIComponent(
    String(keyword || category || 'gift')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .join(',') || 'gift'
  );
  return `https://loremflickr.com/640/480/${cleanTag}?lock=${index + 101}`;
};

// --- Health Check ---
app.get('/', (req, res) => {
  res.json({ message: 'GiftBuddy backend is running!' });
});

// --- Auth Routes ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const created = await User.create({ name, email, password });
    return res.status(201).json({
      user: {
        _id: created._id,
        name: created.name,
        email: created.email,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Server error while creating account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error while signing in.' });
  }
});

// --- Gift Generation Route ---
app.post('/api/gifts/generate', async (req, res) => {
  try {
    const recipient = String(req.body?.recipient || '').trim();
    const occasion = String(req.body?.occasion || '').trim();
    const interests = String(req.body?.interests || '').trim();
    const budget = normalizeRupees(req.body?.budget);

    if (!recipient || !occasion || !interests) {
      return res.status(400).json({ message: 'Recipient, occasion, and interests are required.' });
    }

    const prompt = `
Suggest 4 thoughtful, creative gift ideas for:
- Recipient: ${recipient}
- Occasion: ${occasion}
- Interests/Vibes: ${interests}
- Budget: ${budget}

Rules:
- Format ALL prices using Indian Rupees with the ₹ symbol only (e.g. "₹3,499" or "₹1,500 - ₹3,000"). Never write "INR".
- Include "imageKeyword" with 1-2 simple English nouns describing the physical gift item (e.g. "leather notebook", "fountain pen", "wooden desk organizer").
- Return ONLY a valid JSON array of 4 objects with keys: "title", "category", "price", "description", "imageKeyword".
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    let parsed = [];
    try {
      const text = response?.text || '[]';
      const cleaned = text.replace(/```json|```/gi, '').trim();
      const jsonVal = JSON.parse(cleaned);
      parsed = Array.isArray(jsonVal) ? jsonVal : jsonVal?.gifts || [];
    } catch {
      parsed = [];
    }

    const gifts = parsed.slice(0, 4).map((item, i) => {
      const category = String(item?.category || 'Curated Pick');
      const fallbackUrl = CATEGORY_FALLBACK_IMAGES[category] || CATEGORY_FALLBACK_IMAGES.Default;
      const imageUrl = buildGiftImageUrl(item?.imageKeyword || item?.title, category, i);

      return {
        title: String(item?.title || `Thoughtful Gift #${i + 1}`),
        category,
        price: normalizeRupees(item?.price, budget),
        description: String(item?.description || 'A curated gift tailored to their interests.'),
        image: imageUrl,
        imageUrl,
        fallbackImage: fallbackUrl,
      };
    });

    return res.json({ gifts });
  } catch (err) {
    console.error('Generate gifts error:', err);
    return res.status(500).json({ message: 'Failed to generate gift ideas.' });
  }
});

// --- Vault Routes ---
app.post('/api/gifts/save', async (req, res) => {
  try {
    const {
      userId,
      recipient,
      occasion,
      interests,
      budget,
      title,
      category,
      price,
      description,
      image,
      imageUrl,
    } = req.body || {};

    if (!userId || !title) {
      return res.status(400).json({ message: 'userId and gift title are required.' });
    }

    const resolvedImage = String(image || imageUrl || '');

    const saved = await SavedGift.create({
      userId,
      recipient: String(recipient || ''),
      occasion: String(occasion || ''),
      interests: String(interests || ''),
      budget: normalizeRupees(budget, ''),
      title: String(title),
      category: String(category || 'General'),
      price: normalizeRupees(price, budget || '₹500 - ₹1,500'),
      description: String(description || ''),
      image: resolvedImage,
      imageUrl: resolvedImage,
    });

    return res.status(201).json({ gift: saved });
  } catch (err) {
    console.error('Save gift error:', err);
    return res.status(500).json({ message: 'Failed to save gift to vault.' });
  }
});

app.get('/api/gifts/saved/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const gifts = await SavedGift.find({ userId }).sort({ createdAt: -1 });
    return res.json({ gifts });
  } catch (err) {
    console.error('Fetch saved gifts error:', err);
    return res.status(500).json({ message: 'Failed to fetch saved gifts.' });
  }
});

// --- Connect DB & Start Server ---
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected');
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB Connection Error:', err.message);
    process.exit(1);
  });