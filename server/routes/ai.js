const express = require('express');
const Recipe = require('../models/Recipe');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

function extractJsonPayload(rawText) {
  const cleaned = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Модель вернула ответ не в формате JSON');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

router.post('/generate-recipe', authMiddleware, async (req, res, next) => {
  try {
    const { prompt = '', category = 'Торты' } = req.body;
    if (!String(prompt).trim() || String(prompt).trim().length < 2) {
      return res.status(400).json({
        message: 'Укажите тему или название десерта для генерации (минимум 2 символа)',
        errors: { prompt: 'Минимум 2 символа' },
      });
    }

    const apiKey = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim();
    if (!apiKey) {
      return res.status(503).json({
        message:
          'OpenAI API не настроен: укажите OPENAI_API_KEY в файле server/.env для генерации рецептов.',
      });
    }

    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const systemMessage = [
      'Ты — шеф-кондитер коммерческой кондитерской.',
      'Верни строго валидный JSON без пояснений и без markdown-разметки со следующими полями:',
      '{',
      '  "title": "Название рецепта",',
      '  "dessertCategory": "Категория (Торты | Пирожные | Эклеры | Макаронс | Выпечка)",',
      '  "ingredients": ["ингредиент 1", "ингредиент 2"],',
      '  "steps": "Подробные шаги приготовления (минимум 20 символов)",',
      '  "prepMinutes": 90,',
      '  "dessertDescription": "Краткое коммерческое описание десерта для витрины каталога"',
      '}',
    ].join('\n');

    const userMessage = `Категория: ${String(category).trim() || 'Торты'}. Идея десерта: ${String(prompt).trim()}. Ответь на русском языке.`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: userMessage },
        ],
      }),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const errorObj = Array.isArray(data) ? data[0] : data;
      const apiError =
        errorObj && errorObj.error && errorObj.error.message
          ? errorObj.error.message
          : response.statusText;
      return res.status(502).json({
        message: `Ошибка OpenAI API (${response.status}): ${apiError}`,
      });
    }

    const content = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';

    const parsed = extractJsonPayload(content);
    const ingredients = Array.isArray(parsed.ingredients)
      ? parsed.ingredients.map((item) => String(item).trim()).filter(Boolean)
      : [];

    const prepNumber = Number(parsed.prepMinutes);
    const prepMinutes = Number.isFinite(prepNumber)
      ? Math.min(1440, Math.max(5, Math.round(prepNumber)))
      : 60;

    const recipe = await Recipe.create({
      title: String(parsed.title || prompt).trim(),
      dessertCategory: String(parsed.dessertCategory || category || 'Торты').trim(),
      ingredients: ingredients.length > 0 ? ingredients : ['Мука', 'Сливочное масло', 'Сахар'],
      steps: String(parsed.steps || 'Смешать ингредиенты и выпекать до готовности.').trim(),
      prepMinutes,
      generatedByAI: true,
    });

    return res.status(201).json({
      recipe,
      dessertDescription: String(parsed.dessertDescription || '').trim(),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
