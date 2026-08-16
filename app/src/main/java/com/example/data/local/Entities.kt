package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "products")
data class ProductEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val description: String,
    val mrp: Double,
    val sellingPrice: Double,
    val stock: Int,
    val gstRate: Double, // percentage e.g. 18.0
    val isActive: Boolean = true,
    val imageUrls: String // comma separated URLs or custom local drawables
)

@Entity(tableName = "orders")
data class OrderEntity(
    @PrimaryKey val orderId: String,
    val customerName: String,
    val customerPhone: String,
    val customerAddress: String,
    val status: String, // New, Accepted, Preparing, Ready for Pickup, Picked Up, Delivered, Cancelled
    val totalAmount: Double, // total selling price of items
    val deliveryCharges: Double,
    val platformCharges: Double,
    val payableAmount: Double, // totalAmount + deliveryCharges + platformCharges
    val gstAmount: Double,
    val itemsJson: String, // list of items, format: "name x quantity @ price, name2..."
    val createdAt: Long,
    val timelineJson: String, // timeline events format: "Status: Timestamp|Status: Timestamp"
    val riderName: String? = null,
    val riderPhone: String? = null
)

@Entity(tableName = "store_profile")
data class StoreProfileEntity(
    @PrimaryKey val id: String = "store_profile",
    val shopName: String,
    val ownerName: String,
    val phone: String,
    val email: String,
    val gstNumber: String,
    val bankName: String,
    val bankAccountNumber: String,
    val ifscCode: String,
    val address: String,
    val timings: String, // e.g. "09:00 AM - 10:00 PM"
    val isOpen: Boolean = true,
    val rating: Float = 4.8f,
    val todaySales: Double = 0.0,
    val totalEarnings: Double = 0.0,
    
    // Onboarding Category details
    val storeType: String = "grocery", // "grocery", "restaurant", "pharmacy", "electronics"
    val verificationStatus: String = "approved", // "pending_verification", "approved"
    val gpsLocation: String = "",
    val storePhotos: String = "",
    val panCard: String = "",
    val fssaiLicense: String = "",
    val upiId: String = "",
    val foodCategories: String = "",
    val kitchenDetails: String = "",
    val drugLicenseNumber: String = "",
    val pharmacistName: String = "",
    val pharmacistRegNo: String = "",
    val pharmacistCertificate: String = ""
)

@Entity(tableName = "settlements")
data class SettlementEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val date: String,
    val amount: Double,
    val status: String, // Processed, Pending
    val referenceNumber: String
)
