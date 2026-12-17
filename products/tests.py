from django.core.management import call_command
from django.test import TestCase

from .models import Product


class ProductApiTests(TestCase):
    def test_cors_allows_vite_development_origin(self):
        response = self.client.options(
            '/api/products/',
            HTTP_ORIGIN='http://localhost:5173',
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='POST',
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS='content-type',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response['Access-Control-Allow-Origin'],
            'http://localhost:5173',
        )

    def test_cors_does_not_allow_unconfigured_origin(self):
        response = self.client.get(
            '/api/products/',
            HTTP_ORIGIN='http://untrusted.example',
        )

        self.assertNotIn('Access-Control-Allow-Origin', response)

    def test_create_list_update_and_delete_product(self):
        response = self.client.post(
            '/api/products/',
            data={
                'name': 'Test speaker',
                'description': 'Portable speaker',
                'category': 'Electronics',
                'price': '45.50',
                'stock': 4,
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)
        product_id = response.json()['product']['id']

        self.assertEqual(self.client.get('/api/products/').json()['products'][0]['name'], 'Test speaker')
        self.assertEqual(self.client.get(f'/api/products/{product_id}/').status_code, 200)

        response = self.client.patch(
            f'/api/products/{product_id}/',
            data={'stock': 7},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['product']['stock'], 7)

        response = self.client.put(
            f'/api/products/{product_id}/',
            data={'name': 'Updated speaker', 'price': '49.00'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['product']['name'], 'Updated speaker')
        self.assertEqual(response.json()['product']['stock'], 0)

        self.assertEqual(self.client.delete(f'/api/products/{product_id}/').status_code, 200)
        self.assertEqual(self.client.get(f'/api/products/{product_id}/').status_code, 404)

    def test_invalid_product_payload_returns_field_errors(self):
        response = self.client.post(
            '/api/products/',
            data={'name': '', 'price': '-1', 'stock': -2},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.json()['errors']), {'name', 'price', 'stock'})
        self.assertEqual(Product.objects.count(), 0)

    def test_seed_command_is_repeatable(self):
        call_command('seed_products')
        call_command('seed_products')
        self.assertEqual(Product.objects.count(), 5)
