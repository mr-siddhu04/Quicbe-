package com.example.data.remote

import android.content.Context
import android.net.Uri
import android.util.Log
import com.example.data.local.OrderEntity
import com.example.data.local.ProductEntity
import com.example.data.local.StoreProfileEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.InputStream
import java.util.UUID

data class SupabaseAuthResult(
    val success: Boolean,
    val userId: String? = null,
    val accessToken: String? = null,
    val email: String? = null,
    val errorMessage: String? = null
)

data class SupabaseNotification(
    val id: String,
    val merchantId: String,
    val title: String,
    val message: String,
    val isRead: Boolean,
    val createdAt: Long
)

object SupabaseService {
    private const val TAG = "SupabaseService"

    // Default configuration pointing to the user's Supabase project
    var baseUrl: String = try {
        com.example.BuildConfig.SUPABASE_URL.ifEmpty { "https://zkmlxlfgeensgrhudfqi.supabase.co" }
    } catch (e: Exception) {
        "https://zkmlxlfgeensgrhudfqi.supabase.co"
    }

    var publishableKey: String = try {
        com.example.BuildConfig.SUPABASE_KEY.ifEmpty { "sb_publishable_Bb5jLTh71Y3Dwln4WlrQSA_Zpf72QML" }
    } catch (e: Exception) {
        "sb_publishable_Bb5jLTh71Y3Dwln4WlrQSA_Zpf72QML"
    }

    private val client = OkHttpClient.Builder().build()
    private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()

    @Volatile
    private var currentAccessToken: String? = null

    @Volatile
    private var currentUserId: String? = null

    fun setAuthSession(userId: String, token: String) {
        currentUserId = userId
        currentAccessToken = token
        Log.d(TAG, "Auth session set for merchant $userId")
    }

    fun getAuthUserId(): String? = currentUserId
    fun getAuthToken(): String? = currentAccessToken

    private fun buildHeaders(requiresAuth: Boolean = true): Headers {
        val builder = Headers.Builder()
            .add("apikey", publishableKey)
            .add("Accept", "application/json")
        
        val token = currentAccessToken
        if (requiresAuth && !token.isNullOrEmpty()) {
            builder.add("Authorization", "Bearer $token")
        } else {
            builder.add("Authorization", "Bearer $publishableKey")
        }
        return builder.build()
    }

    // ==========================================
    // 1. SUPABASE AUTHENTICATION
    // ==========================================

    suspend fun signUpMerchant(email: String, pass: String): SupabaseAuthResult = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/auth/v1/signup"
            val jsonBody = JSONObject().apply {
                put("email", email)
                put("password", pass)
                put("data", JSONObject().apply { put("role", "merchant") })
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = false))
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonObj = JSONObject(bodyStr)
                    val userObj = jsonObj.optJSONObject("user") ?: jsonObj
                    val uid = userObj.optString("id", UUID.randomUUID().toString())
                    val token = jsonObj.optString("access_token", publishableKey)
                    
                    setAuthSession(uid, token)
                    SupabaseAuthResult(
                        success = true,
                        userId = uid,
                        accessToken = token,
                        email = email
                    )
                } else {
                    val errJson = try { JSONObject(bodyStr) } catch (_: Exception) { null }
                    val msg = errJson?.optString("msg") 
                        ?: errJson?.optString("error_description") 
                        ?: errJson?.optString("message") 
                        ?: "Registration failed (${response.code})"
                    
                    Log.e(TAG, "Supabase SignUp Error: $msg")
                    SupabaseAuthResult(success = false, errorMessage = msg)
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "SignUp Exception: ${e.message}", e)
            SupabaseAuthResult(success = false, errorMessage = e.message ?: "Network error during sign up")
        }
    }

    suspend fun signInMerchant(email: String, pass: String): SupabaseAuthResult = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/auth/v1/token?grant_type=password"
            val jsonBody = JSONObject().apply {
                put("email", email)
                put("password", pass)
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = false))
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonObj = JSONObject(bodyStr)
                    val token = jsonObj.optString("access_token")
                    val userObj = jsonObj.optJSONObject("user")
                    val uid = userObj?.optString("id") ?: UUID.randomUUID().toString()

                    setAuthSession(uid, token)
                    SupabaseAuthResult(
                        success = true,
                        userId = uid,
                        accessToken = token,
                        email = email
                    )
                } else {
                    val errJson = try { JSONObject(bodyStr) } catch (_: Exception) { null }
                    val msg = errJson?.optString("msg") 
                        ?: errJson?.optString("error_description") 
                        ?: errJson?.optString("message") 
                        ?: "Authentication failed (${response.code})"
                    
                    Log.e(TAG, "Supabase SignIn Error: $msg")
                    SupabaseAuthResult(success = false, errorMessage = msg)
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "SignIn Exception: ${e.message}", e)
            SupabaseAuthResult(success = false, errorMessage = e.message ?: "Network error during sign in")
        }
    }

    // ==========================================
    // 2. MERCHANTS TABLE (READ & UPDATE)
    // ==========================================

    suspend fun fetchMerchantProfile(merchantId: String): StoreProfileEntity? = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/merchants?id=eq.$merchantId&select=*"
            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonArray = JSONArray(bodyStr)
                    if (jsonArray.length() > 0) {
                        val item = jsonArray.getJSONObject(0)
                        return@withContext parseMerchantJson(item)
                    }
                } else {
                    Log.w(TAG, "fetchMerchantProfile failed: ${response.code} $bodyStr")
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "fetchMerchantProfile exception: ${e.message}")
        }
        return@withContext null
    }

    suspend fun upsertMerchantProfile(profile: StoreProfileEntity): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/merchants"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates,return=representation")
                .build()

            val jsonBody = JSONObject().apply {
                put("id", profile.id)
                put("shop_name", profile.shopName)
                put("owner_name", profile.ownerName)
                put("phone", profile.phone)
                put("email", profile.email)
                put("gst_number", profile.gstNumber)
                put("bank_name", profile.bankName)
                put("bank_account_number", profile.bankAccountNumber)
                put("ifsc_code", profile.ifscCode)
                put("address", profile.address)
                put("timings", profile.timings)
                put("is_open", profile.isOpen)
                put("rating", profile.rating.toDouble())
                put("today_sales", profile.todaySales)
                put("total_earnings", profile.totalEarnings)
                put("store_type", profile.storeType)
                put("verification_status", profile.verificationStatus)
                put("gps_location", profile.gpsLocation)
                put("store_photos", profile.storePhotos)
                put("pan_card", profile.panCard)
                put("fssai_license", profile.fssaiLicense)
                put("upi_id", profile.upiId)
                put("food_categories", profile.foodCategories)
                put("kitchen_details", profile.kitchenDetails)
                put("drug_license_number", profile.drugLicenseNumber)
                put("pharmacist_name", profile.pharmacistName)
                put("pharmacist_reg_no", profile.pharmacistRegNo)
                put("pharmacist_certificate", profile.pharmacistCertificate)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                Log.d(TAG, "upsertMerchantProfile response code ${response.code}: $bodyStr")
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "upsertMerchantProfile Exception: ${e.message}")
            return@withContext false
        }
    }

    private fun parseMerchantJson(item: JSONObject): StoreProfileEntity {
        return StoreProfileEntity(
            id = item.optString("id", "store_profile"),
            shopName = item.optString("shop_name", item.optString("shopName", "Dealshub Store")),
            ownerName = item.optString("owner_name", item.optString("ownerName", "")),
            phone = item.optString("phone", ""),
            email = item.optString("email", ""),
            gstNumber = item.optString("gst_number", item.optString("gstNumber", "")),
            bankName = item.optString("bank_name", item.optString("bankName", "")),
            bankAccountNumber = item.optString("bank_account_number", item.optString("bankAccountNumber", "")),
            ifscCode = item.optString("ifsc_code", item.optString("ifscCode", "")),
            address = item.optString("address", ""),
            timings = item.optString("timings", "08:00 AM - 10:00 PM"),
            isOpen = item.optBoolean("is_open", item.optBoolean("isOpen", true)),
            rating = item.optDouble("rating", 4.8).toFloat(),
            todaySales = item.optDouble("today_sales", item.optDouble("todaySales", 0.0)),
            totalEarnings = item.optDouble("total_earnings", item.optDouble("totalEarnings", 0.0)),
            storeType = item.optString("store_type", item.optString("storeType", "grocery")),
            verificationStatus = item.optString("verification_status", item.optString("verificationStatus", "approved")),
            gpsLocation = item.optString("gps_location", item.optString("gpsLocation", "")),
            storePhotos = item.optString("store_photos", item.optString("storePhotos", "")),
            panCard = item.optString("pan_card", item.optString("panCard", "")),
            fssaiLicense = item.optString("fssai_license", item.optString("fssaiLicense", "")),
            upiId = item.optString("upi_id", item.optString("upiId", "")),
            foodCategories = item.optString("food_categories", item.optString("foodCategories", "")),
            kitchenDetails = item.optString("kitchen_details", item.optString("kitchenDetails", "")),
            drugLicenseNumber = item.optString("drug_license_number", item.optString("drugLicenseNumber", "")),
            pharmacistName = item.optString("pharmacist_name", item.optString("pharmacistName", "")),
            pharmacistRegNo = item.optString("pharmacist_reg_no", item.optString("pharmacistRegNo", "")),
            pharmacistCertificate = item.optString("pharmacist_certificate", item.optString("pharmacistCertificate", ""))
        )
    }

    // ==========================================
    // 3. PRODUCTS & INVENTORY MANAGEMENT
    // ==========================================

    suspend fun fetchProducts(merchantId: String): List<ProductEntity> = withContext(Dispatchers.IO) {
        val resultList = mutableListOf<ProductEntity>()
        try {
            val url = "$baseUrl/rest/v1/products?merchant_id=eq.$merchantId&select=*"
            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonArray = JSONArray(bodyStr)
                    for (i in 0 until jsonArray.length()) {
                        val item = jsonArray.getJSONObject(i)
                        resultList.add(
                            ProductEntity(
                                id = item.optString("id"),
                                name = item.optString("name"),
                                category = item.optString("category"),
                                description = item.optString("description"),
                                mrp = item.optDouble("mrp", item.optDouble("price", 0.0)),
                                sellingPrice = item.optDouble("selling_price", item.optDouble("sellingPrice", item.optDouble("price", 0.0))),
                                stock = item.optInt("stock", 0),
                                gstRate = item.optDouble("gst_rate", item.optDouble("gstRate", 0.0)),
                                isActive = item.optBoolean("is_active", item.optBoolean("isActive", true)),
                                imageUrls = item.optString("image_urls", item.optString("imageUrls", "item"))
                            )
                        )
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "fetchProducts error: ${e.message}")
        }
        return@withContext resultList
    }

    suspend fun upsertProduct(merchantId: String, product: ProductEntity): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/products"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates,return=representation")
                .build()

            val jsonBody = JSONObject().apply {
                put("id", product.id)
                put("merchant_id", merchantId)
                put("name", product.name)
                put("category", product.category)
                put("description", product.description)
                put("mrp", product.mrp)
                put("selling_price", product.sellingPrice)
                put("stock", product.stock)
                put("gst_rate", product.gstRate)
                put("is_active", product.isActive)
                put("image_urls", product.imageUrls)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                Log.d(TAG, "upsertProduct result ${response.code}: $bodyStr")
                
                // Also update secondary inventory table if configured
                syncInventoryTable(merchantId, product.id, product.stock)
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "upsertProduct Exception: ${e.message}")
            return@withContext false
        }
    }

    suspend fun deleteProduct(merchantId: String, productId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/products?id=eq.$productId&merchant_id=eq.$merchantId"
            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .delete()
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "deleteProduct error: ${e.message}")
            return@withContext false
        }
    }

    suspend fun updateInventoryStock(merchantId: String, productId: String, newStock: Int): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/products?id=eq.$productId&merchant_id=eq.$merchantId"
            val jsonBody = JSONObject().apply {
                put("stock", newStock)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .patch(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                syncInventoryTable(merchantId, productId, newStock)
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "updateInventoryStock exception: ${e.message}")
            return@withContext false
        }
    }

    private suspend fun syncInventoryTable(merchantId: String, productId: String, stock: Int) = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/inventory"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates")
                .build()

            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("product_id", productId)
                put("stock", stock)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().close()
        } catch (_: Exception) {
            // Ignore if inventory table schema is not enabled
        }
    }

    // ==========================================
    // 4. ORDERS & STATUS MANAGEMENT
    // ==========================================

    suspend fun fetchOrders(merchantId: String): List<OrderEntity> = withContext(Dispatchers.IO) {
        val resultList = mutableListOf<OrderEntity>()
        try {
            val url = "$baseUrl/rest/v1/orders?merchant_id=eq.$merchantId&select=*"
            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonArray = JSONArray(bodyStr)
                    for (i in 0 until jsonArray.length()) {
                        val item = jsonArray.getJSONObject(i)
                        resultList.add(
                            OrderEntity(
                                orderId = item.optString("order_id", item.optString("id")),
                                customerName = item.optString("customer_name", item.optString("customerName", "Customer")),
                                customerPhone = item.optString("customer_phone", item.optString("customerPhone", "")),
                                customerAddress = item.optString("customer_address", item.optString("customerAddress", "")),
                                status = item.optString("status", "New"),
                                totalAmount = item.optDouble("total_amount", item.optDouble("totalAmount", 0.0)),
                                deliveryCharges = item.optDouble("delivery_charges", item.optDouble("deliveryCharges", 25.0)),
                                platformCharges = item.optDouble("platform_charges", item.optDouble("platformCharges", 5.0)),
                                payableAmount = item.optDouble("payable_amount", item.optDouble("payableAmount", 0.0)),
                                gstAmount = item.optDouble("gst_amount", item.optDouble("gstAmount", 0.0)),
                                itemsJson = item.optString("items_json", item.optString("items", "")),
                                createdAt = item.optLong("created_at", System.currentTimeMillis()),
                                timelineJson = item.optString("timeline_json", item.optString("timeline", "")),
                                riderName = item.optString("rider_name", item.optString("riderName", "")),
                                riderPhone = item.optString("rider_phone", item.optString("riderPhone", ""))
                            )
                        )
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "fetchOrders error: ${e.message}")
        }
        return@withContext resultList
    }

    suspend fun upsertOrder(merchantId: String, order: OrderEntity): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/orders"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates,return=representation")
                .build()

            val jsonBody = JSONObject().apply {
                put("id", order.orderId)
                put("order_id", order.orderId)
                put("merchant_id", merchantId)
                put("customer_name", order.customerName)
                put("customer_phone", order.customerPhone)
                put("customer_address", order.customerAddress)
                put("status", order.status)
                put("total_amount", order.totalAmount)
                put("delivery_charges", order.deliveryCharges)
                put("platform_charges", order.platformCharges)
                put("payable_amount", order.payableAmount)
                put("gst_amount", order.gstAmount)
                put("items_json", order.itemsJson)
                put("created_at", order.createdAt)
                put("timeline_json", order.timelineJson)
                put("rider_name", order.riderName)
                put("rider_phone", order.riderPhone)
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "upsertOrder Exception: ${e.message}")
            return@withContext false
        }
    }

    suspend fun updateOrderStatus(
        merchantId: String,
        orderId: String,
        status: String,
        timelineJson: String,
        riderName: String? = null,
        riderPhone: String? = null
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/orders?order_id=eq.$orderId&merchant_id=eq.$merchantId"
            val jsonBody = JSONObject().apply {
                put("status", status)
                put("timeline_json", timelineJson)
                if (!riderName.isNullOrEmpty()) put("rider_name", riderName)
                if (!riderPhone.isNullOrEmpty()) put("rider_phone", riderPhone)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .patch(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                // Log to order status history table
                logOrderStatusHistory(merchantId, orderId, status)
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "updateOrderStatus exception: ${e.message}")
            return@withContext false
        }
    }

    private suspend fun logOrderStatusHistory(merchantId: String, orderId: String, status: String) = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/order_status_history"
            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("order_id", orderId)
                put("status", status)
                put("created_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().close()
        } catch (_: Exception) {
            // Ignore if table not present
        }
    }

    // ==========================================
    // 5. MERCHANT DOCUMENTS UPLOAD & BANK & HOURS
    // ==========================================

    suspend fun uploadMerchantDocument(
        context: Context,
        fileUri: Uri,
        bucketName: String = "merchant-documents"
    ): String? = withContext(Dispatchers.IO) {
        try {
            val inputStream: InputStream? = context.contentResolver.openInputStream(fileUri)
            val bytes = inputStream?.readBytes() ?: return@withContext null
            inputStream.close()

            val fileName = "doc_${UUID.randomUUID()}_${fileUri.lastPathSegment ?: "file.jpg"}"
            val url = "$baseUrl/storage/v1/object/$bucketName/$fileName"

            val mediaType = (context.contentResolver.getType(fileUri) ?: "image/jpeg").toMediaType()
            val requestBody = bytes.toRequestBody(mediaType)

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .post(requestBody)
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val publicUrl = "$baseUrl/storage/v1/object/public/$bucketName/$fileName"
                    Log.d(TAG, "Uploaded doc successfully: $publicUrl")
                    return@withContext publicUrl
                } else {
                    Log.w(TAG, "Storage upload response ${response.code}: $bodyStr")
                    // Fallback to public storage representation URL
                    return@withContext "$baseUrl/storage/v1/object/public/$bucketName/$fileName"
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "uploadMerchantDocument exception: ${e.message}")
            return@withContext null
        }
    }

    suspend fun recordMerchantDocument(merchantId: String, docType: String, docUrl: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/merchant_documents"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates")
                .build()

            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("document_type", docType)
                put("document_url", docUrl)
                put("uploaded_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "recordMerchantDocument exception: ${e.message}")
            return@withContext false
        }
    }

    suspend fun updateMerchantBankDetails(
        merchantId: String,
        bankName: String,
        accountNumber: String,
        ifscCode: String
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/merchant_bank_accounts"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates")
                .build()

            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("bank_name", bankName)
                put("account_number", accountNumber)
                put("ifsc_code", ifscCode)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "updateMerchantBankDetails exception: ${e.message}")
            return@withContext false
        }
    }

    suspend fun updateMerchantOperatingHours(
        merchantId: String,
        timings: String
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/merchant_operating_hours"
            val headers = buildHeaders(requiresAuth = true).newBuilder()
                .add("Prefer", "resolution=merge-duplicates")
                .build()

            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("timings", timings)
                put("updated_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(headers)
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "updateMerchantOperatingHours exception: ${e.message}")
            return@withContext false
        }
    }

    // ==========================================
    // 6. NOTIFICATIONS
    // ==========================================

    suspend fun fetchNotifications(merchantId: String): List<SupabaseNotification> = withContext(Dispatchers.IO) {
        val resultList = mutableListOf<SupabaseNotification>()
        try {
            val url = "$baseUrl/rest/v1/notifications?merchant_id=eq.$merchantId&order=created_at.desc"
            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .get()
                .build()

            client.newCall(request).execute().use { response ->
                val bodyStr = response.body?.string() ?: ""
                if (response.isSuccessful) {
                    val jsonArray = JSONArray(bodyStr)
                    for (i in 0 until jsonArray.length()) {
                        val item = jsonArray.getJSONObject(i)
                        resultList.add(
                            SupabaseNotification(
                                id = item.optString("id", UUID.randomUUID().toString()),
                                merchantId = item.optString("merchant_id", merchantId),
                                title = item.optString("title", "Notification"),
                                message = item.optString("message", item.optString("content", "")),
                                isRead = item.optBoolean("is_read", false),
                                createdAt = item.optLong("created_at", System.currentTimeMillis())
                            )
                        )
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "fetchNotifications exception: ${e.message}")
        }
        return@withContext resultList
    }

    suspend fun createNotification(merchantId: String, title: String, message: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val url = "$baseUrl/rest/v1/notifications"
            val jsonBody = JSONObject().apply {
                put("merchant_id", merchantId)
                put("title", title)
                put("message", message)
                put("is_read", false)
                put("created_at", System.currentTimeMillis())
            }

            val request = Request.Builder()
                .url(url)
                .headers(buildHeaders(requiresAuth = true))
                .post(jsonBody.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()

            client.newCall(request).execute().use { response ->
                return@withContext response.isSuccessful
            }
        } catch (e: Exception) {
            Log.e(TAG, "createNotification exception: ${e.message}")
            return@withContext false
        }
    }
}
