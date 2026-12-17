
from django.contrib import admin
from django.urls import include, path
from . import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('homepage/',views.homepage),
    path('about/',views.about),
    path('api/', include('products.urls')),
]
