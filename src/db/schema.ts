import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  company: text("company").default(""),
  gstin: text("gstin").default(""),
  phone: text("phone").default(""),
  currency: text("currency").default("INR"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  invoiceNumber: text("invoice_number").notNull(),
  vendorName: text("vendor_name").notNull(),
  vendorEmail: text("vendor_email").default(""),
  gstin: text("gstin").default(""),
  invoiceDate: text("invoice_date").notNull(),
  dueDate: text("due_date").notNull(),
  subtotal: integer("subtotal").notNull().default(0), // paise
  cgst: integer("cgst").notNull().default(0),
  sgst: integer("sgst").notNull().default(0),
  igst: integer("igst").notNull().default(0),
  gstAmount: integer("gst_amount").notNull().default(0),
  totalAmount: integer("total_amount").notNull().default(0),
  category: text("category").notNull().default("Other Expenses"),
  paymentStatus: text("payment_status").notNull().default("unpaid"), // paid | unpaid | overdue
  fileName: text("file_name").default(""),
  fileType: text("file_type").default(""),
  fileSize: integer("file_size").default(0),
  notes: text("notes").default(""),
  confidence: integer("confidence").default(96),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  category: text("category").notNull(),
  amount: integer("amount").notNull().default(0),
  transactionDate: text("transaction_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  reportType: text("report_type").notNull(),
  period: text("period").notNull(),
  format: text("format").notNull().default("CSV"),
  summary: jsonb("summary").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
