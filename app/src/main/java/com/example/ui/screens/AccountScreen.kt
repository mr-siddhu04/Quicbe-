package com.example.ui.screens

import androidx.compose.animation.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.StoreProfileEntity
import com.example.ui.theme.*
import com.example.ui.viewmodel.MerchantViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountScreen(
    viewModel: MerchantViewModel,
    onLogout: () -> Unit,
    modifier: Modifier = Modifier
) {
    val storeProfile by viewModel.storeProfile.collectAsState()
    val settlements by viewModel.allSettlements.collectAsState()

    var showEditProfileDialog by remember { mutableStateOf(false) }
    var showLogoutConfirm by remember { mutableStateOf(false) }

    // Section states
    var isProfileExpanded by remember { mutableStateOf(false) }
    var isGstExpanded by remember { mutableStateOf(false) }
    var isBankExpanded by remember { mutableStateOf(false) }
    var isAddressExpanded by remember { mutableStateOf(false) }
    var isSettlementsExpanded by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Store Profile & Account", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
            )
        },
        modifier = modifier
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .padding(paddingValues)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(bottom = 24.dp)
        ) {
            // Main Shop Banner Card
            item {
                storeProfile?.let { profile ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(16.dp),
                        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(60.dp)
                                        .background(QuickPrimary.copy(alpha = 0.12f), shape = CircleShape),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Store,
                                        contentDescription = null,
                                        tint = QuickPrimary,
                                        modifier = Modifier.size(32.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.width(16.dp))
                                Column {
                                    Text(
                                        text = profile.shopName,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 18.sp,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                    Text(
                                        text = "Owner: ${profile.ownerName}",
                                        fontSize = 13.sp,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Spacer(modifier = Modifier.height(2.dp))
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = Icons.Default.Star,
                                            contentDescription = null,
                                            tint = Color(0xFFFFB300),
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text(
                                            text = "${profile.rating} Rating",
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(14.dp))
                            Button(
                                onClick = { showEditProfileDialog = true },
                                colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("edit_profile_btn")
                            ) {
                                Icon(imageVector = Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Edit Store Profile Details")
                            }
                        }
                    }
                }
            }

            // Accordion Sections
            item {
                Text(
                    text = "Compliance & Finance Settings",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(vertical = 4.dp)
                )
            }

            // Section 1: Shop Contact details
            item {
                storeProfile?.let { profile ->
                    ExpandableCardSection(
                        title = "Shop Profile Details",
                        icon = Icons.Default.ContactPhone,
                        isExpanded = isProfileExpanded,
                        onToggle = { isProfileExpanded = !isProfileExpanded }
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AccountDetailRow("Owner Name", profile.ownerName)
                            AccountDetailRow("Contact Phone", profile.phone)
                            AccountDetailRow("Email Address", profile.email)
                            AccountDetailRow("Operational Timings", profile.timings)
                        }
                    }
                }
            }

            // Section 2: GST Details
            item {
                storeProfile?.let { profile ->
                    ExpandableCardSection(
                        title = "GST & Tax Details",
                        icon = Icons.Default.Assignment,
                        isExpanded = isGstExpanded,
                        onToggle = { isGstExpanded = !isGstExpanded }
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AccountDetailRow("GSTIN Number", profile.gstNumber)
                            AccountDetailRow("Verification Status", "VERIFIED (ACTIVE)", tint = StatusCompleted)
                            AccountDetailRow("Tax Setup", "GST Included at Source")
                        }
                    }
                }
            }

            // Section 3: Bank Account for Payouts
            item {
                storeProfile?.let { profile ->
                    ExpandableCardSection(
                        title = "Bank Account for Payouts",
                        icon = Icons.Default.AccountBalance,
                        isExpanded = isBankExpanded,
                        onToggle = { isBankExpanded = !isBankExpanded }
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AccountDetailRow("Beneficiary Name", profile.ownerName)
                            AccountDetailRow("Bank Name", profile.bankName)
                            AccountDetailRow("Account Number", "•••• •••• " + profile.bankAccountNumber.takeLast(4))
                            AccountDetailRow("IFSC Code", profile.ifscCode)
                        }
                    }
                }
            }

            // Section 4: Store Address
            item {
                storeProfile?.let { profile ->
                    ExpandableCardSection(
                        title = "Store Fulfill Address",
                        icon = Icons.Default.LocationOn,
                        isExpanded = isAddressExpanded,
                        onToggle = { isAddressExpanded = !isAddressExpanded }
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = profile.address,
                                fontSize = 13.sp,
                                color = MaterialTheme.colorScheme.onSurface,
                                lineHeight = 18.sp
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "SE Xpress Logistics will pick up quick-commerce packages directly from this location.",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = StatusPickupReady,
                                lineHeight = 14.sp
                            )
                        }
                    }
                }
            }

            // Section 5: Settlement History
            item {
                ExpandableCardSection(
                    title = "Payout Settlement History",
                    icon = Icons.Default.History,
                    isExpanded = isSettlementsExpanded,
                    onToggle = { isSettlementsExpanded = !isSettlementsExpanded }
                ) {
                    if (settlements.isEmpty()) {
                        Text(
                            text = "No payout history available yet.",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            settlements.forEach { settlement ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(
                                            MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.2f),
                                            shape = RoundedCornerShape(8.dp)
                                        )
                                        .padding(8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(
                                            text = settlement.date,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                            color = MaterialTheme.colorScheme.onSurface
                                        )
                                        Text(
                                            text = "Ref: ${settlement.referenceNumber}",
                                            fontSize = 10.sp,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = "₹${String.format("%.2f", settlement.amount)}",
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                            color = QuickPrimary
                                        )
                                        Box(
                                            modifier = Modifier
                                                .background(
                                                    StatusCompleted.copy(alpha = 0.12f),
                                                    shape = RoundedCornerShape(4.dp)
                                                )
                                                .padding(horizontal = 6.dp, vertical = 2.dp)
                                        ) {
                                            Text(
                                                text = settlement.status,
                                                fontSize = 9.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = StatusCompleted
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Other Preferences
            item {
                Text(
                    text = "Preferences & Help",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(vertical = 4.dp)
                )
            }

            // Help Items
            item {
                HelpItemRow("Help & Support Center", Icons.Default.HelpCenter) {}
            }
            item {
                HelpItemRow("Dealshub Privacy Policy", Icons.Default.PrivacyTip) {}
            }
            item {
                HelpItemRow("Logout of Session", Icons.Default.Logout, color = StatusCancelled) {
                    showLogoutConfirm = true
                }
            }
        }
    }

    if (showEditProfileDialog && storeProfile != null) {
        EditProfileDialog(
            profile = storeProfile!!,
            onDismiss = { showEditProfileDialog = false },
            onSave = { shopName, owner, phone, email, gst, bank, acc, ifsc, addr, timings ->
                viewModel.updateProfile(shopName, owner, phone, email, gst, bank, acc, ifsc, addr, timings)
                showEditProfileDialog = false
            }
        )
    }

    if (showLogoutConfirm) {
        AlertDialog(
            onDismissRequest = { showLogoutConfirm = false },
            title = { Text("Logout", fontWeight = FontWeight.Bold) },
            text = { Text("Are you sure you want to log out of the Dealshub Quicks Merchant app?") },
            confirmButton = {
                Button(
                    onClick = {
                        showLogoutConfirm = false
                        onLogout()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = StatusCancelled)
                ) {
                    Text("Logout")
                }
            },
            dismissButton = {
                TextButton(onClick = { showLogoutConfirm = false }) {
                    Text("Cancel", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        )
    }
}

@Composable
fun ExpandableCardSection(
    title: String,
    icon: ImageVector,
    isExpanded: Boolean,
    onToggle: () -> Unit,
    content: @Composable () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(12.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onToggle() },
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(imageVector = icon, contentDescription = null, tint = QuickPrimary, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(text = title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                }
                Icon(
                    imageVector = if (isExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            AnimatedVisibility(
                visible = isExpanded,
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut()
            ) {
                Column(modifier = Modifier.padding(top = 12.dp)) {
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f))
                    Spacer(modifier = Modifier.height(12.dp))
                    content()
                }
            }
        }
    }
}

@Composable
fun AccountDetailRow(label: String, value: String, tint: Color = MaterialTheme.colorScheme.onSurface) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = tint)
    }
}

@Composable
fun HelpItemRow(
    title: String,
    icon: ImageVector,
    color: Color = MaterialTheme.colorScheme.onSurface,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() },
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(10.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.5.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(imageVector = icon, contentDescription = null, tint = color, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(10.dp))
                Text(text = title, fontSize = 13.sp, color = color, fontWeight = FontWeight.Medium)
            }
            Icon(imageVector = Icons.Default.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EditProfileDialog(
    profile: StoreProfileEntity,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String, String, String, String, String, String, String) -> Unit
) {
    var shopName by remember { mutableStateOf(profile.shopName) }
    var ownerName by remember { mutableStateOf(profile.ownerName) }
    var phone by remember { mutableStateOf(profile.phone) }
    var email by remember { mutableStateOf(profile.email) }
    var gstNumber by remember { mutableStateOf(profile.gstNumber) }
    var bankName by remember { mutableStateOf(profile.bankName) }
    var bankAccountNumber by remember { mutableStateOf(profile.bankAccountNumber) }
    var ifscCode by remember { mutableStateOf(profile.ifscCode) }
    var address by remember { mutableStateOf(profile.address) }
    var timings by remember { mutableStateOf(profile.timings) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Edit Store Details", fontWeight = FontWeight.Bold) },
        text = {
            LazyColumn(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    OutlinedTextField(value = shopName, onValueChange = { shopName = it }, label = { Text("Shop Name") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = ownerName, onValueChange = { ownerName = it }, label = { Text("Owner Name") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Contact Phone") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email Address") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = gstNumber, onValueChange = { gstNumber = it }, label = { Text("GSTIN Number") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = bankName, onValueChange = { bankName = it }, label = { Text("Bank Name") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = bankAccountNumber, onValueChange = { bankAccountNumber = it }, label = { Text("Bank Account No") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = ifscCode, onValueChange = { ifscCode = it }, label = { Text("Bank IFSC Code") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = timings, onValueChange = { timings = it }, label = { Text("Operational Timings") }, modifier = Modifier.fillMaxWidth())
                }
                item {
                    OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Store Full Address") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (shopName.isNotEmpty() && ownerName.isNotEmpty() && phone.isNotEmpty()) {
                        onSave(shopName, ownerName, phone, email, gstNumber, bankName, bankAccountNumber, ifscCode, address, timings)
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary)
            ) {
                Text("Save Store Settings")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    )
}
