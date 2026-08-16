package com.example.data.local

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface ProductDao {
    @Query("SELECT * FROM products ORDER BY name ASC")
    fun getAllProducts(): Flow<List<ProductEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProduct(product: ProductEntity)

    @Update
    suspend fun updateProduct(product: ProductEntity)

    @Query("DELETE FROM products WHERE id = :id")
    suspend fun deleteProductById(id: String)

    @Query("UPDATE products SET stock = :newStock WHERE id = :productId")
    suspend fun updateStock(productId: String, newStock: Int)
}

@Dao
interface OrderDao {
    @Query("SELECT * FROM orders ORDER BY createdAt DESC")
    fun getAllOrders(): Flow<List<OrderEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrder(order: OrderEntity)

    @Update
    suspend fun updateOrder(order: OrderEntity)

    @Query("UPDATE orders SET status = :status, timelineJson = :timelineJson WHERE orderId = :orderId")
    suspend fun updateOrderStatus(orderId: String, status: String, timelineJson: String)

    @Query("UPDATE orders SET status = :status, timelineJson = :timelineJson, riderName = :riderName, riderPhone = :riderPhone WHERE orderId = :orderId")
    suspend fun updateOrderStatusAndRider(orderId: String, status: String, timelineJson: String, riderName: String, riderPhone: String)
}

@Dao
interface StoreProfileDao {
    @Query("SELECT * FROM store_profile WHERE id = 'store_profile' LIMIT 1")
    fun getStoreProfileFlow(): Flow<StoreProfileEntity?>

    @Query("SELECT * FROM store_profile WHERE id = 'store_profile' LIMIT 1")
    suspend fun getStoreProfile(): StoreProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdateProfile(profile: StoreProfileEntity)

    @Query("UPDATE store_profile SET isOpen = :isOpen WHERE id = 'store_profile'")
    suspend fun updateStoreStatus(isOpen: Boolean)

    @Query("UPDATE store_profile SET todaySales = :todaySales, totalEarnings = :totalEarnings WHERE id = 'store_profile'")
    suspend fun updateStoreEarnings(todaySales: Double, totalEarnings: Double)
}

@Dao
interface SettlementDao {
    @Query("SELECT * FROM settlements ORDER BY id DESC")
    fun getAllSettlements(): Flow<List<SettlementEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSettlement(settlement: SettlementEntity)
}
