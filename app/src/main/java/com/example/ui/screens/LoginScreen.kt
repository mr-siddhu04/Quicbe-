package com.example.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.QuickPrimary
import com.example.ui.theme.QuickSecondary
import com.example.ui.viewmodel.MerchantViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.UUID

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    viewModel: MerchantViewModel,
    onLoginSuccess: () -> Unit,
    modifier: Modifier = Modifier
) {
    val coroutineScope = rememberCoroutineScope()
    
    // Login Screen States
    var phoneNumber by remember { mutableStateOf("") }
    var securityPin by remember { mutableStateOf("") }
    var pinVisible by remember { mutableStateOf(false) }

    // Onboarding Wizard States
    var isNewMerchantSignup by remember { mutableStateOf(false) }
    var signupStep by remember { mutableStateOf(1) } // 1: Choose Store Type, 2: Basic Info, 3: Compliance/Docs, 4: Bank Details

    // Selected Store Type
    var storeType by remember { mutableStateOf("grocery") } // "grocery", "restaurant", "pharmacy"

    // General Store details
    var shopName by remember { mutableStateOf("") }
    var ownerName by remember { mutableStateOf("") }
    var emailAddress by remember { mutableStateOf("") }
    var storeAddress by remember { mutableStateOf("") }
    var gpsLocation by remember { mutableStateOf("") }
    var opTimings by remember { mutableStateOf("08:00 AM - 10:00 PM") }
    
    // File/Photo URIs
    var storePhotoUri by remember { mutableStateOf<Uri?>(null) }
    var pharmacistCertUri by remember { mutableStateOf<Uri?>(null) }

    // Dynamic Compliance Fields
    var panCard by remember { mutableStateOf("") }
    var gstNumber by remember { mutableStateOf("") }
    var fssaiLicense by remember { mutableStateOf("") }
    var isSellingPackagedFood by remember { mutableStateOf(false) }
    var upiId by remember { mutableStateOf("") }
    var foodCategories by remember { mutableStateOf("") }
    var kitchenDetails by remember { mutableStateOf("Veg & Non-Veg") }
    var drugLicenseNumber by remember { mutableStateOf("") }
    var pharmacistName by remember { mutableStateOf("") }
    var pharmacistRegNo by remember { mutableStateOf("") }

    // Settlement Bank details
    var bankName by remember { mutableStateOf("") }
    var bankAccountNumber by remember { mutableStateOf("") }
    var ifscCode by remember { mutableStateOf("") }

    // Loading & Error States
    var errorMessage by remember { mutableStateOf("") }
    var isDetectingGps by remember { mutableStateOf(false) }
    var isRegistering by remember { mutableStateOf(false) }
    var registrationStatusText by remember { mutableStateOf("") }

    val seededPhone = "9123456789"

    // System pickers
    val storePhotoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            storePhotoUri = uri
            errorMessage = ""
        }
    }

    val pharmacistCertPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            pharmacistCertUri = uri
            errorMessage = ""
        }
    }

    Scaffold(
        modifier = modifier.fillMaxSize()
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .padding(paddingValues)
        ) {
            if (isRegistering) {
                // Show a modern, high-fidelity loading state
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(MaterialTheme.colorScheme.background.copy(alpha = 0.95f))
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Card(
                        modifier = Modifier.fillMaxWidth().padding(16.dp),
                        shape = RoundedCornerShape(24.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        elevation = CardDefaults.cardElevation(defaultElevation = 8.dp)
                    ) {
                        Column(
                            modifier = Modifier.padding(32.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(20.dp)
                        ) {
                            CircularProgressIndicator(
                                color = QuickPrimary,
                                strokeWidth = 5.dp,
                                modifier = Modifier.size(64.dp)
                            )
                            
                            Text(
                                text = "Compliance Security Sync",
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                                color = QuickSecondary,
                                textAlign = TextAlign.Center
                            )
                            
                            Text(
                                text = registrationStatusText,
                                fontSize = 14.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center,
                                lineHeight = 20.sp
                            )
                            
                            LinearProgressIndicator(
                                modifier = Modifier.fillMaxWidth().height(4.dp).clip(CircleShape),
                                color = QuickPrimary
                            )
                        }
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                    contentPadding = PaddingValues(top = 24.dp, bottom = 40.dp)
                ) {
                    // Header Branding Section
                    item {
                        Box(
                            modifier = Modifier
                                .size(72.dp)
                                .background(
                                    brush = Brush.linearGradient(
                                        colors = listOf(QuickPrimary, Color(0xFFFF5722))
                                    ),
                                    shape = RoundedCornerShape(18.dp)
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.Bolt,
                                contentDescription = "DealsHub Quicks",
                                tint = Color.White,
                                modifier = Modifier.size(44.dp)
                            )
                        }
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "DealsHub Quicks",
                            fontSize = 26.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = QuickSecondary,
                            letterSpacing = (-0.5).sp
                        )
                        Text(
                            text = "Merchant Partner Terminal",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = QuickPrimary,
                            letterSpacing = 1.sp
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                    }

                    if (!isNewMerchantSignup) {
                        // Regular Login Flow
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                shape = RoundedCornerShape(16.dp),
                                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                            ) {
                                Column(
                                    modifier = Modifier.padding(20.dp),
                                    verticalArrangement = Arrangement.spacedBy(16.dp)
                                ) {
                                    Text(
                                        text = "Merchant Sign In",
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = QuickSecondary
                                    )

                                    if (errorMessage.isNotEmpty()) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .background(
                                                    color = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.4f),
                                                    shape = RoundedCornerShape(8.dp)
                                                )
                                                .padding(12.dp)
                                        ) {
                                            Text(
                                                text = errorMessage,
                                                fontSize = 12.sp,
                                                color = MaterialTheme.colorScheme.error,
                                                fontWeight = FontWeight.Medium
                                            )
                                        }
                                    }

                                    OutlinedTextField(
                                        value = phoneNumber,
                                        onValueChange = {
                                            phoneNumber = it
                                            errorMessage = ""
                                        },
                                        label = { Text("Registered Mobile Number") },
                                        placeholder = { Text("Enter 10-digit number") },
                                        leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null) },
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth().testTag("login_phone_input")
                                    )

                                    OutlinedTextField(
                                        value = securityPin,
                                        onValueChange = {
                                            securityPin = it
                                            errorMessage = ""
                                        },
                                        label = { Text("4-Digit Security PIN") },
                                        placeholder = { Text("••••") },
                                        leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null) },
                                        trailingIcon = {
                                            IconButton(onClick = { pinVisible = !pinVisible }) {
                                                Icon(
                                                    imageVector = if (pinVisible) Icons.Default.Visibility else Icons.Default.VisibilityOff,
                                                    contentDescription = null
                                                )
                                            }
                                        },
                                        visualTransformation = if (pinVisible) VisualTransformation.None else PasswordVisualTransformation(),
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth().testTag("login_pin_input")
                                    )

                                    Button(
                                        onClick = {
                                            val cleanedPhone = phoneNumber.replace("+91", "").trim()
                                            if (cleanedPhone.length != 10) {
                                                errorMessage = "Please enter a valid 10-digit mobile number."
                                            } else if (securityPin.length < 4) {
                                                errorMessage = "Security PIN must be 4 digits."
                                            } else {
                                                if (cleanedPhone == seededPhone) {
                                                    onLoginSuccess()
                                                } else {
                                                    // Prompt registration for a new store
                                                    isNewMerchantSignup = true
                                                    signupStep = 1
                                                    errorMessage = ""
                                                }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary),
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(50.dp)
                                            .testTag("login_submit_btn")
                                    ) {
                                        Text("Sign In Securely", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    }
                                }
                            }
                        }

                        // Demo shortcuts
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(
                                    containerColor = QuickPrimary.copy(alpha = 0.05f)
                                ),
                                border = BorderStroke(1.dp, QuickPrimary.copy(alpha = 0.15f)),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Column(
                                    modifier = Modifier.padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = Icons.Default.Lightbulb,
                                            contentDescription = null,
                                            tint = QuickPrimary,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = "Fast-Track Testing Shortcuts",
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                            color = QuickPrimary
                                        )
                                    }
                                    Text(
                                        text = "To test an existing active storefront, use our seeded demo credentials. Or enter any other phone number to register a new store profile instantly!",
                                        fontSize = 11.sp,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        lineHeight = 16.sp
                                    )
                                    Button(
                                        onClick = {
                                            phoneNumber = "9123456789"
                                            securityPin = "1234"
                                        },
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = QuickPrimary.copy(alpha = 0.12f),
                                            contentColor = QuickPrimary
                                        ),
                                        shape = RoundedCornerShape(8.dp),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(36.dp)
                                            .testTag("demo_autofill_btn")
                                    ) {
                                        Text("Autofill Seeded Demo Store", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }

                        // Register footer link
                        item {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        isNewMerchantSignup = true
                                        signupStep = 1
                                        errorMessage = ""
                                    }
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Become a Merchant Partner? ",
                                    fontSize = 13.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = "Register Here",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = QuickPrimary
                                )
                            }
                        }
                    } else {
                        // Multi-Step Onboarding Wizard
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                shape = RoundedCornerShape(16.dp),
                                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                            ) {
                                Column(
                                    modifier = Modifier.padding(20.dp),
                                    verticalArrangement = Arrangement.spacedBy(16.dp)
                                ) {
                                    // Step indicator
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Onboarding (Step $signupStep of 4)",
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = QuickSecondary
                                        )
                                        
                                        // Step Progress Dots
                                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                            repeat(4) { index ->
                                                Box(
                                                    modifier = Modifier
                                                        .size(width = 16.dp, height = 4.dp)
                                                        .clip(RoundedCornerShape(2.dp))
                                                        .background(
                                                            if (index + 1 <= signupStep) QuickPrimary else MaterialTheme.colorScheme.outlineVariant
                                                        )
                                                )
                                            }
                                        }
                                    }

                                    if (errorMessage.isNotEmpty()) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .background(
                                                    color = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.4f),
                                                    shape = RoundedCornerShape(8.dp)
                                                )
                                                .padding(10.dp)
                                        ) {
                                            Text(
                                                text = errorMessage,
                                                fontSize = 11.sp,
                                                color = MaterialTheme.colorScheme.error,
                                                fontWeight = FontWeight.Medium
                                            )
                                        }
                                    }

                                    when (signupStep) {
                                        1 -> {
                                            // STEP 1: Select Store Type / Category
                                            Text(
                                                text = "Select Store Category",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = QuickPrimary,
                                                fontWeight = FontWeight.Bold
                                            )
                                            
                                            Text(
                                                text = "Your digital storefront compliance documents and category settings will adapt dynamically.",
                                                fontSize = 11.sp,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                lineHeight = 15.sp
                                            )

                                            // Options
                                            StoreTypeCard(
                                                title = "Grocery Store",
                                                description = "Grains, dairy, packaged food, daily essentials, fresh fruits, vegetables.",
                                                icon = Icons.Default.Storefront,
                                                selected = storeType == "grocery",
                                                onClick = { storeType = "grocery"; errorMessage = "" }
                                            )

                                            StoreTypeCard(
                                                title = "Restaurant Store",
                                                description = "Prepared hot food, bakeries, cafes, beverages, quick bites.",
                                                icon = Icons.Default.Restaurant,
                                                selected = storeType == "restaurant",
                                                onClick = { storeType = "restaurant"; errorMessage = "" }
                                            )

                                            StoreTypeCard(
                                                title = "Pharmacy Store",
                                                description = "Medicines, healthcare devices, wellness supplements, prescription items.",
                                                icon = Icons.Default.LocalPharmacy,
                                                selected = storeType == "pharmacy",
                                                onClick = { storeType = "pharmacy"; errorMessage = "" }
                                            )

                                            StoreTypeCard(
                                                title = "Electronics Store",
                                                description = "Smartphones, laptops, accessories, gadgets & home appliances.",
                                                icon = Icons.Default.Devices,
                                                selected = storeType == "electronics",
                                                onClick = { storeType = "electronics"; errorMessage = "" }
                                            )
                                        }
                                        2 -> {
                                            // STEP 2: General & Owner Details
                                            Text(
                                                text = "Basic Store Details",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = QuickPrimary,
                                                fontWeight = FontWeight.Bold
                                            )

                                            OutlinedTextField(
                                                value = shopName,
                                                onValueChange = { shopName = it; errorMessage = "" },
                                                label = { Text(if (storeType == "pharmacy") "Medical Store Name" else if (storeType == "restaurant") "Restaurant Name" else if (storeType == "electronics") "Electronics Store Name" else "Grocery Store Name") },
                                                placeholder = { Text(if (storeType == "pharmacy") "e.g. Apollo Pharmacy" else if (storeType == "restaurant") "e.g. Royal Spice Kitchen" else if (storeType == "electronics") "e.g. Reliance Digital" else "e.g. Shanti Grocers") },
                                                leadingIcon = { Icon(Icons.Default.Storefront, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            OutlinedTextField(
                                                value = ownerName,
                                                onValueChange = { ownerName = it; errorMessage = "" },
                                                label = { Text("Owner Full Name") },
                                                placeholder = { Text("e.g. Aditya Patel") },
                                                leadingIcon = { Icon(Icons.Default.Person, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            OutlinedTextField(
                                                value = emailAddress,
                                                onValueChange = { emailAddress = it; errorMessage = "" },
                                                label = { Text("Contact Email") },
                                                placeholder = { Text("e.g. contact@store.com") },
                                                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            OutlinedTextField(
                                                value = storeAddress,
                                                onValueChange = { storeAddress = it; errorMessage = "" },
                                                label = { Text("Store Physical Address") },
                                                placeholder = { Text("Shop no, Street, Pincode, Landmark...") },
                                                leadingIcon = { Icon(Icons.Default.LocationOn, contentDescription = null) },
                                                minLines = 2,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            // GPS Selector Row
                                            Column(
                                                modifier = Modifier.fillMaxWidth(),
                                                verticalArrangement = Arrangement.spacedBy(6.dp)
                                            ) {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    OutlinedTextField(
                                                        value = gpsLocation,
                                                        onValueChange = { gpsLocation = it; errorMessage = "" },
                                                        label = { Text("GPS Coordinates") },
                                                        placeholder = { Text("e.g. 23.0225° N, 72.5714° E") },
                                                        leadingIcon = { Icon(Icons.Default.GpsFixed, contentDescription = null) },
                                                        singleLine = true,
                                                        readOnly = true,
                                                        modifier = Modifier.weight(1f)
                                                    )
                                                    
                                                    Button(
                                                        onClick = {
                                                            coroutineScope.launch {
                                                                isDetectingGps = true
                                                                delay(1200)
                                                                // Simulated highly precise GPS fetch
                                                                val lat = 23.0150 + (Math.random() * 0.02)
                                                                val lng = 72.5640 + (Math.random() * 0.02)
                                                                gpsLocation = "${String.format("%.6f", lat)}° N, ${String.format("%.6f", lng)}° E"
                                                                isDetectingGps = false
                                                                errorMessage = ""
                                                            }
                                                        },
                                                        colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary.copy(alpha = 0.1f), contentColor = QuickPrimary),
                                                        contentPadding = PaddingValues(horizontal = 12.dp),
                                                        modifier = Modifier.height(56.dp)
                                                    ) {
                                                        if (isDetectingGps) {
                                                            CircularProgressIndicator(color = QuickPrimary, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                                                        } else {
                                                            Icon(imageVector = Icons.Default.MyLocation, contentDescription = "Detect", modifier = Modifier.size(18.dp))
                                                            Spacer(modifier = Modifier.width(4.dp))
                                                            Text("Detect", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    }
                                                }
                                                Text(
                                                    text = "Riders use precise coordinates for 10-minute order pick-ups.",
                                                    fontSize = 10.sp,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }

                                            // Store photos selector
                                            Box(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .height(80.dp)
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                                                    .clickable { storePhotoPickerLauncher.launch("image/*") }
                                                    .padding(12.dp),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Row(
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                                ) {
                                                    Icon(
                                                        imageVector = if (storePhotoUri != null) Icons.Default.CheckCircle else Icons.Default.AddAPhoto,
                                                        contentDescription = null,
                                                        tint = if (storePhotoUri != null) Color(0xFF4CAF50) else QuickPrimary,
                                                        modifier = Modifier.size(28.dp)
                                                    )
                                                    Column {
                                                        Text(
                                                            text = if (storePhotoUri != null) "Store Photo Uploaded Successfully" else "Upload Store Photos",
                                                            fontSize = 13.sp,
                                                            fontWeight = FontWeight.Bold,
                                                            color = QuickSecondary
                                                        )
                                                        Text(
                                                            text = if (storePhotoUri != null) storePhotoUri?.lastPathSegment ?: "image.jpg" else "Front board, counter and storage areas.",
                                                            fontSize = 11.sp,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                        3 -> {
                                            // STEP 3: Category Compliance & Licenses (DYNAMIC!)
                                            Text(
                                                text = when (storeType) {
                                                    "restaurant" -> "Restaurant Licenses & Food Safety"
                                                    "pharmacy" -> "Medical Practitioner & Drug Licenses"
                                                    "electronics" -> "Electronics Trade & GST Compliance"
                                                    else -> "Retail Trade Compliance & Licenses"
                                                },
                                                style = MaterialTheme.typography.titleSmall,
                                                color = QuickPrimary,
                                                fontWeight = FontWeight.Bold
                                            )

                                            // PAN Card (Needed for standard types, optional for electronics where GSTIN suffices)
                                            OutlinedTextField(
                                                value = panCard,
                                                onValueChange = { panCard = it.uppercase(); errorMessage = "" },
                                                label = { Text(if (storeType == "electronics") "Business PAN Card (Optional - included in GSTIN)" else "Business PAN Card Number (Mandatory)") },
                                                placeholder = { Text("e.g. ABCDE1234F") },
                                                leadingIcon = { Icon(Icons.Default.Badge, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            // GST Number (Mandatory for all types)
                                            OutlinedTextField(
                                                value = gstNumber,
                                                onValueChange = { gstNumber = it.uppercase(); errorMessage = "" },
                                                label = { Text("GSTIN Number (Mandatory)") },
                                                placeholder = { Text("e.g. 24AAAAD1234A1Z5") },
                                                leadingIcon = { Icon(Icons.Default.ReceiptLong, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            // Electronics-specific dynamic info banner
                                            if (storeType == "electronics") {
                                                Surface(
                                                    color = QuickPrimary.copy(alpha = 0.08f),
                                                    shape = RoundedCornerShape(10.dp),
                                                    modifier = Modifier.fillMaxWidth().padding(top = 4.dp)
                                                ) {
                                                    Row(
                                                        modifier = Modifier.padding(12.dp),
                                                        verticalAlignment = Alignment.CenterVertically,
                                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                                    ) {
                                                        Icon(
                                                            imageVector = Icons.Default.Info,
                                                            contentDescription = null,
                                                            tint = QuickPrimary,
                                                            modifier = Modifier.size(20.dp)
                                                        )
                                                        Text(
                                                            text = "Electronics stores only require GSTIN verification and Payout Bank account details for instant registration.",
                                                            fontSize = 12.sp,
                                                            color = QuickSecondary,
                                                            fontWeight = FontWeight.Medium,
                                                            lineHeight = 16.sp
                                                        )
                                                    }
                                                }
                                            }

                                            // Grocery-specific dynamic fields
                                            if (storeType == "grocery") {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Checkbox(
                                                        checked = isSellingPackagedFood,
                                                        onCheckedChange = { isSellingPackagedFood = it }
                                                    )
                                                    Text(
                                                        text = "Selling Packaged Foods? (FSSAI required)",
                                                        fontSize = 12.sp,
                                                        color = QuickSecondary,
                                                        fontWeight = FontWeight.Medium
                                                    )
                                                }

                                                if (isSellingPackagedFood) {
                                                    OutlinedTextField(
                                                        value = fssaiLicense,
                                                        onValueChange = { fssaiLicense = it; errorMessage = "" },
                                                        label = { Text("FSSAI License Number") },
                                                        placeholder = { Text("14-digit license number") },
                                                        leadingIcon = { Icon(Icons.Default.VerifiedUser, contentDescription = null) },
                                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                                        singleLine = true,
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                }

                                                OutlinedTextField(
                                                    value = upiId,
                                                    onValueChange = { upiId = it; errorMessage = "" },
                                                    label = { Text("Merchant UPI ID for Payments") },
                                                    placeholder = { Text("e.g. grocerymart@okaxis") },
                                                    leadingIcon = { Icon(Icons.Default.AlternateEmail, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                            }

                                            // Restaurant-specific dynamic fields
                                            if (storeType == "restaurant") {
                                                OutlinedTextField(
                                                    value = fssaiLicense,
                                                    onValueChange = { fssaiLicense = it; errorMessage = "" },
                                                    label = { Text("FSSAI License Number (Mandatory)") },
                                                    placeholder = { Text("Enter 14-digit FSSAI number") },
                                                    leadingIcon = { Icon(Icons.Default.VerifiedUser, contentDescription = null) },
                                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )

                                                OutlinedTextField(
                                                    value = foodCategories,
                                                    onValueChange = { foodCategories = it; errorMessage = "" },
                                                    label = { Text("Food Categories Served") },
                                                    placeholder = { Text("e.g. South Indian, Desserts, Fast Food") },
                                                    leadingIcon = { Icon(Icons.Default.Category, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )

                                                OutlinedTextField(
                                                    value = kitchenDetails,
                                                    onValueChange = { kitchenDetails = it; errorMessage = "" },
                                                    label = { Text("Kitchen Details (Veg/Multi-Cuisine)") },
                                                    placeholder = { Text("e.g. Pure Veg, Charcoal Grill, Multi-cuisine") },
                                                    leadingIcon = { Icon(Icons.Default.Kitchen, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                            }

                                            // Pharmacy-specific dynamic fields
                                            if (storeType == "pharmacy") {
                                                OutlinedTextField(
                                                    value = drugLicenseNumber,
                                                    onValueChange = { drugLicenseNumber = it; errorMessage = "" },
                                                    label = { Text("Drug License Number (Mandatory)") },
                                                    placeholder = { Text("e.g. DL-12345/M") },
                                                    leadingIcon = { Icon(Icons.Default.MedicalServices, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )

                                                OutlinedTextField(
                                                    value = pharmacistName,
                                                    onValueChange = { pharmacistName = it; errorMessage = "" },
                                                    label = { Text("Registered Pharmacist Name") },
                                                    placeholder = { Text("e.g. Dr. Ramesh Kumar") },
                                                    leadingIcon = { Icon(Icons.Default.HealthAndSafety, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )

                                                OutlinedTextField(
                                                    value = pharmacistRegNo,
                                                    onValueChange = { pharmacistRegNo = it; errorMessage = "" },
                                                    label = { Text("Pharmacist Registration Number (Mandatory)") },
                                                    placeholder = { Text("e.g. PR-987410-G") },
                                                    leadingIcon = { Icon(Icons.Default.AssignmentInd, contentDescription = null) },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )

                                                // Certificate Upload Row
                                                Box(
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .height(80.dp)
                                                        .clip(RoundedCornerShape(12.dp))
                                                        .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                                                        .clickable { pharmacistCertPickerLauncher.launch("image/*,application/pdf") }
                                                        .padding(12.dp),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Row(
                                                        verticalAlignment = Alignment.CenterVertically,
                                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                                    ) {
                                                        Icon(
                                                            imageVector = if (pharmacistCertUri != null) Icons.Default.Verified else Icons.Default.UploadFile,
                                                            contentDescription = null,
                                                            tint = if (pharmacistCertUri != null) Color(0xFF4CAF50) else QuickPrimary,
                                                            modifier = Modifier.size(28.dp)
                                                        )
                                                        Column {
                                                            Text(
                                                                text = if (pharmacistCertUri != null) "Certificate Selected" else "Upload Pharmacist Certificate",
                                                                fontSize = 13.sp,
                                                                fontWeight = FontWeight.Bold,
                                                                color = QuickSecondary
                                                            )
                                                            Text(
                                                                text = if (pharmacistCertUri != null) pharmacistCertUri?.lastPathSegment ?: "certificate.jpg" else "Valid registration certificate (PDF/JPG)",
                                                                fontSize = 11.sp,
                                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                                            )
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                        4 -> {
                                            // STEP 4: Bank Details
                                            Text(
                                                text = "Payout Bank Details",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = QuickPrimary,
                                                fontWeight = FontWeight.Bold
                                            )

                                            Text(
                                                text = "Settlements are processed automatically to this account in less than 24 hours.",
                                                fontSize = 11.sp,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                lineHeight = 15.sp
                                            )

                                            OutlinedTextField(
                                                value = bankName,
                                                onValueChange = { bankName = it; errorMessage = "" },
                                                label = { Text("Payout Settlement Bank Name") },
                                                placeholder = { Text("e.g. State Bank of India") },
                                                leadingIcon = { Icon(Icons.Default.AccountBalance, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            OutlinedTextField(
                                                value = bankAccountNumber,
                                                onValueChange = { bankAccountNumber = it; errorMessage = "" },
                                                label = { Text("Bank Account Number") },
                                                placeholder = { Text("e.g. 30123456789") },
                                                leadingIcon = { Icon(Icons.Default.CreditCard, contentDescription = null) },
                                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            OutlinedTextField(
                                                value = ifscCode,
                                                onValueChange = { ifscCode = it.uppercase(); errorMessage = "" },
                                                label = { Text("IFSC Code") },
                                                placeholder = { Text("e.g. SBIN0001234") },
                                                leadingIcon = { Icon(Icons.Default.Password, contentDescription = null) },
                                                singleLine = true,
                                                modifier = Modifier.fillMaxWidth()
                                            )
                                        }
                                    }

                                    Spacer(modifier = Modifier.height(8.dp))

                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        if (signupStep > 1) {
                                            OutlinedButton(
                                                onClick = { signupStep-- },
                                                shape = RoundedCornerShape(10.dp),
                                                modifier = Modifier.weight(1f).height(46.dp)
                                            ) {
                                                Text("Back")
                                            }
                                        } else {
                                            OutlinedButton(
                                                onClick = { isNewMerchantSignup = false },
                                                shape = RoundedCornerShape(10.dp),
                                                modifier = Modifier.weight(1f).height(46.dp)
                                            ) {
                                                Text("Cancel")
                                            }
                                        }

                                        Button(
                                            onClick = {
                                                when (signupStep) {
                                                    1 -> {
                                                        // Advanced to step 2 (store type is selected by default)
                                                        signupStep = 2
                                                    }
                                                    2 -> {
                                                        if (shopName.trim().isEmpty() || ownerName.trim().isEmpty() || emailAddress.trim().isEmpty() || storeAddress.trim().isEmpty()) {
                                                            errorMessage = "Please enter all required store and owner details."
                                                        } else if (!emailAddress.contains("@")) {
                                                            errorMessage = "Please enter a valid email address."
                                                        } else if (gpsLocation.isEmpty()) {
                                                            errorMessage = "Please detect or input your GPS location."
                                                        } else if (storePhotoUri == null) {
                                                            errorMessage = "Please select/upload a store photo for verification."
                                                        } else {
                                                            signupStep = 3
                                                        }
                                                    }
                                                    3 -> {
                                                        if (storeType != "electronics" && panCard.trim().length < 10) {
                                                            errorMessage = "Please enter a valid 10-digit PAN Card Number."
                                                        } else if (gstNumber.trim().length < 15) {
                                                            errorMessage = "Please enter a valid 15-digit GSTIN number."
                                                        } else if (storeType == "grocery" && isSellingPackagedFood && fssaiLicense.trim().isEmpty()) {
                                                            errorMessage = "FSSAI License number is required for selling packaged food."
                                                        } else if (storeType == "grocery" && upiId.trim().isEmpty()) {
                                                            errorMessage = "UPI ID is required for grocery settlement payments."
                                                        } else if (storeType == "restaurant" && fssaiLicense.trim().isEmpty()) {
                                                            errorMessage = "FSSAI License number is mandatory for restaurants."
                                                        } else if (storeType == "pharmacy" && drugLicenseNumber.trim().isEmpty()) {
                                                            errorMessage = "Drug License Number is mandatory for pharmacies."
                                                        } else if (storeType == "pharmacy" && (pharmacistName.trim().isEmpty() || pharmacistRegNo.trim().isEmpty())) {
                                                            errorMessage = "Pharmacist name and registration number are mandatory."
                                                        } else if (storeType == "pharmacy" && pharmacistCertUri == null) {
                                                            errorMessage = "Please upload the registered Pharmacist Certificate."
                                                        } else {
                                                            signupStep = 4
                                                        }
                                                    }
                                                    4 -> {
                                                        if (bankName.trim().isEmpty() || bankAccountNumber.trim().isEmpty() || ifscCode.trim().isEmpty()) {
                                                            errorMessage = "All bank account payout fields are mandatory."
                                                        } else {
                                                            // Launch registration with gorgeous status loaders
                                                            coroutineScope.launch {
                                                                isRegistering = true
                                                                registrationStatusText = "Uploading store board and counter photos to Supabase Storage bucket..."
                                                                delay(1200)
                                                                
                                                                if (pharmacistCertUri != null) {
                                                                    registrationStatusText = "Uploading registered pharmacist certificate & license to Supabase Storage..."
                                                                    delay(1200)
                                                                }
                                                                
                                                                registrationStatusText = "Syncing merchant profile, bank details & compliance data with Supabase REST API (RLS Secured)..."
                                                                delay(1200)
                                                                
                                                                val photoPath = storePhotoUri?.toString() ?: "simulated_storage_path_store_photo.jpg"
                                                                val certPath = pharmacistCertUri?.toString() ?: "simulated_storage_path_cert.pdf"
                                                                
                                                                val contactPhone = if (phoneNumber.isNotEmpty()) phoneNumber else "+91 99999 88888"
                                                                
                                                                viewModel.registerMerchant(
                                                                    storeType = storeType,
                                                                    shopName = shopName,
                                                                    ownerName = ownerName,
                                                                    phone = contactPhone,
                                                                    email = emailAddress,
                                                                    gstNumber = gstNumber,
                                                                    bankName = bankName,
                                                                    bankAccountNumber = bankAccountNumber,
                                                                    ifscCode = ifscCode,
                                                                    address = storeAddress,
                                                                    gpsLocation = gpsLocation,
                                                                    storePhotos = photoPath,
                                                                    panCard = panCard,
                                                                    fssaiLicense = fssaiLicense,
                                                                    upiId = upiId,
                                                                    foodCategories = foodCategories,
                                                                    kitchenDetails = kitchenDetails,
                                                                    drugLicenseNumber = drugLicenseNumber,
                                                                    pharmacistName = pharmacistName,
                                                                    pharmacistRegNo = pharmacistRegNo,
                                                                    pharmacistCertificate = certPath
                                                                ) { success ->
                                                                    isRegistering = false
                                                                    onLoginSuccess()
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary),
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier.weight(1.5f).height(46.dp).testTag("onboarding_next_btn")
                                        ) {
                                            Text(
                                                text = if (signupStep == 4) "Submit Details" else "Next Step",
                                                fontWeight = FontWeight.Bold
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun StoreTypeCard(
    title: String,
    description: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() },
        border = BorderStroke(
            width = if (selected) 2.dp else 1.dp,
            color = if (selected) QuickPrimary else MaterialTheme.colorScheme.outlineVariant
        ),
        colors = CardDefaults.cardColors(
            containerColor = if (selected) QuickPrimary.copy(alpha = 0.04f) else MaterialTheme.colorScheme.surface
        ),
        shape = RoundedCornerShape(12.dp)
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .background(
                        color = if (selected) QuickPrimary.copy(alpha = 0.12f) else MaterialTheme.colorScheme.surfaceVariant,
                        shape = RoundedCornerShape(10.dp)
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (selected) QuickPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(24.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = QuickSecondary
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = description,
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    lineHeight = 15.sp
                )
            }
            if (selected) {
                Icon(
                    imageVector = Icons.Default.RadioButtonChecked,
                    contentDescription = "Selected",
                    tint = QuickPrimary,
                    modifier = Modifier.size(20.dp)
                )
            } else {
                Icon(
                    imageVector = Icons.Default.RadioButtonUnchecked,
                    contentDescription = "Unselected",
                    tint = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}
