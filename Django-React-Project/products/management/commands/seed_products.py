from django.core.management.base import BaseCommand

from products.models import Product


SAMPLE_PRODUCTS = [
    {
        'name': 'Wireless Headphones',
        'description': 'Over-ear Bluetooth headphones with noise cancellation.',
        'category': 'Electronics',
        'price': '89.99',
        'stock': 24,
    },
    {
        'name': 'Mechanical Keyboard',
        'description': 'Compact mechanical keyboard with tactile switches.',
        'category': 'Electronics',
        'price': '74.50',
        'stock': 18,
    },
    {
        'name': 'Insulated Water Bottle',
        'description': 'Reusable stainless-steel bottle, 750 ml.',
        'category': 'Home',
        'price': '22.00',
        'stock': 42,
    },
    {
        'name': 'Everyday Backpack',
        'description': 'Lightweight daypack with a padded laptop compartment.',
        'category': 'Accessories',
        'price': '54.95',
        'stock': 12,
    },
    {
        'name': 'Desk Lamp',
        'description': 'Adjustable LED desk lamp with three brightness settings.',
        'category': 'Home',
        'price': '31.25',
        'stock': 30,
    },
]


class Command(BaseCommand):
    help = 'Create or refresh sample products for API testing.'

    def handle(self, *args, **options):
        for product_data in SAMPLE_PRODUCTS:
            name = product_data['name']
            Product.objects.update_or_create(name=name, defaults=product_data)
        self.stdout.write(self.style.SUCCESS(f'Seeded {len(SAMPLE_PRODUCTS)} sample products.'))
