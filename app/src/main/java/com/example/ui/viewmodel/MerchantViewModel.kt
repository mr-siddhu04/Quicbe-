package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.data.local.OrderEntity
import com.example.data.local.ProductEntity
import com.example.data.local.StoreProfileEntity
import com.example.data.repository.MerchantRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*

class MerchantViewModel(private val repository: MerchantRepository) : ViewModel() {

    init {
        viewModelScope.launch {
            val uid = com.example.data.remote.SupabaseService.getAuthUserId()
            if (uid != null) {
                repository.syncFromSupabase(uid)
            }
        }
    }

    // --- State flows from Repository ---
    val allProducts: StateFlow<List<ProductEntity>> = repository.allProducts
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allOrders: StateFlow<List<OrderEntity>> = repository.allOrders
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val storeProfile: StateFlow<StoreProfileEntity?> = repository.storeProfile
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val allSettlements: StateFlow<List<com.example.data.local.SettlementEntity>> = repository.allSettlements
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // --- Search & Filters ---
    private val _productSearchQuery = MutableStateFlow("")
    val productSearchQuery: StateFlow<String> = _productSearchQuery.asStateFlow()

    private val _selectedProductCategory = MutableStateFlow("All")
    val selectedProductCategory: StateFlow<String> = _selectedProductCategory.asStateFlow()

    private val _selectedProductStatus = MutableStateFlow("All") // All, Active, Inactive
    val selectedProductStatus: StateFlow<String> = _selectedProductStatus.asStateFlow()

    fun updateProductSearch(query: String) {
        _productSearchQuery.value = query
    }

    fun selectProductCategory(category: String) {
        _selectedProductCategory.value = category
    }

    fun selectProductStatus(status: String) {
        _selectedProductStatus.value = status
    }

    // --- Filtered Products ---
    val filteredProducts: StateFlow<List<ProductEntity>> = combine(
        allProducts,
        _productSearchQuery,
        _selectedProductCategory,
        _selectedProductStatus
    ) { products, query, category, status ->
        products.filter { product ->
            val matchesQuery = product.name.contains(query, ignoreCase = true) ||
                    product.category.contains(query, ignoreCase = true)
            val matchesCategory = category == "All" || product.category.equals(category, ignoreCase = true)
            val matchesStatus = status == "All" ||
                    (status == "Active" && product.isActive) ||
                    (status == "Inactive" && !product.isActive)
            matchesQuery && matchesCategory && matchesStatus
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // --- Category List ---
    val productCategories: StateFlow<List<String>> = allProducts.map { products ->
        listOf("All") + products.map { it.category }.distinct().sorted()
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), listOf("All"))

    // --- Action methods for Orders ---
    fun acceptOrder(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Accepted")
        }
    }

    fun startPreparingOrder(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Preparing")
        }
    }

    fun markReadyForPickup(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Ready for Pickup")
        }
    }

    fun markPickedUp(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Picked Up")
        }
    }

    fun markDelivered(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Completed")
        }
    }

    fun cancelOrder(orderId: String) {
        viewModelScope.launch {
            repository.updateOrderStatus(orderId, "Cancelled")
        }
    }

    // --- Product CRUD ---
    fun addProduct(name: String, category: String, description: String, mrp: Double, sellingPrice: Double, stock: Int, gstRate: Double, isActive: Boolean) {
        viewModelScope.launch {
            val id = "p_" + UUID.randomUUID().toString().take(8)
            val newProduct = ProductEntity(
                id = id,
                name = name,
                category = category,
                description = description,
                mrp = mrp,
                sellingPrice = sellingPrice,
                stock = stock,
                gstRate = gstRate,
                isActive = isActive,
                imageUrls = category.lowercase().replace(" ", "_")
            )
            repository.insertProduct(newProduct)
        }
    }

    fun editProduct(id: String, name: String, category: String, description: String, mrp: Double, sellingPrice: Double, stock: Int, gstRate: Double, isActive: Boolean) {
        viewModelScope.launch {
            val updated = ProductEntity(
                id = id,
                name = name,
                category = category,
                description = description,
                mrp = mrp,
                sellingPrice = sellingPrice,
                stock = stock,
                gstRate = gstRate,
                isActive = isActive,
                imageUrls = category.lowercase().replace(" ", "_")
            )
            repository.updateProduct(updated)
        }
    }

    fun deleteProduct(id: String) {
        viewModelScope.launch {
            repository.deleteProduct(id)
        }
    }

    fun bulkUpdateStock(updates: Map<String, Int>) {
        viewModelScope.launch {
            updates.forEach { (productId, stock) ->
                repository.updateStock(productId, stock)
            }
        }
    }

    // --- Supabase Authentication & Direct Actions ---
    fun loginWithSupabase(email: String, pass: String, onResult: (Boolean, String?) -> Unit) {
        viewModelScope.launch {
            val authResult = com.example.data.remote.SupabaseService.signInMerchant(email, pass)
            if (authResult.success) {
                authResult.userId?.let { uid ->
                    repository.syncFromSupabase(uid)
                }
                onResult(true, null)
            } else {
                onResult(false, authResult.errorMessage)
            }
        }
    }

    fun signUpWithSupabase(email: String, pass: String, onResult: (Boolean, String?) -> Unit) {
        viewModelScope.launch {
            val authResult = com.example.data.remote.SupabaseService.signUpMerchant(email, pass)
            if (authResult.success) {
                onResult(true, null)
            } else {
                onResult(false, authResult.errorMessage)
            }
        }
    }

    fun updateBankDetails(bankName: String, accountNumber: String, ifscCode: String) {
        viewModelScope.launch {
            val current = storeProfile.value
            val merchantId = current?.id ?: "store_profile"
            repository.updateBankDetails(merchantId, bankName, accountNumber, ifscCode)
        }
    }

    fun updateOperatingHours(timings: String) {
        viewModelScope.launch {
            val current = storeProfile.value
            val merchantId = current?.id ?: "store_profile"
            repository.updateOperatingHours(merchantId, timings)
        }
    }

    fun uploadDocument(context: android.content.Context, uri: android.net.Uri, docType: String, onCompleted: (String?) -> Unit) {
        viewModelScope.launch {
            val docUrl = repository.uploadMerchantDocument(context, uri, docType)
            onCompleted(docUrl)
        }
    }

    // --- Profile actions ---
    fun toggleStoreOpen() {
        viewModelScope.launch {
            val current = storeProfile.value ?: return@launch
            repository.updateStoreStatus(!current.isOpen)
        }
    }

    fun approveMerchantDemoBypass() {
        viewModelScope.launch {
            val current = storeProfile.value ?: return@launch
            val updated = current.copy(verificationStatus = "approved")
            repository.updateStoreProfile(updated)
        }
    }

    fun registerMerchant(
        storeType: String,
        shopName: String,
        ownerName: String,
        phone: String,
        email: String,
        gstNumber: String,
        bankName: String,
        bankAccountNumber: String,
        ifscCode: String,
        address: String,
        gpsLocation: String,
        storePhotos: String,
        panCard: String,
        fssaiLicense: String = "",
        upiId: String = "",
        foodCategories: String = "",
        kitchenDetails: String = "",
        drugLicenseNumber: String = "",
        pharmacistName: String = "",
        pharmacistRegNo: String = "",
        pharmacistCertificate: String = "",
        onCompleted: (Boolean) -> Unit
    ) {
        viewModelScope.launch {
            val uid = com.example.data.remote.SupabaseService.getAuthUserId() ?: "store_profile"
            val profile = StoreProfileEntity(
                id = uid,
                shopName = shopName,
                ownerName = ownerName,
                phone = phone,
                email = email,
                gstNumber = gstNumber,
                bankName = bankName,
                bankAccountNumber = bankAccountNumber,
                ifscCode = ifscCode,
                address = address,
                timings = "08:00 AM - 10:00 PM",
                isOpen = true,
                rating = 4.8f,
                todaySales = 0.0,
                totalEarnings = 0.0,
                storeType = storeType,
                verificationStatus = "pending_verification",
                gpsLocation = gpsLocation,
                storePhotos = storePhotos,
                panCard = panCard,
                fssaiLicense = fssaiLicense,
                upiId = upiId,
                foodCategories = foodCategories,
                kitchenDetails = kitchenDetails,
                drugLicenseNumber = drugLicenseNumber,
                pharmacistName = pharmacistName,
                pharmacistRegNo = pharmacistRegNo,
                pharmacistCertificate = pharmacistCertificate
            )
            
            // Upload & sync with Supabase and Room DB
            repository.updateStoreProfile(profile)
            repository.updateBankDetails(uid, bankName, bankAccountNumber, ifscCode)
            repository.updateOperatingHours(uid, "08:00 AM - 10:00 PM")
            
            onCompleted(true)
        }
    }

    fun updateProfile(shopName: String, ownerName: String, phone: String, email: String, gstNumber: String, bankName: String, bankAccountNumber: String, ifscCode: String, address: String, timings: String) {
        viewModelScope.launch {
            val current = storeProfile.value ?: return@launch
            val updated = current.copy(
                shopName = shopName,
                ownerName = ownerName,
                phone = phone,
                email = email,
                gstNumber = gstNumber,
                bankName = bankName,
                bankAccountNumber = bankAccountNumber,
                ifscCode = ifscCode,
                address = address,
                timings = timings
            )
            repository.updateStoreProfile(updated)
            repository.updateBankDetails(updated.id, bankName, bankAccountNumber, ifscCode)
            repository.updateOperatingHours(updated.id, timings)
        }
    }

    // --- Order & Store Sync ---
    private val _notificationFlow = MutableSharedFlow<String>(replay = 0)
    val notificationFlow: SharedFlow<String> = _notificationFlow.asSharedFlow()

    fun refreshOrdersFromSupabase() {
        viewModelScope.launch {
            val current = storeProfile.value
            val merchantId = current?.id ?: com.example.data.remote.SupabaseService.getAuthUserId() ?: "store_profile"
            repository.syncFromSupabase(merchantId)
            _notificationFlow.emit("Synced orders and inventory with Supabase")
        }
    }
}

class MerchantViewModelFactory(private val repository: MerchantRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(MerchantViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return MerchantViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}
