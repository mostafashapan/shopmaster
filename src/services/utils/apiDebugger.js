/**
 * API Debugging Utilities
 * Use these functions in browser console to test Laravel API endpoints directly
 */

// Test coupon validation endpoint
export const testCouponValidation = async (couponCode, cartTotal = 100) => {
  const token = localStorage.getItem('UserToken');
  if (!token) {
    console.error('No authentication token found. Please login first.');
    return;
  }

  console.log(`Testing coupon validation for code: "${couponCode}" with cart total: ${cartTotal}`);

  try {
    const response = await fetch('http://127.0.0.1:8000/api/coupons/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        code: couponCode,
        cart_total: cartTotal
      })
    });

    const data = await response.json();

    console.log('Response Status:', response.status);
    console.log('Response Headers:', Object.fromEntries(response.headers.entries()));
    console.log('Response Data:', data);

    if (response.ok) {
      console.log('✅ Coupon validation successful!');
      if (data.data?.valid) {
        console.log('✅ Coupon is valid!');
        console.log('Discount:', data.data.discount, data.data.discount_type === 'percent' ? '%' : 'EGP');
      } else {
        console.log('❌ Coupon is invalid');
        console.log('Reason:', data.error || data.message);
      }
    } else {
      console.log('❌ Coupon validation failed');
      console.log('Error:', data.error || data.message);
      if (data.errors) {
        console.log('Validation errors:', data.errors);
      }
    }

    return data;
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
};

// Test cart apply coupon endpoint
export const testCartApplyCoupon = async (couponCode) => {
  const token = localStorage.getItem('UserToken');
  if (!token) {
    console.error('No authentication token found. Please login first.');
    return;
  }

  console.log(`Testing cart apply coupon for code: "${couponCode}"`);

  try {
    const response = await fetch('http://127.0.0.1:8000/api/cart/apply-coupon', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        coupon_code: couponCode
      })
    });

    const data = await response.json();

    console.log('Response Status:', response.status);
    console.log('Response Data:', data);

    if (response.ok) {
      console.log('✅ Cart coupon applied successfully!');
    } else {
      console.log('❌ Cart coupon application failed');
      console.log('Error:', data.error || data.message);
      if (data.errors) {
        console.log('Validation errors:', data.errors);
      }
    }

    return data;
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
};

// Test getting all coupons (admin only)
export const testGetCoupons = async () => {
  const token = localStorage.getItem('UserToken');
  if (!token) {
    console.error('No authentication token found. Please login first.');
    return;
  }

  console.log('Testing get all coupons (admin endpoint)');

  try {
    const response = await fetch('http://127.0.0.1:8000/api/coupons', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    const data = await response.json();

    console.log('Response Status:', response.status);
    console.log('Response Data:', data);

    if (response.ok) {
      console.log('✅ Coupons retrieved successfully!');
      console.log('Number of coupons:', data.data?.length || 0);
      if (data.data && data.data.length > 0) {
        console.log('Available coupons:');
        data.data.forEach(coupon => {
          console.log(`- ${coupon.code}: ${coupon.discount_value}${coupon.discount_type === 'percent' ? '%' : ' EGP'} off (Min: ${coupon.min_order_value} EGP)`);
        });
      }
    } else {
      console.log('❌ Failed to get coupons');
      console.log('Error:', data.error || data.message);
    }

    return data;
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
};

// Test current cart state
export const testGetCart = async () => {
  const token = localStorage.getItem('UserToken');
  if (!token) {
    console.error('No authentication token found. Please login first.');
    return;
  }

  console.log('Testing get current cart');

  try {
    const response = await fetch('http://127.0.0.1:8000/api/cart', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    const data = await response.json();

    console.log('Response Status:', response.status);
    console.log('Response Data:', data);

    if (response.ok) {
      console.log('✅ Cart retrieved successfully!');
      console.log('Cart items:', data.data?.cart?.cartItems?.length || 0);
      console.log('Subtotal:', data.data?.subtotal);
      console.log('Total:', data.data?.total);
      if (data.data?.cart?.coupon) {
        console.log('Applied coupon:', data.data.cart.coupon.code);
      }
    } else {
      console.log('❌ Failed to get cart');
      console.log('Error:', data.error || data.message);
    }

    return data;
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
};

// Test order creation with coupon
export const testOrderCreationWithCoupon = async () => {
  const token = localStorage.getItem('UserToken');
  if (!token) {
    console.error('No authentication token found. Please login first.');
    return;
  }

  console.log('Testing order creation with coupon...');

  try {
    // First get current cart
    const cartResponse = await fetch('http://127.0.0.1:8000/api/cart', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    const cartData = await cartResponse.json();
    console.log('Cart data:', cartData);

    if (!cartData.data?.cart?.cartItems?.length) {
      console.log('❌ No items in cart');
      return;
    }

    // Create order with coupon information
    const orderPayload = {
      total_price: cartData.data.total,
      subtotal: cartData.data.subtotal,
      discount_amount: cartData.data.discount,
      coupon_id: cartData.data.cart.coupon_id,
      shipping_id: cartData.data.cart.shipping_id,
      status: 'pending'
    };

    console.log('Order payload:', orderPayload);

    const response = await fetch('http://127.0.0.1:8000/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(orderPayload)
    });

    const orderData = await response.json();
    console.log('Order creation response:', orderData);

    if (response.ok) {
      console.log('✅ Order created successfully!');
      console.log('Order ID:', orderData.data.id);
      console.log('Order total:', orderData.data.total_price);
      if (orderData.data.coupon_id) {
        console.log('✅ Coupon applied to order:', orderData.data.coupon_id);
      } else {
        console.log('❌ Coupon not applied to order');
      }
    } else {
      console.log('❌ Order creation failed');
      console.log('Error:', orderData.error || orderData.message);
    }

    return orderData;
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
};

// Quick test function to run multiple tests
export const debugCouponIssues = async () => {
  console.log('🔍 Starting coupon debugging...');

  // Test 1: Check if we can get coupons (admin function)
  console.log('\n1. Testing coupon retrieval...');
  await testGetCoupons();

  // Test 2: Check current cart
  console.log('\n2. Testing current cart...');
  const cartData = await testGetCart();

  // Test 3: Test coupon validation with current cart total
  if (cartData?.data?.total) {
    console.log('\n3. Testing coupon validation with cart total...');
    await testCouponValidation('SAVE10', cartData.data.total);
  }

  // Test 4: Test order creation with coupon
  console.log('\n4. Testing order creation with coupon...');
  await testOrderCreationWithCoupon();

  console.log('\n🔍 Debugging complete. Check the console output above for issues.');
};

// Laravel Dashboard Diagnostic Function
export const diagnoseLaravelCouponIssues = () => {
  console.log(`
🔍 Laravel Dashboard Coupon Diagnostic Guide:

1. **Check if coupons exist in database:**
   - Go to your Laravel admin panel
   - Look for Coupons/Coupon Management section
   - Verify you have active coupons like:
     - Code: SAVE10 (10% off, min 100 EGP)
     - Code: FIXED50 (50 EGP off, min 200 EGP)

2. **Check coupon settings:**
   - Is the coupon marked as "Active"?
   - Has the coupon expired?
   - Does the minimum order value match your cart total?
   - Is the discount type correct (percent/fixed)?

3. **Check API routes:**
   - Verify these routes exist in routes/api.php:
     - Route::post('/coupons/validate', [CouponController::class, 'validate']);
     - Route::post('/cart/apply-coupon', [CartController::class, 'applyCoupon']);
     - Route::get('/coupons', [CouponController::class, 'index']);

4. **Check middleware:**
   - Ensure routes are protected with 'auth:sanctum' middleware
   - For admin routes, ensure 'auth:sanctum' + role check

5. **Check controller methods:**
   - CouponController should have validate() method
   - CartController should have applyCoupon() method

6. **Check model relationships:**
   - Coupon model should have proper validation rules
   - Cart model should handle coupon relationships

7. **Test manually in Laravel:**
   - Use Laravel Tinker: php artisan tinker
   - Test: App\\Models\\Coupon::where('code', 'SAVE10')->first()
   - Test: Auth::user() to check current user

Common Issues to Check:
❌ Coupon doesn't exist in database
❌ Coupon is expired (expires_at < now())
❌ Coupon is inactive (is_active = false)
❌ Minimum order value not met
❌ Wrong discount type (percent vs fixed)
❌ Missing API routes
❌ Incorrect middleware
❌ Database connection issues
❌ Model validation errors

Run debugCouponIssues() in browser console for frontend API testing.
  `);
};

// Laravel Order Items Implementation Guide
export const diagnoseLaravelOrderItemsIssues = () => {
  console.log(`
🔧 Laravel Order Items Implementation Guide:

PROBLEM: The '/api/order-items' endpoint is missing or not working.
This endpoint is needed to create order items after order creation.

REQUIRED LARAVEL BACKEND IMPLEMENTATION:

1. **Create OrderItem Model:**
   php artisan make:model OrderItem

   Add to OrderItem model:
   <?php
   namespace App\\Models;

   use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
   use Illuminate\\Database\\Eloquent\\Model;

   class OrderItem extends Model {
       use HasFactory;

       protected $fillable = [
           'order_id', 'product_id', 'quantity', 'price', 'total'
       ];

       public function order() {
           return $this->belongsTo(Order::class);
       }

       public function product() {
           return $this->belongsTo(Product::class);
       }
   }

2. **Create OrderItemController:**
   php artisan make:controller OrderItemController

   Add to OrderItemController:
   <?php
   namespace App\\Http\\Controllers;

   use App\\Models\\Order;
   use App\\Models\\OrderItem;
   use Illuminate\\Http\\Request;
   use Illuminate\\Support\\Facades\\DB;

   class OrderItemController extends Controller {
       public function store(Request $request) {
           $request->validate([
               'order_id' => 'required|exists:orders,id',
               'items' => 'required|array',
               'items.*.product_id' => 'required|exists:products,id',
               'items.*.quantity' => 'required|integer|min:1',
               'items.*.price' => 'required|numeric|min:0'
           ]);

           // Check if user owns the order
           $order = Order::where('id', $request->order_id)
                        ->where('user_id', auth()->id())
                        ->first();

           if (!$order) {
               return response()->json([
                   'success' => false,
                   'error' => 'Order not found or access denied'
               ], 404);
           }

           DB::beginTransaction();
           try {
               $orderItems = [];

               foreach ($request->items as $itemData) {
                   // Check stock availability
                   $product = Product::find($itemData['product_id']);
                   if ($product->stock < $itemData['quantity']) {
                       throw new \\Exception("Insufficient stock for product: " . $product->name);
                   }

                   // Create order item
                   $orderItem = OrderItem::create([
                       'order_id' => $request->order_id,
                       'product_id' => $itemData['product_id'],
                       'quantity' => $itemData['quantity'],
                       'price' => $itemData['price'],
                       'total' => $itemData['quantity'] * $itemData['price']
                   ]);

                   // Reduce product stock
                   $product->decrement('stock', $itemData['quantity']);

                   $orderItems[] = $orderItem;
               }

               DB::commit();

               return response()->json([
                   'success' => true,
                   'message' => 'Order items created successfully',
                   'data' => $orderItems
               ], 201);

           } catch (\\Exception $e) {
               DB::rollBack();
               return response()->json([
                   'success' => false,
                   'error' => $e->getMessage()
               ], 400);
           }
       }
   }

3. **Add API Route:**
   In routes/api.php, add:
   Route::middleware('auth:sanctum')->group(function () {
       Route::post('/order-items', [OrderItemController::class, 'store']);
   });

4. **Alternative: Modify Order Creation:**
   You can also modify your OrderController to handle items during order creation:

   public function store(Request $request) {
       // ... existing order creation code ...

       // Create order items if provided
       if ($request->has('items')) {
           foreach ($request->items as $item) {
               OrderItem::create([
                   'order_id' => $order->id,
                   'product_id' => $item['product_id'],
                   'quantity' => $item['quantity'],
                   'price' => $item['price']
               ]);
           }
       }

       return response()->json([
           'success' => true,
           'message' => 'Order created successfully',
           'data' => $order->load('orderItems')
       ]);
   }

5. **Run Migration:**
   php artisan migrate

6. **Test the endpoint:**
   - Use Laravel Tinker or Postman to test
   - Ensure proper authentication headers

The frontend will now work properly once you implement this backend endpoint!
  `);
};

/**
 * Usage Instructions:
 *
 * 1. Open browser console (F12)
 * 2. Copy and paste these functions
 * 3. Run: debugCouponIssues()
 * 4. Run: diagnoseLaravelCouponIssues() for Laravel-specific guidance
 *
 * Or test individual functions:
 * - testCouponValidation('SAVE10', 100)
 * - testCartApplyCoupon('SAVE10')
 * - testGetCoupons()
 * - testGetCart()
 *
 * Make sure you're logged in first!
 */
