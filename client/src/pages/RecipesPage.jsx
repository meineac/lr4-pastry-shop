import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import RecipeBook from '../components/RecipeBook';

const CATEGORIES = ['Торты', 'Пирожные', 'Эклеры', 'Макаронс', 'Выпечка'];

export default function RecipesPage() {
  const { isAuthenticated, token } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [search, setSearch] = useState('');
  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [manualForm, setManualForm] = useState({
    title: '',
    dessertCategory: 'Торты',
    ingredientsText: '',
    prepMinutes: 45,
    steps: '',
  });
  const [manualErrors, setManualErrors] = useState({});
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiCategory, setAiCategory] = useState('Торты');
  const [aiPromptError, setAiPromptError] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDescription, setAiDescription] = useState('');

  async function loadRecipes(queryText = search) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (queryText.trim()) params.set('search', queryText.trim());
      const res = await fetch(`/api/recipes?${params.toString()}`);
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(data.message || 'Не удалось загрузить рецепты');
      }
      setRecipes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Ошибка загрузки рецептов');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecipes(search);
  }, [search]);

  function onRecipeSearch(type, payload, event) {
    if (type === 'input') {
      setSearch(payload);
    } else if (type === 'keydown' && payload === 'Escape') {
      if (event) event.preventDefault();
      setSearch('');
    }
  }

  function onIngredientCheck(recipeId, index) {
    const key = `${recipeId}:${index}`;
    setCheckedIngredients((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  async function handleDeleteRecipe(id) {
    if (!isAuthenticated) return;
    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Не удалось удалить рецепт');
      }
      setRecipes((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message || 'Ошибка удаления рецепта');
    }
  }

  function validateManualForm() {
    const next = {};
    if (manualForm.title.trim().length < 2) next.title = 'Название минимум 2 символа';
    const ingredients = manualForm.ingredientsText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (ingredients.length < 1) next.ingredientsText = 'Укажите минимум один ингредиент';
    const mins = Number(manualForm.prepMinutes);
    if (Number.isNaN(mins) || mins < 5 || mins > 1440) {
      next.prepMinutes = 'Время приготовления от 5 до 1440 мин';
    }
    if (manualForm.steps.trim().length < 10) {
      next.steps = 'Описание шагов минимум 10 символов';
    }
    return next;
  }

  async function handleManualSubmit(event) {
    event.preventDefault();
    setError('');
    const nextErrors = validateManualForm();
    setManualErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setManualSubmitting(true);
    try {
      const res = await fetch('/api/recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: manualForm.title.trim(),
          dessertCategory: manualForm.dessertCategory,
          ingredients: manualForm.ingredientsText
            .split(/[\n,]/)
            .map((s) => s.trim())
            .filter(Boolean),
          prepMinutes: Number(manualForm.prepMinutes),
          steps: manualForm.steps.trim(),
          generatedByAI: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setManualErrors((prev) => ({ ...prev, ...data.errors }));
        setError(data.message || 'Ошибка создания рецепта');
        return;
      }
      setRecipes((prev) => [data, ...prev]);
      setManualForm({
        title: '',
        dessertCategory: 'Торты',
        ingredientsText: '',
        prepMinutes: 45,
        steps: '',
      });
    } catch {
      setError('Не удалось сохранить рецепт');
    } finally {
      setManualSubmitting(false);
    }
  }

  async function handleGenerateAI(event) {
    event.preventDefault();
    setAiPromptError('');
    setAiError('');
    setAiDescription('');
    if (aiPrompt.trim().length < 2) {
      setAiPromptError('Введите идею или название десерта (минимум 2 символа)');
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/generate-recipe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          category: aiCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAiError(data.message || 'Ошибка генерации через OpenAI API');
        return;
      }
      if (data.recipe) {
        setRecipes((prev) => [data.recipe, ...prev]);
      }
      if (data.dessertDescription) {
        setAiDescription(data.dessertDescription);
      }
      setAiPrompt('');
    } catch {
      setAiError('Ошибка соединения с сервером при вызове AI');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <h1>Книга рецептов</h1>

      {isAuthenticated && (
        <div className="recipes-admin-grid">
          <form className="panel form-vertical" onSubmit={handleManualSubmit} noValidate>
            <h3>Добавить рецепт вручную</h3>
            <div className="form-group">
              <label htmlFor="recipe-title">Название рецепта</label>
              <input
                id="recipe-title"
                type="text"
                value={manualForm.title}
                onChange={(e) => {
                  setManualForm((prev) => ({ ...prev, title: e.target.value }));
                  if (manualErrors.title) setManualErrors((p) => ({ ...p, title: '' }));
                }}
              />
              {manualErrors.title && <span className="field-error">{manualErrors.title}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="recipe-cat">Категория</label>
                <select
                  id="recipe-cat"
                  value={manualForm.dessertCategory}
                  onChange={(e) =>
                    setManualForm((prev) => ({ ...prev, dessertCategory: e.target.value }))
                  }
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="recipe-prep">Время (мин)</label>
                <input
                  id="recipe-prep"
                  type="number"
                  min="5"
                  max="1440"
                  value={manualForm.prepMinutes}
                  onChange={(e) => {
                    setManualForm((prev) => ({ ...prev, prepMinutes: e.target.value }));
                    if (manualErrors.prepMinutes) setManualErrors((p) => ({ ...p, prepMinutes: '' }));
                  }}
                />
                {manualErrors.prepMinutes && (
                  <span className="field-error">{manualErrors.prepMinutes}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="recipe-ing">Ингредиенты (через запятую)</label>
              <input
                id="recipe-ing"
                type="text"
                value={manualForm.ingredientsText}
                onChange={(e) => {
                  setManualForm((prev) => ({ ...prev, ingredientsText: e.target.value }));
                  if (manualErrors.ingredientsText) {
                    setManualErrors((p) => ({ ...p, ingredientsText: '' }));
                  }
                }}
              />
              {manualErrors.ingredientsText && (
                <span className="field-error">{manualErrors.ingredientsText}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="recipe-steps">Технология приготовления</label>
              <textarea
                id="recipe-steps"
                rows="3"
                value={manualForm.steps}
                onChange={(e) => {
                  setManualForm((prev) => ({ ...prev, steps: e.target.value }));
                  if (manualErrors.steps) setManualErrors((p) => ({ ...p, steps: '' }));
                }}
              />
              {manualErrors.steps && <span className="field-error">{manualErrors.steps}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={manualSubmitting}>
              {manualSubmitting ? 'Сохранение...' : 'Сохранить рецепт'}
            </button>
          </form>

          <form className="panel form-vertical" onSubmit={handleGenerateAI} noValidate>
            <h3>AI-генератор рецепта и описания (OpenAI API)</h3>

            <div className="form-group">
              <label htmlFor="ai-prompt">Идея или название десерта</label>
              <input
                id="ai-prompt"
                type="text"
                placeholder="Например: Грушевый тарт с горгонзолой и орехом"
                value={aiPrompt}
                onChange={(e) => {
                  setAiPrompt(e.target.value);
                  if (aiPromptError) setAiPromptError('');
                  if (aiError) setAiError('');
                }}
              />
              {aiPromptError && <span className="field-error">{aiPromptError}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="ai-category">Категория</label>
              <select
                id="ai-category"
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {aiError && <div className="alert-error">{aiError}</div>}
            {aiDescription && (
              <div className="alert-info">
                <strong>Коммерческое описание десерта:</strong> {aiDescription}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={aiLoading}>
              {aiLoading ? 'Генерация...' : 'Сгенерировать и сохранить в БД'}
            </button>
          </form>
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p className="muted-text">Загрузка рецептов...</p>
      ) : (
        <RecipeBook
          recipes={recipes}
          search={search}
          checkedIngredients={checkedIngredients}
          isAuthenticated={isAuthenticated}
          onRecipeSearch={onRecipeSearch}
          onIngredientCheck={onIngredientCheck}
          onDeleteRecipe={handleDeleteRecipe}
        />
      )}
    </div>
  );
}
