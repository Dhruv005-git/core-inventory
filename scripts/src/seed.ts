import {
  db,
  usersTable,
  productsTable,
  warehousesTable,
  locationsTable,
  stockTable,
  receiptsTable,
  deliveriesTable,
  transfersTable,
  adjustmentsTable,
  stockMovesTable,
} from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Clear existing data
  await db.delete(stockMovesTable);
  await db.delete(adjustmentsTable);
  await db.delete(transfersTable);
  await db.delete(deliveriesTable);
  await db.delete(receiptsTable);
  await db.delete(stockTable);
  await db.delete(locationsTable);
  await db.delete(warehousesTable);
  await db.delete(productsTable);
  await db.delete(usersTable);

  // Create admin user
  const passwordHash = await bcrypt.hash("Admin@123", 10);
  const [adminUser] = await db.insert(usersTable).values({
    loginId: "admin1",
    email: "admin@coreinventory.com",
    name: "Admin User",
    passwordHash,
  }).returning();
  console.log("Created user:", adminUser.loginId);

  // Create warehouses
  const [wh1, wh2] = await db.insert(warehousesTable).values([
    { name: "Main Warehouse", address: "123 Industrial Ave, Chicago, IL 60601" },
    { name: "Secondary Depot", address: "456 Logistics Blvd, Houston, TX 77001" },
  ]).returning();
  console.log("Created warehouses");

  // Create locations
  const [loc1, loc2, loc3, loc4, loc5, loc6] = await db.insert(locationsTable).values([
    { warehouseId: wh1.id, name: "Rack A-01", type: "rack" },
    { warehouseId: wh1.id, name: "Rack B-02", type: "rack" },
    { warehouseId: wh1.id, name: "Shelf C-03", type: "shelf" },
    { warehouseId: wh1.id, name: "Dispatch Bay 1", type: "dispatch" },
    { warehouseId: wh2.id, name: "Rack D-01", type: "rack" },
    { warehouseId: wh2.id, name: "Production Zone 1", type: "production" },
  ]).returning();
  console.log("Created locations");

  // Create products
  const products = await db.insert(productsTable).values([
    { name: "Steel Rod 10mm", sku: "STL-ROD-10", category: "Raw Materials", unitOfMeasure: "pcs", description: "10mm diameter steel rod, 6m length", lowStockThreshold: 20 },
    { name: "Aluminum Sheet 2mm", sku: "ALM-SHT-2", category: "Raw Materials", unitOfMeasure: "sheets", description: "2mm aluminum sheet 1200x2400mm", lowStockThreshold: 15 },
    { name: "Office Chair Executive", sku: "FRN-CHR-EX", category: "Furniture", unitOfMeasure: "pcs", description: "Ergonomic executive office chair", lowStockThreshold: 5 },
    { name: "Warehouse Pallet", sku: "PKG-PLT-01", category: "Packaging", unitOfMeasure: "pcs", description: "Standard wooden pallet 1200x1000mm", lowStockThreshold: 30 },
    { name: "Safety Gloves L", sku: "SAF-GLV-L", category: "Safety Equipment", unitOfMeasure: "pairs", description: "Heavy duty safety gloves size L", lowStockThreshold: 25 },
    { name: "Bolt M12x50", sku: "HRD-BLT-M12", category: "Hardware", unitOfMeasure: "pcs", description: "M12x50mm hex bolt grade 8.8", lowStockThreshold: 100 },
    { name: "Copper Wire 2.5mm", sku: "ELC-WR-25", category: "Electrical", unitOfMeasure: "meters", description: "2.5mm copper wire, 100m roll", lowStockThreshold: 10 },
    { name: "Industrial Pump Model X", sku: "MEC-PMP-X1", category: "Machinery", unitOfMeasure: "units", description: "High-pressure industrial centrifugal pump", lowStockThreshold: 3 },
    { name: "Cardboard Box Medium", sku: "PKG-BOX-M", category: "Packaging", unitOfMeasure: "pcs", description: "Medium shipping box 400x300x300mm", lowStockThreshold: 50 },
    { name: "PVC Pipe 50mm", sku: "PLM-PVC-50", category: "Plumbing", unitOfMeasure: "meters", description: "50mm PVC pressure pipe per meter", lowStockThreshold: 20 },
  ]).returning();
  console.log("Created products:", products.length);

  // Add initial stock
  const stockData = [
    { productId: products[0].id, locationId: loc1.id, quantity: "150" },
    { productId: products[1].id, locationId: loc1.id, quantity: "80" },
    { productId: products[2].id, locationId: loc2.id, quantity: "4" },
    { productId: products[3].id, locationId: loc2.id, quantity: "200" },
    { productId: products[4].id, locationId: loc3.id, quantity: "18" },
    { productId: products[5].id, locationId: loc1.id, quantity: "500" },
    { productId: products[6].id, locationId: loc3.id, quantity: "7" },
    { productId: products[7].id, locationId: loc5.id, quantity: "2" },
    { productId: products[8].id, locationId: loc4.id, quantity: "35" },
    { productId: products[9].id, locationId: loc5.id, quantity: "12" },
    // Low stock items
    { productId: products[2].id, locationId: loc5.id, quantity: "3" },
    { productId: products[7].id, locationId: loc6.id, quantity: "1" },
  ];
  await db.insert(stockTable).values(stockData);
  console.log("Created stock records");

  // Create receipts
  const [receipt1, receipt2, receipt3] = await db.insert(receiptsTable).values([
    {
      reference: "REC-240001",
      supplier: "Steel Suppliers Inc.",
      destinationLocationId: loc1.id,
      status: "done",
      items: [{ productId: products[0].id, quantity: 100 }, { productId: products[5].id, quantity: 500 }],
      notes: "Quarterly restock of steel rods and bolts",
    },
    {
      reference: "REC-240002",
      supplier: "Packaging Co. Ltd",
      destinationLocationId: loc4.id,
      status: "waiting",
      items: [{ productId: products[8].id, quantity: 200 }],
      notes: "Rush order for Q4 shipments",
    },
    {
      reference: "REC-240003",
      supplier: "Industrial Suppliers Group",
      destinationLocationId: loc5.id,
      status: "draft",
      items: [{ productId: products[7].id, quantity: 5 }, { productId: products[6].id, quantity: 50 }],
      notes: "Machinery and electrical parts",
    },
  ]).returning();
  console.log("Created receipts");

  // Create deliveries
  const [del1, del2] = await db.insert(deliveriesTable).values([
    {
      reference: "DEL-240001",
      customer: "BuildCorp LLC",
      sourceLocationId: loc1.id,
      status: "done",
      items: [{ productId: products[0].id, quantity: 50 }],
      notes: "Construction project delivery",
    },
    {
      reference: "DEL-240002",
      customer: "Acme Manufacturing",
      sourceLocationId: loc2.id,
      status: "ready",
      items: [{ productId: products[2].id, quantity: 2 }, { productId: products[3].id, quantity: 10 }],
      notes: "Office furniture and pallet supply",
    },
  ]).returning();
  console.log("Created deliveries");

  // Create transfers
  await db.insert(transfersTable).values([
    {
      reference: "TRF-240001",
      fromLocationId: loc1.id,
      toLocationId: loc5.id,
      status: "done",
      items: [{ productId: products[5].id, quantity: 100 }],
      notes: "Balance stock between warehouses",
    },
    {
      reference: "TRF-240002",
      fromLocationId: loc2.id,
      toLocationId: loc6.id,
      status: "draft",
      items: [{ productId: products[2].id, quantity: 1 }],
      notes: "Chair for production zone",
    },
  ]).returning();
  console.log("Created transfers");

  // Create adjustments
  await db.insert(adjustmentsTable).values([
    {
      reference: "ADJ-240001",
      productId: products[4].id,
      locationId: loc3.id,
      previousQuantity: "20",
      newQuantity: "18",
      difference: "-2",
      reason: "Damaged goods during inspection",
    },
  ]).returning();
  console.log("Created adjustments");

  // Create stock moves
  await db.insert(stockMovesTable).values([
    {
      productId: products[0].id,
      toLocationId: loc1.id,
      quantity: "100",
      operationType: "receipt",
      referenceId: receipt1.id,
      reference: "REC-240001",
    },
    {
      productId: products[5].id,
      toLocationId: loc1.id,
      quantity: "500",
      operationType: "receipt",
      referenceId: receipt1.id,
      reference: "REC-240001",
    },
    {
      productId: products[0].id,
      fromLocationId: loc1.id,
      quantity: "50",
      operationType: "delivery",
      referenceId: del1.id,
      reference: "DEL-240001",
    },
    {
      productId: products[5].id,
      fromLocationId: loc1.id,
      toLocationId: loc5.id,
      quantity: "100",
      operationType: "transfer",
      reference: "TRF-240001",
    },
    {
      productId: products[4].id,
      fromLocationId: loc3.id,
      quantity: "2",
      operationType: "adjustment",
      reference: "ADJ-240001",
    },
  ]);
  console.log("Created stock moves");

  console.log("\n=== SEED COMPLETE ===");
  console.log("Login credentials:");
  console.log("  Login ID: admin1");
  console.log("  Password: Admin@123");

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
