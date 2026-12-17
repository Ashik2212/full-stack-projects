# Product API: changes and testing workflow

## What changed

- Added the `products` Django app and registered it with the project.
- Added a `Product` database model with a name, description, category, price, stock count, and created/updated timestamps.
- Added a database migration to create the products table.
- Added JSON endpoints for listing, creating, reading, replacing, partially updating, and deleting products.
- Added validation for JSON input, allowed fields, required values, non-negative prices, and non-negative integer stock.
- Registered products in Django admin.
- Added the `seed_products` management command, which creates or refreshes five sample products.
- Added API and seed-command tests.
- Added an importable Postman collection with a CRUD request sequence.

## Local setup and run

Run these commands from the directory containing `manage.py`:

```powershell
python manage.py migrate
python manage.py seed_products
python manage.py runserver
```

The API is then available at `http://127.0.0.1:8000/api/products/`.

The seed command can be run again safely to restore the five named sample products to their sample values. It does not remove other products.

## Postman workflow

1. Import `../postman/collections/Products API.postman_collection.json` into Postman.
2. Keep the collection's `baseUrl` value as `http://127.0.0.1:8000`, or change it for a different local server.
3. Run **List products** to see the sample records from the seed command.
4. Run **Create product**. Its test script saves the new product ID in the collection variable `productId`.
5. Run **Get product**, **Replace product (PUT)**, and **Update stock (PATCH)** to test read and update behavior.
6. Run **Delete product** last. It deletes the product saved by the create request, not the seeded records.

Every write request sends JSON. For manual Postman requests, select **Body → raw → JSON** and use `Content-Type: application/json`.

## Verification

Run the API tests and Django checks with:

```powershell
python manage.py test products
python manage.py check
```

## Development-only security note

The product endpoints are intentionally unauthenticated and exempt from CSRF checks so they can be exercised directly from Postman. This is suitable for local testing, not deployment as a public write API. Add authentication, authorization, and production settings before exposing it beyond a trusted development environment.
