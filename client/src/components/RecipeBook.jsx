import { formatDualDate } from '../utils/dateFormat';

const RecipeBook = ({
  recipes = [],
  search = '',
  checkedIngredients = {},
  isAuthenticated = false,
  onRecipeSearch = () => {},
  onIngredientCheck = () => {},
  onDeleteRecipe = () => {},
}) => {
  return (
    <section className="recipe-book">
      <div className="toolbar">
        <input
          type="search"
          aria-label="Поиск рецептов"
          placeholder="Поиск рецептов по названию, категории или ингредиенту (Esc — сброс)"
          value={search}
          onChange={(e) => onRecipeSearch('input', e.target.value)}
          onKeyDown={(e) => onRecipeSearch('keydown', e.key, e)}
        />
      </div>

      {recipes.length === 0 ? (
        <p className="muted-text">Рецепты по заданному запросу не найдены.</p>
      ) : (
        <div className="recipe-list">
          {recipes.map((recipe) => {
            const created = formatDualDate(recipe.createdAt);
            const updated = formatDualDate(recipe.updatedAt);

            return (
              <article key={recipe._id} className="panel recipe-card">
                <div className="card-meta-row">
                  <span className="category-tag">{recipe.dessertCategory}</span>
                  <span className="muted-text">
                    {recipe.prepMinutes} мин {recipe.generatedByAI ? '· AI' : ''}
                  </span>
                </div>

                <h3>{recipe.title}</h3>

                <ul className="ingredient-checklist">
                  {(recipe.ingredients || []).map((ingredient, idx) => {
                    const key = `${recipe._id}:${idx}`;
                    const checked = Boolean(checkedIngredients[key]);
                    return (
                      <li key={key}>
                        <label className={checked ? 'checked-item' : ''}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onIngredientCheck(recipe._id, idx)}
                          />
                          {ingredient}
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <p>{recipe.steps}</p>

                <div className="timestamps">
                  <div>Создан: {created.local} ({created.utc})</div>
                  <div>Обновлён: {updated.local} ({updated.utc})</div>
                </div>

                {isAuthenticated && (
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onDeleteRecipe(recipe._id)}
                    >
                      Удалить рецепт
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default RecipeBook;
