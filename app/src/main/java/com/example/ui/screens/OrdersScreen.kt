package com.example.ui.screens

import androidx.compose.animation.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.OrderEntity
import com.example.ui.theme.*
import com.example.ui.viewmodel.MerchantViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersScreen(
    viewModel: MerchantViewModel,
    modifier: Modifier = Modifier
) {
    val orders by viewModel.allOrders.collectAsState()
    
    // UI Local Filters
    val statusFilters = listOf("All", "New", "Preparing", "Ready for Pickup", "Completed", "Cancelled")
    var activeFilter by remember { mutableStateOf("All") }
    
    // Selection state for details dialog
    var selectedOrderForDetails by remember { mutableStateOf<OrderEntity?>(null) }

    val filteredOrders = remember(orders, activeFilter) {
        if (activeFilter == "All") orders else orders.filter { 
            if (activeFilter == "Preparing") {
                it.status in listOf("Accepted", "Preparing")
            } else {
                it.status.equals(activeFilter, ignoreCase = true)
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Fulfill Orders", fontWeight = FontWeight.Bold) },
                actions = {
                    TextButton(
                        onClick = { viewModel.refreshOrdersFromSupabase() },
                        colors = ButtonDefaults.textButtonColors(contentColor = QuickPrimary),
                        modifier = Modifier.testTag("sync_orders_btn")
                    ) {
                        Icon(imageVector = Icons.Default.Sync, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Sync")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
            )
        },
        modifier = modifier
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .padding(paddingValues)
        ) {
            // Horizontal scrollable chips for filters
            LazyRow(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp, horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                items(statusFilters) { filter ->
                    val isSelected = activeFilter == filter
                    val count = when (filter) {
                        "All" -> orders.size
                        "Preparing" -> orders.count { it.status in listOf("Accepted", "Preparing") }
                        else -> orders.count { it.status.equals(filter, ignoreCase = true) }
                    }
                    
                    FilterChip(
                        selected = isSelected,
                        onClick = { activeFilter = filter },
                        label = {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(filter)
                                if (count > 0) {
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Box(
                                        modifier = Modifier
                                            .background(
                                                color = if (isSelected) MaterialTheme.colorScheme.onPrimary else QuickPrimary.copy(alpha = 0.15f),
                                                shape = CircleShape
                                            )
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    ) {
                                        Text(
                                            text = "$count",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isSelected) QuickPrimary else QuickSecondary
                                        )
                                    }
                                }
                            }
                        },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = QuickPrimary,
                            selectedLabelColor = Color.White
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = isSelected,
                            selectedBorderColor = QuickPrimary,
                            borderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.3f)
                        )
                    )
                }
            }

            // Order List
            if (filteredOrders.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .padding(32.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.Inbox,
                            contentDescription = "Empty",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.4f),
                            modifier = Modifier.size(64.dp)
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "No orders in this section",
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            fontSize = 16.sp
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Toggle filters or simulate a new quick-commerce order to begin preparation.",
                            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                            fontSize = 13.sp,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 16.dp)
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = { viewModel.refreshOrdersFromSupabase() },
                            colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary),
                            modifier = Modifier.testTag("sync_orders_empty_btn")
                        ) {
                            Icon(imageVector = Icons.Default.Sync, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Sync Orders from Supabase")
                        }
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(bottom = 24.dp)
                ) {
                    items(filteredOrders, key = { it.orderId }) { order ->
                        OrderCardItem(
                            order = order,
                            onViewDetails = { selectedOrderForDetails = order },
                            onAccept = { viewModel.acceptOrder(order.orderId) },
                            onReject = { viewModel.cancelOrder(order.orderId) },
                            onStartPrepare = { viewModel.startPreparingOrder(order.orderId) },
                            onMarkReady = { viewModel.markReadyForPickup(order.orderId) },
                            onMarkPickedUp = { viewModel.markPickedUp(order.orderId) },
                            onMarkDelivered = { viewModel.markDelivered(order.orderId) }
                        )
                    }
                }
            }
        }
    }

    if (selectedOrderForDetails != null) {
        OrderDetailsDialog(
            order = selectedOrderForDetails!!,
            onDismiss = { selectedOrderForDetails = null },
            onAccept = { viewModel.acceptOrder(it); selectedOrderForDetails = null },
            onReject = { viewModel.cancelOrder(it); selectedOrderForDetails = null },
            onStartPrepare = { viewModel.startPreparingOrder(it); selectedOrderForDetails = null },
            onMarkReady = { viewModel.markReadyForPickup(it); selectedOrderForDetails = null },
            onMarkPickedUp = { viewModel.markPickedUp(it); selectedOrderForDetails = null },
            onMarkDelivered = { viewModel.markDelivered(it); selectedOrderForDetails = null }
        )
    }
}

@Composable
fun OrderCardItem(
    order: OrderEntity,
    onViewDetails: () -> Unit,
    onAccept: () -> Unit,
    onReject: () -> Unit,
    onStartPrepare: () -> Unit,
    onMarkReady: () -> Unit,
    onMarkPickedUp: () -> Unit,
    onMarkDelivered: () -> Unit
) {
    val statusColor = when (order.status) {
        "New" -> StatusNew
        "Accepted" -> StatusAccepted
        "Preparing" -> StatusPreparing
        "Ready for Pickup" -> StatusPickupReady
        "Completed", "Delivered" -> StatusCompleted
        else -> StatusCancelled
    }

    val relativeTime = remember(order.createdAt) {
        val diff = System.currentTimeMillis() - order.createdAt
        val mins = (diff / 60000).toInt()
        if (mins <= 1) "Just now" else "$mins mins ago"
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onViewDetails() },
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header: ID & Status & Time
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "ID: ${order.orderId}",
                        fontWeight = FontWeight.Bold,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Box(
                        modifier = Modifier
                            .background(statusColor.copy(alpha = 0.12f), shape = RoundedCornerShape(8.dp))
                            .padding(horizontal = 8.dp, vertical = 4.dp)
                    ) {
                        Text(
                            text = order.status,
                            color = statusColor,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
                Text(
                    text = relativeTime,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Spacer(modifier = Modifier.height(10.dp))
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f))
            Spacer(modifier = Modifier.height(10.dp))

            // Customer Name & Address
            Row(verticalAlignment = Alignment.Top) {
                Icon(
                    imageVector = Icons.Default.Person,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Column {
                    Text(
                        text = order.customerName,
                        fontWeight = FontWeight.Medium,
                        fontSize = 14.sp,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = order.customerAddress,
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Items Preview
            Row(verticalAlignment = Alignment.Top) {
                Icon(
                    imageVector = Icons.Default.ShoppingCart,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = order.itemsJson,
                    fontSize = 13.sp,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("CUSTOMER PAYABLE", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(
                        text = "₹${String.format("%.2f", order.payableAmount)}",
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = QuickPrimary
                    )
                }

                // CTA Buttons depending on status
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    when (order.status) {
                        "New" -> {
                            OutlinedButton(
                                onClick = onReject,
                                border = BorderStroke(1.dp, StatusCancelled),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusCancelled),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Reject", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                            Button(
                                onClick = onAccept,
                                colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Accept", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        "Accepted" -> {
                            Button(
                                onClick = onStartPrepare,
                                colors = ButtonDefaults.buttonColors(containerColor = StatusPreparing),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Start Preparing", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        "Preparing" -> {
                            Button(
                                onClick = onMarkReady,
                                colors = ButtonDefaults.buttonColors(containerColor = StatusPickupReady),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Mark Ready for Pickup", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        "Ready for Pickup" -> {
                            Button(
                                onClick = onMarkPickedUp,
                                colors = ButtonDefaults.buttonColors(containerColor = QuickSecondary),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Handover to Rider", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        "Picked Up" -> {
                            Button(
                                onClick = onMarkDelivered,
                                colors = ButtonDefaults.buttonColors(containerColor = StatusCompleted),
                                modifier = Modifier.height(36.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp)
                            ) {
                                Text("Mark Delivered", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderDetailsDialog(
    order: OrderEntity,
    onDismiss: () -> Unit,
    onAccept: (String) -> Unit,
    onReject: (String) -> Unit,
    onStartPrepare: (String) -> Unit,
    onMarkReady: (String) -> Unit,
    onMarkPickedUp: (String) -> Unit,
    onMarkDelivered: (String) -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = "Order Details", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                IconButton(onClick = onDismiss) {
                    Icon(imageVector = Icons.Default.Close, contentDescription = "Close")
                }
            }
        },
        text = {
            LazyColumn(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Header Details
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text("ORDER ID", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(order.orderId, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("STATUS", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                order.status.uppercase(),
                                fontWeight = FontWeight.Bold,
                                color = when (order.status) {
                                    "New" -> StatusNew
                                    "Accepted" -> StatusAccepted
                                    "Preparing" -> StatusPreparing
                                    "Ready for Pickup" -> StatusPickupReady
                                    "Completed", "Delivered" -> StatusCompleted
                                    else -> StatusCancelled
                                }
                            )
                        }
                    }
                }

                // Customer Info
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f)),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text("CUSTOMER DETAILS", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = QuickPrimary)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(order.customerName, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(order.customerPhone, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(order.customerAddress, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }

                // Items list
                item {
                    Column {
                        Text("ORDERED PRODUCTS", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = QuickSecondary)
                        Spacer(modifier = Modifier.height(6.dp))
                        order.itemsJson.split(", ").forEach { item ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(item, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface)
                            }
                        }
                    }
                }

                // Logistics Rider Info
                if (order.riderName != null) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = StatusPickupReady.copy(alpha = 0.08f)),
                            border = BorderStroke(1.dp, StatusPickupReady.copy(alpha = 0.3f)),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.DirectionsBike,
                                    contentDescription = null,
                                    tint = StatusPickupReady,
                                    modifier = Modifier.size(24.dp)
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Column {
                                    Text("SE XPRESS LOGISTICS", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = StatusPickupReady)
                                    Text(order.riderName ?: "", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    Text(order.riderPhone ?: "", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }

                // Invoice Breakdown (Pricing Rule)
                item {
                    Column {
                        Text("TAX INVOICE (AUTO-CALCULATED)", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = QuickSecondary)
                        Spacer(modifier = Modifier.height(6.dp))
                        
                        InvoiceItemRow("Store Item Subtotal", "₹${String.format("%.2f", order.totalAmount)}")
                        InvoiceItemRow("CGST + SGST Estimate", "₹${String.format("%.2f", order.gstAmount)}")
                        InvoiceItemRow("SE Xpress Delivery Fee", "₹${String.format("%.2f", order.deliveryCharges)}")
                        InvoiceItemRow("Dealshub Platform charges", "₹${String.format("%.2f", order.platformCharges)}")
                        
                        Spacer(modifier = Modifier.height(4.dp))
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        Spacer(modifier = Modifier.height(4.dp))
                        
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Customer Payable", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(
                                "₹${String.format("%.2f", order.payableAmount)}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 16.sp,
                                color = QuickPrimary
                            )
                        }
                    }
                }

                // Order Timeline
                item {
                    Column {
                        Text("ORDER TIMELINE", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = QuickSecondary)
                        Spacer(modifier = Modifier.height(8.dp))
                        order.timelineJson.split("|").forEach { event ->
                            val parts = event.split(": ")
                            if (parts.size >= 2) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 2.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(6.dp)
                                            .background(QuickPrimary, shape = CircleShape)
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = parts[0],
                                        fontWeight = FontWeight.Medium,
                                        fontSize = 12.sp,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Text(
                                        text = parts.subList(1, parts.size).joinToString(": "),
                                        fontSize = 12.sp,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                when (order.status) {
                    "New" -> {
                        TextButton(onClick = { onReject(order.orderId) }) {
                            Text("Reject", color = StatusCancelled)
                        }
                        Button(
                            onClick = { onAccept(order.orderId) },
                            colors = ButtonDefaults.buttonColors(containerColor = QuickPrimary)
                        ) {
                            Text("Accept Order")
                        }
                    }
                    "Accepted" -> {
                        Button(
                            onClick = { onStartPrepare(order.orderId) },
                            colors = ButtonDefaults.buttonColors(containerColor = StatusPreparing)
                        ) {
                            Text("Start Preparing")
                        }
                    }
                    "Preparing" -> {
                        Button(
                            onClick = { onMarkReady(order.orderId) },
                            colors = ButtonDefaults.buttonColors(containerColor = StatusPickupReady)
                        ) {
                            Text("Mark Ready")
                        }
                    }
                    "Ready for Pickup" -> {
                        Button(
                            onClick = { onMarkPickedUp(order.orderId) },
                            colors = ButtonDefaults.buttonColors(containerColor = QuickSecondary)
                        ) {
                            Text("Handover")
                        }
                    }
                    "Picked Up" -> {
                        Button(
                            onClick = { onMarkDelivered(order.orderId) },
                            colors = ButtonDefaults.buttonColors(containerColor = StatusCompleted)
                        ) {
                            Text("Deliver")
                        }
                    }
                }
            }
        }
    )
}

@Composable
fun InvoiceItemRow(label: String, value: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Medium)
    }
}
