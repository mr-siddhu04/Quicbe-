package com.example.data.repository

import android.content.Context
import android.net.Uri
import com.example.data.local.*
import com.example.data.remote.SupabaseService
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.firstOrNull
import java.text.SimpleDateFormat
import java.util.*

class MerchantRepository(private val db: AppDatabase) {

    private val productDao = db.productDao()
    private val orderDao = db.orderDao()
    private val storeProfileDao = db.storeProfileDao()
    private val settlementDao = db.settlementDao()

    // --- Products ---
    val allProducts: Flow<List<ProductEntity>> = productDao.getAllProducts()

    suspend fun insertProduct(product: ProductEntity) {
        productDao.insertProduct(product)
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.upsertProduct(merchantId, product)
    }
    
    suspend fun updateProduct(product: ProductEntity) {
        productDao.updateProduct(product)
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.upsertProduct(merchantId, product)
    }

    suspend fun deleteProduct(id: String) {
        productDao.deleteProductById(id)
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.deleteProduct(merchantId, id)
    }

    suspend fun updateStock(productId: String, newStock: Int) {
        productDao.updateStock(productId, newStock)
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.updateInventoryStock(merchantId, productId, newStock)
    }

    // --- Orders ---
    val allOrders: Flow<List<OrderEntity>> = orderDao.getAllOrders()

    suspend fun insertOrder(order: OrderEntity) {
        orderDao.insertOrder(order)
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.upsertOrder(merchantId, order)
    }

    suspend fun updateOrderStatus(
        orderId: String,
        status: String,
        riderName: String? = null,
        riderPhone: String? = null
    ) {
        val order = allOrders.firstOrNull()?.find { it.orderId == orderId } ?: return
        val currentTimeline = order.timelineJson
        val formattedTime = SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date())
        val newTimeline = if (currentTimeline.isEmpty()) {
            "$status: $formattedTime"
        } else {
            "$currentTimeline|$status: $formattedTime"
        }
        
        val finalRiderName = riderName ?: order.riderName ?: ""
        val finalRiderPhone = riderPhone ?: order.riderPhone ?: ""

        if (finalRiderName.isNotEmpty()) {
            orderDao.updateOrderStatusAndRider(orderId, status, newTimeline, finalRiderName, finalRiderPhone)
        } else {
            orderDao.updateOrderStatus(orderId, status, newTimeline)
        }
        
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        SupabaseService.updateOrderStatus(
            merchantId,
            orderId,
            status,
            newTimeline,
            finalRiderName.ifEmpty { null },
            finalRiderPhone.ifEmpty { null }
        )

        // Update store statistics if order is completed
        if (status == "Completed" || status == "Delivered") {
            updateEarningsAfterCompletion(order.payableAmount)
        }
    }

    private suspend fun updateEarningsAfterCompletion(amount: Double) {
        val profile = storeProfileDao.getStoreProfile() ?: return
        val updatedToday = profile.todaySales + amount
        val updatedTotal = profile.totalEarnings + amount
        storeProfileDao.updateStoreEarnings(updatedToday, updatedTotal)
        val updatedProfile = profile.copy(todaySales = updatedToday, totalEarnings = updatedTotal)
        SupabaseService.upsertMerchantProfile(updatedProfile)
    }

    // --- Store Profile ---
    val storeProfile: Flow<StoreProfileEntity?> = storeProfileDao.getStoreProfileFlow()

    suspend fun updateStoreStatus(isOpen: Boolean) {
        storeProfileDao.updateStoreStatus(isOpen)
        val current = storeProfileDao.getStoreProfile()
        if (current != null) {
            val updated = current.copy(isOpen = isOpen)
            SupabaseService.upsertMerchantProfile(updated)
        }
    }

    suspend fun updateStoreProfile(profile: StoreProfileEntity) {
        storeProfileDao.insertOrUpdateProfile(profile)
        SupabaseService.upsertMerchantProfile(profile)
    }

    suspend fun updateBankDetails(merchantId: String, bankName: String, accountNumber: String, ifscCode: String) {
        val current = storeProfileDao.getStoreProfile()
        if (current != null) {
            val updated = current.copy(bankName = bankName, bankAccountNumber = accountNumber, ifscCode = ifscCode)
            storeProfileDao.insertOrUpdateProfile(updated)
            SupabaseService.upsertMerchantProfile(updated)
        }
        SupabaseService.updateMerchantBankDetails(merchantId, bankName, accountNumber, ifscCode)
    }

    suspend fun updateOperatingHours(merchantId: String, timings: String) {
        val current = storeProfileDao.getStoreProfile()
        if (current != null) {
            val updated = current.copy(timings = timings)
            storeProfileDao.insertOrUpdateProfile(updated)
            SupabaseService.upsertMerchantProfile(updated)
        }
        SupabaseService.updateMerchantOperatingHours(merchantId, timings)
    }

    suspend fun uploadMerchantDocument(context: Context, uri: Uri, docType: String): String? {
        val profile = storeProfileDao.getStoreProfile()
        val merchantId = profile?.id ?: "store_profile"
        val docUrl = SupabaseService.uploadMerchantDocument(context, uri)
        if (docUrl != null) {
            SupabaseService.recordMerchantDocument(merchantId, docType, docUrl)
        }
        return docUrl
    }

    // --- Settlements ---
    val allSettlements: Flow<List<SettlementEntity>> = settlementDao.getAllSettlements()

    suspend fun insertSettlement(settlement: SettlementEntity) = settlementDao.insertSettlement(settlement)

    // --- Supabase Remote Sync ---
    suspend fun syncFromSupabase(merchantId: String) {
        try {
            // 1. Fetch Profile
            val remoteProfile = SupabaseService.fetchMerchantProfile(merchantId)
            if (remoteProfile != null) {
                storeProfileDao.insertOrUpdateProfile(remoteProfile)
            }

            // 2. Fetch Products
            val remoteProducts = SupabaseService.fetchProducts(merchantId)
            if (remoteProducts.isNotEmpty()) {
                for (prod in remoteProducts) {
                    productDao.insertProduct(prod)
                }
            }

            // 3. Fetch Orders
            val remoteOrders = SupabaseService.fetchOrders(merchantId)
            if (remoteOrders.isNotEmpty()) {
                for (ord in remoteOrders) {
                    orderDao.insertOrder(ord)
                }
            }
        } catch (_: Exception) {
            // Offline or fallback to Room cache
        }
    }
}

