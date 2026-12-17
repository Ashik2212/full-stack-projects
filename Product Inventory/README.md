# Djangonautic

A Django product inventory API with a React and Axios dashboard.

## Requirements

- Python 3.10+
- Node.js and npm

## Start the Django API

From the directory containing `manage.py`:

```powershell
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_products
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/products/`.

## Start the React frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The frontend calls the Django API directly. Django CORS is configured for `http://localhost:5173` and `http://127.0.0.1:5173`.

To use a different API URL, set `VITE_API_BASE_URL` before starting Vite, and add the frontend origin to `CORS_ALLOWED_ORIGINS` in `djangonautic/settings.py`.

## Product API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/products/` | List products |
| `POST` | `/api/products/` | Create a product |
| `GET` | `/api/products/{id}/` | Get a product |
| `PUT` | `/api/products/{id}/` | Replace a product |
| `PATCH` | `/api/products/{id}/` | Update supplied fields |
| `DELETE` | `/api/products/{id}/` | Delete a product |

Write requests use `Content-Type: application/json`. Products have a name and non-negative price; description and category are optional, and stock defaults to zero. See [API_ROUTES.md](./API_ROUTES.md) for request and response examples.

## Checks

Run the Django tests and project checks:

```powershell
python manage.py test products
python manage.py check
```

Build the frontend:

```powershell
cd frontend
npm run build
```

## Push to GitHub

1. Create an **empty** repository on GitHub (do not initialize it with a README, license, or `.gitignore`). Copy its HTTPS URL.
2. Open PowerShell in this project directory—the one containing `manage.py`—and run:

   ```powershell
   git init -b main
   git status
   git add .
   git status
   git commit -m "Add Django product inventory app"
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

   Replace the example remote with your repository's URL. Review the second `git status` output before committing to ensure you are not including local databases, credentials, or other private files.
3. For later changes, stage only the intended files and push:

   ```powershell
   git status
   git add README.md
   git commit -m "Update project documentation"
   git push
   ```

GitHub may prompt you to authenticate. Use GitHub's browser sign-in, GitHub CLI, or a credential manager; do not put a password or access token in the remote URL or commit it to the project. If this folder is already connected to a repository, check `git remote -v` and `git status` before pushing; do not run `git init` or replace an existing remote.

## Development security note

The product API currently allows unauthenticated write requests for local development. Add authentication and authorization before exposing it publicly. For deployment, configure CORS with only the trusted frontend origin(s).
