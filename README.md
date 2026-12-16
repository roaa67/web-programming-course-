# Gather & Graze — Food Planner Web Application

A browser-based recipe discovery and weekly meal-planning application, adapted from the supplied Android Food Planner project. The web version keeps its core ideas: recipe discovery, search and filtering, recipe details, favourites, and weekly meal planning.

## Tech stack

- Frontend: HTML5, CSS3, vanilla JavaScript and Fetch API
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Local WebP photographs from Unsplash

## Project structure

```text
FoodPlanner-Web/
├── backend/
│   ├── models/
│   │   ├── Recipe.js
│   │   └── MealPlan.js
│   ├── data.js
│   ├── seed.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── recipes.html
│   ├── details.html
│   ├── planner.html
│   ├── manage.html
│   ├── discover.html
│   ├── community.html
│   ├── assets/
│   ├── home.css
│   ├── home.js
│   ├── styles.css
│   └── app.js
├── package.json
└── README.md
```

## Requirements

- Node.js 18+
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## How to run

Run these commands from the project root:

```bash
npm install
```

For custom settings, create `backend/.env` by copying `backend/.env.example`. Set `MONGODB_URI` to your MongoDB connection string:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/foodplanner
```

Seed the main collection with 30 sample recipes. The seed uses upserts rather than deleting existing data:

```bash
npm run seed
```

Start the application:

```bash
npm run dev
```

Open `http://localhost:5000`.

> MongoDB must be running before the seed and dev commands. The app uses a persistent MongoDB database; data remains after the server restarts.

## Database models

### Recipe (main collection)
Fields include `name`, `category`, `area`, `ingredients`, `instructions`, `image`, `cookingTime`, `difficulty`, `videoUrl`, and `featured`. The seed script inserts 30 realistic recipe documents.

### MealPlan (visitor-created second collection)
Fields include `recipeId`, `recipeName`, `day`, `mealType`, `scheduledDate`, and `notes`. The weekly planner form creates documents in this collection.

## API routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/recipes` | Get all recipes; supports `?category=`, `?area=`, and `?search=` filters |
| GET | `/api/recipes/:id` | Get one recipe by ID |
| POST | `/api/recipes` | Create a recipe |
| PUT | `/api/recipes/:id` | Edit a recipe |
| DELETE | `/api/recipes/:id` | Delete a recipe |
| GET | `/api/mealplans` | Get all saved weekly meal plans |
| POST | `/api/mealplans` | Create a meal plan |
| GET | `/api/health` | Check server and database status |

Invalid IDs and missing/invalid required fields return HTTP 400. A valid ID that does not exist returns HTTP 404.

## Frontend pages

1. **Home** (`index.html`): hero landing page and featured recipe cards loaded from the API.
2. **Explore Recipes** (`recipes.html`): searchable and filterable recipe listing.
3. **Recipe Details** (`details.html`): individual recipe details and ingredients.
4. **Weekly Planner** (`planner.html`): form that saves a visitor-created meal plan to MongoDB.
5. **Manage Recipes** (`manage.html`): create, edit, and delete recipes through the API.
6. **Discover** (`discover.html`): daily picks and ingredient, category and cuisine filters.
7. **Chefs** (`community.html`): register, sign in and publish recipes.

The site includes a persistent light/dark theme toggle. Favourite selections are stored in browser local storage.

## Team contributions

| No. | Full name | Student ID | Main contribution | Branch |
|---|---|---|---|---|
| 1 | Jana Ehab Saeed | 2403249417 | Landing Page & Figma Implementation | `feat/jana-landing-page` |
| 2 | Sajda Essam Farouk | 2403247137 | Recipe Listing, Search & Discovery | `feat/sajda-recipe-discovery` |
| 3 | Roaa Mohamed Khalil | 2403248148 | Recipe Details, Favorites & Reviews | `feat/roaa-details-reviews` |
| 4 | Omar Shams El Din | 2402241591 | Weekly Meal Planner & Shopping List | `feat/omar-shams-meal-planner` |
| 5 | Farida Mahmoud Hassanein | 2403244639 | Recipe Management & CRUD Operations | `feat/farida-recipe-crud` |
| 6 | Omar El Sayed Mohamed Hamed | 2402249721 | Authentication & Community System | `feat/omar-hamed-auth-community` |
| 7 | Abdelrahman Ibrahim Lasheen | 2403245429 | Backend Setup, Database & Shared UI | `feat/abdelrahman-backend-setup` |

## Screenshots

| Page | Light | Dark |
|---|---|---|
| Home | ![Home in light mode](screenshots/index-light.jpg) | ![Home in dark mode](screenshots/index-dark.jpg) |
| Recipes | ![Recipes in light mode](screenshots/recipes-light.jpg) | ![Recipes in dark mode](screenshots/recipes-dark.jpg) |
| Recipe details | ![Recipe details in light mode](screenshots/details-light.jpg) | ![Recipe details in dark mode](screenshots/details-dark.jpg) |
| Manage | ![Manage in light mode](screenshots/manage-light.jpg) | ![Manage in dark mode](screenshots/manage-dark.jpg) |
| Planner | ![Planner in light mode](screenshots/planner-light.jpg) | ![Planner in dark mode](screenshots/planner-dark.jpg) |
| Discover | ![Discover in light mode](screenshots/discover-light.jpg) | ![Discover in dark mode](screenshots/discover-dark.jpg) |
| Chefs | ![Chefs in light mode](screenshots/community-light.jpg) | ![Chefs in dark mode](screenshots/community-dark.jpg) |


## Testing
 
Run `node scripts/check-assets.js` after installing dependencies to validate the seed data, local photos and screenshot files without starting MongoDB.


With the server running, use `node scripts/smoke-test.js` to exercise the recipe API on a development database. The script creates and then removes a temporary recipe. To refresh the screenshots, install Python Playwright, run `python -m playwright install chromium` and then `python scripts/screenshots.py`.

## Community API

| Method | Route | Purpose |
|---|---|---|
| DELETE | /api/mealplans/:id | Remove a scheduled meal |
| POST | /api/register | Register and obtain session token |
| POST | /api/login | Sign in |
| POST | /api/logout | Revoke session token |
| GET | /api/chefs | List creator profiles |
| POST | /api/creator/recipes | Publish as signed-in creator |
| GET | /api/reviews/:id | List recipe reviews |
| POST | /api/reviews/:id | Submit review as signed-in user |

| GET | /api/reviews | Latest 24 kitchen stories with recipe titles |

Logout, publishing and posting reviews require a bearer token. Manage is a public classroom CRUD interface. Meal plans are shared across visitors. Favorites, weekly shopping checks and cooking progress are stored in the current browser.

## Design and assets

The desktop proportions follow the two supplied 536 × 2048 reference images. Below 761 CSS pixels the layout reflows for phones. The source frame measurements and font files from Figma were unavailable for direct comparison.

The seed includes 30 recipes and four fictional sample reviews with stock portraits. Re-running it adds missing names and replaces only matching legacy photo URLs. It preserves edits to other fields and does not clear meal plans. A renamed or deleted sample can reappear under its original name.

Photo links are in [photos.txt](frontend/assets/photos.txt). The bundled DM Sans and Playfair Display fonts and Lucide icons have license files in frontend/assets.
