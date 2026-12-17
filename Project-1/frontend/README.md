# React product inventory

This React dashboard uses Axios to manage products through the Django API at `/api/products/`. The frontend calls Django directly from the browser; Django CORS settings allow the local Vite development origins.

## Run locally

From this directory, install dependencies and start the frontend:

```powershell
npm install
npm run dev
```

In another terminal, start Django from the directory containing `manage.py`:

```powershell
python manage.py migrate
python manage.py seed_products
python manage.py runserver
```

The frontend defaults to `http://127.0.0.1:8000/api`. To use another API URL, set `VITE_API_BASE_URL` before starting Vite. Add the frontend's exact origin to `CORS_ALLOWED_ORIGINS` in Django settings as well.

Install backend dependencies from the directory containing `manage.py` with `pip install -r requirements.txt`.

Create a production bundle with `npm run build`. For deployment, replace the local origins in Django's `CORS_ALLOWED_ORIGINS` with the deployed frontend origin; do not use a wildcard for an API that accepts writes.
