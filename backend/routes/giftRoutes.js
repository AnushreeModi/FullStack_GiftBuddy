import express from 'express';
import { GoogleGenAI } from '@google/genai';
import GiftHistory from '../models/GiftHistory.js';

const router = express.Router();

// POST /api/gifts/generate - Generate personalized AI gift suggestions
router.post('/generate', async (req, res) => {
  try {
    const { recipient, occasion, interests, budget } = req.body;

    if (!recipient || !occasion || !interests || !budget) {
      return res.status(400).json({ message: 'All gift search fields are required.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ message: 'GEMINI_API_KEY is missing in backend .env.' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `Suggest 3 thoughtful, creative, and specific gift ideas for the following details:
- Recipient: ${recipient}
- Occasion: ${occasion}
- Hobbies & Interests: ${interests}
- Budget: ${budget}

Return ONLY a valid JSON array of 3 objects. Each object must have these exact keys:
- "title": short catchy gift name (string)
- "category": short 1-2 word category tag like "Art Supplies" or "Tech Gadget" (string)
- "price": estimated price within the budget (string)
- "description": 2-3 warm, helpful sentences explaining why this gift fits their interests and occasion (string)`;

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
    let response;
    let lastError;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });
        break;
      } catch (err) {
        lastError = err;
        console.error(`Model ${modelName} failed:`, err?.status || err?.message || err);
      }
    }

    if (!response) {
      throw lastError;
    }

    const rawText = (response.text || '').trim();
    const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const gifts = JSON.parse(cleanedJson);

    return res.status(200).json({ gifts });
  } catch (error) {
    console.error('AI generation error:', error);
    return res.status(500).json({
      message: 'Failed to generate AI gift ideas. Please try again.',
    });
  }
});

// POST /api/gifts/save - Save a favorite gift idea to MongoDB
router.post('/save', async (req, res) => {
  try {
    const { userId, recipient, occasion, interests, budget, title, category, price, description } =
      req.body;

    if (!userId || !title) {
      return res.status(400).json({ message: 'User ID and gift title are required.' });
    }

    const savedGift = await GiftHistory.create({
      userId,
      recipient,
      occasion,
      interests,
      budget,
      title,
      category,
      price,
      description,
    });

    return res.status(201).json({
      message: 'Gift saved successfully!',
      gift: savedGift,
    });
  } catch (error) {
    console.error('Save gift error:', error);
    return res.status(500).json({ message: 'Failed to save gift.' });
  }
});

// GET /api/gifts/saved/:userId - Retrieve saved gifts for a logged-in user
router.get('/saved/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const savedGifts = await GiftHistory.find({ userId }).sort({ createdAt: -1 });
    return res.status(200).json(savedGifts);
  } catch (error) {
    console.error('Fetch saved gifts error:', error);
    return res.status(500).json({ message: 'Failed to fetch saved gifts.' });
  }
});

export default router;