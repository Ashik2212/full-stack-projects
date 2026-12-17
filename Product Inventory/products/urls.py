from django.urls import path

from .views import products_api


urlpatterns = [
    path('products/', products_api, name='products-list-create'),
    path('products/<int:product_id>/', products_api, name='products-detail'),
]
