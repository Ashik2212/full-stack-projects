import json
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError
from django.http import HttpResponseNotAllowed, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from .models import Product


PRODUCT_FIELDS = {'name', 'description', 'category', 'price', 'stock'}


def serialize_product(product):
    return {
        'id': product.pk,
        'name': product.name,
        'description': product.description,
        'category': product.category,
        'price': str(product.price),
        'stock': product.stock,
        'created_at': product.created_at.isoformat(),
        'updated_at': product.updated_at.isoformat(),
    }


def _read_payload(request):
    if request.content_type != 'application/json':
        return None, JsonResponse(
            {'error': 'Content-Type must be application/json.'},
            status=415,
        )

    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse({'error': 'Request body must be valid JSON.'}, status=400)

    if not isinstance(payload, dict):
        return None, JsonResponse({'error': 'Request body must be a JSON object.'}, status=400)

    unknown_fields = set(payload) - PRODUCT_FIELDS
    if unknown_fields:
        return None, JsonResponse(
            {'errors': {'fields': [f'Unknown fields: {", ".join(sorted(unknown_fields))}.']}},
            status=400,
        )
    return payload, None


def _apply_payload(product, payload, partial):
    errors = {}
    if not partial:
        for field in ('name', 'price'):
            if field not in payload:
                errors[field] = ['This field is required.']

    values = dict(payload)
    if not partial:
        values.setdefault('description', '')
        values.setdefault('category', '')
        values.setdefault('stock', 0)

    for field in ('name', 'description', 'category'):
        if field in values:
            value = values[field]
            if not isinstance(value, str):
                errors[field] = ['Must be a string.']
            else:
                setattr(product, field, value.strip() if field == 'name' else value)

    if 'price' in values:
        value = values['price']
        if isinstance(value, bool):
            errors['price'] = ['Must be a non-negative number.']
        else:
            try:
                price = Decimal(str(value))
                if not price.is_finite() or price < 0:
                    raise InvalidOperation
                product.price = price
            except (InvalidOperation, TypeError, ValueError):
                errors['price'] = ['Must be a non-negative number.']

    if 'stock' in values:
        stock = values['stock']
        if isinstance(stock, bool) or not isinstance(stock, int) or stock < 0:
            errors['stock'] = ['Must be a non-negative integer.']
        else:
            product.stock = stock

    try:
        product.full_clean()
    except ValidationError as exc:
        for field, messages in exc.message_dict.items():
            errors.setdefault(field, [str(message) for message in messages])

    return errors


@csrf_exempt
def products_api(request, product_id=None):
    if request.method == 'GET':
        if product_id is None:
            products = Product.objects.order_by('id')
            return JsonResponse({'products': [serialize_product(p) for p in products]})
        try:
            product = Product.objects.get(pk=product_id)
        except Product.DoesNotExist:
            return JsonResponse({'error': 'Product not found.'}, status=404)
        return JsonResponse({'product': serialize_product(product)})

    if request.method == 'POST' and product_id is None:
        payload, error = _read_payload(request)
        if error:
            return error
        product = Product()
        errors = _apply_payload(product, payload, partial=False)
        if errors:
            return JsonResponse({'errors': errors}, status=400)
        product.save()
        return JsonResponse({'product': serialize_product(product)}, status=201)

    if request.method in ('PUT', 'PATCH') and product_id is not None:
        try:
            product = Product.objects.get(pk=product_id)
        except Product.DoesNotExist:
            return JsonResponse({'error': 'Product not found.'}, status=404)
        payload, error = _read_payload(request)
        if error:
            return error
        if request.method == 'PATCH' and not payload:
            return JsonResponse({'error': 'Provide at least one field to update.'}, status=400)
        errors = _apply_payload(product, payload, partial=request.method == 'PATCH')
        if errors:
            return JsonResponse({'errors': errors}, status=400)
        product.save()
        return JsonResponse({'product': serialize_product(product)})

    if request.method == 'DELETE' and product_id is not None:
        deleted, _ = Product.objects.filter(pk=product_id).delete()
        if not deleted:
            return JsonResponse({'error': 'Product not found.'}, status=404)
        return JsonResponse({'message': 'Product deleted.'})

    allowed_methods = ['GET']
    if product_id is None:
        allowed_methods.append('POST')
    else:
        allowed_methods.extend(['PUT', 'PATCH', 'DELETE'])
    return HttpResponseNotAllowed(allowed_methods)
