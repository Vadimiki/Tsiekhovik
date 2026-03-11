import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// NOTE: The "session" table is managed by connect-pg-simple library (server/auth.ts)
// and is excluded from Drizzle migrations via tablesFilter: ["!session"] in drizzle.config.ts
// DO NOT add sessionTable definition here to avoid conflicts with connect-pg-simple

// Categories table - Hierarchical structure for machinery categories
export const categoriesTable = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  parentId: varchar("parent_id"), // null for root categories
  sortOrder: integer("sort_order").notNull().default(0), // For custom ordering
  isHidden: boolean("is_hidden").notNull().default(false), // Admin can hide categories from public view
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCategorySchema = createInsertSchema(categoriesTable)
  .omit({
    id: true,
    createdAt: true,
  })
  .extend({
    slug: z.string().optional(), // Auto-generated from name if not provided
    sortOrder: z.number().optional(), // Defaults to 0 if not provided
  });

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categoriesTable.$inferSelect;

// Legacy categories array - for backward compatibility during migration
export const legacyCategories = [
  "СТАНКИ ДЛЯ ПРОИЗВОДСТВА МЕБЕЛИ",
  "СТАНКИ ДЛЯ ЛЕСОПИЛЕНИЯ И ОБРАБОТКИ БРЕВНА",
  "ДЕРЕВООБРАБАТЫВАЮЩИЕ СТАНКИ",
  "СТАНКИ ДЛЯ МЕТАЛЛООБРАБОТКИ",
  "ОБОРУДОВАНИЕ ДЛЯ ПРОИЗВОДСТВА БАГЕТА И РАМОЧНЫХ ФАСАДОВ",
  "ЛАЗЕРНЫЕ СТАНКИ",
  "ЛЕНТОЧНО-ПИЛЬНЫЕ СТАНКИ ДЛЯ МЯСА И РЫБЫ",
  "НАШЕ ПРОИЗВОДСТВО",
  "ПОКРАСОЧНЫЕ КАМЕРЫ",
  "СТАНКИ ПО КАМНЮ С ЧПУ",
  "СТАНКИ ДЛЯ ПЛАЗМЕННОЙ РЕЗКИ С ЧПУ",
  "СТАНКИ ДЛЯ ПРОИЗВОДСТВА СТУЛЬЕВ И СТОЛОВ",
  "СТАНКИ С ЧПУ ДЛЯ ОБРАБОТКИ КАРТОНА, КОЖИ, ТКАНЕВЫХ МАТЕРИАЛОВ, ПОРОЛОНА И ВСПЕНЕННОГО ПВХ",
  "ЛАЗЕРНЫЕ МАРКИРОВЩИКИ",
  "ПЫЛЕУЛАВЛИВАЮЩИЕ АГРЕГАТЫ",
  "ВИЛОЧНЫЕ ПОГРУЗЧИКИ",
  "КОМПРЕССОРЫ, ОСУШИТЕЛИ, РЕСИВЕРЫ",
  "РЕЖУЩИЙ ИНСТРУМЕНТ И КОМПЛЕКТУЮЩИЕ",
  "ЗАПЧАСТИ И КОМПЛЕКТУЮЩИЕ",
  "СКИДКИ НА СТАНКИ",
  "СТАНКИ Б/У"
] as const;

// User roles
export const userRoles = ["admin", "editor", "viewer"] as const;
export type UserRole = typeof userRoles[number];

// Admin users
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").unique(), // Optional for backward compatibility with existing admin users
  phone: text("phone"), // Optional for backward compatibility
  role: text("role").notNull().default("viewer"),
  blocked: boolean("blocked").notNull().default(false),
  gdprConsent: boolean("gdpr_consent").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  blocked: true, // Only admins can set blocked status
}).extend({
  role: z.enum(userRoles).default("viewer"),
  email: z.string().email("Некорректный email"),
  phone: z.string().min(10, "Введите корректный номер телефона"),
  gdprConsent: z.boolean().refine((val) => val === true, {
    message: "Необходимо согласие на обработку персональных данных",
  }),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Machine type options for filtering
export const machineTypes = [
  "Токарный",
  "Фрезерный",
  "Лазерный",
  "Плазменный",
  "Ленточнопильный",
  "Форматно-раскроечный",
  "Кромкооблицовочный",
  "Сверлильно-присадочный",
  "Шлифовальный",
  "Обрабатывающий центр с ЧПУ",
  "Компрессор",
  "Погрузчик",
  "Другое"
] as const;

// Material options for filtering
export const materials = [
  "Дерево",
  "Металл",
  "Пластик",
  "Кожа",
  "Ткань",
  "Картон",
  "Камень",
  "Мясо/Рыба",
  "Универсальный"
] as const;

// Purpose options for filtering
export const purposes = [
  "Хобби",
  "Малый бизнес",
  "Промышленность"
] as const;

// Currency options for price display
export const currencies = ["RUB", "CNY", "USD"] as const;
export type Currency = typeof currencies[number];

// Currency symbols for display
export const currencySymbols: Record<Currency, string> = {
  RUB: "₽",
  CNY: "¥",
  USD: "$",
};

// Currency names for UI
export const currencyNames: Record<Currency, string> = {
  RUB: "Российский рубль",
  CNY: "Китайский юань",
  USD: "Американский доллар",
};

// Machinery/Equipment
export const machinery = pgTable("machinery", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(), // Legacy field - kept for backward compatibility
  categoryId: varchar("category_id"), // New hierarchical category reference
  description: text("description").notNull(),
  specifications: text("specifications").notNull(), // Plain text specs with line breaks
  rating: integer("rating").notNull().default(0), // 0-5 rating for comparison
  images: text("images").array().default(sql`'{}'`), // Array of up to 10 image URLs
  videoUrl: text("video_url"), // Video URL (YouTube, Vimeo, or direct URL)
  proposalUrl: text("proposal_url"), // Commercial proposal file path
  price: integer("price"), // Optional price
  currency: text("currency").default("RUB"), // Currency: RUB, CNY, USD
  // New filtering fields
  machineType: text("machine_type"), // Type of machine (токарный, фрезерный, etc)
  material: text("material"), // Material being processed (дерево, металл, etc)
  power: text("power"), // Power specification (e.g., "5.5 кВт")
  dimensions: text("dimensions"), // Dimensions (e.g., "1200x800x1500 мм")
  purpose: text("purpose"), // Purpose (хобби, малый бизнес, промышленность)
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMachinerySchema = createInsertSchema(machinery).omit({
  id: true,
  createdAt: true,
}).extend({
  categoryId: z.string().min(1, "Категория обязательна"), // Make categoryId required
  images: z.array(z.string().url()).max(10).default([]),
  videoUrl: z.string().url().optional().or(z.literal('')),
  machineType: z.string().optional(),
  material: z.string().optional(),
  power: z.string().optional(),
  dimensions: z.string().optional(),
  purpose: z.string().optional(),
  currency: z.enum(currencies).default("RUB"),
});

export type InsertMachinery = z.infer<typeof insertMachinerySchema>;
export type Machinery = typeof machinery.$inferSelect;

// News articles
export const news = pgTable("news", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  publishedAt: timestamp("published_at").defaultNow(),
});

export const insertNewsSchema = createInsertSchema(news).omit({
  id: true,
  publishedAt: true,
});

export type InsertNews = z.infer<typeof insertNewsSchema>;
export type News = typeof news.$inferSelect;

// Invoice/Quote inquiries
export const inquiries = pgTable("inquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  machineryId: varchar("machinery_id").notNull(),
  machineryName: text("machinery_name").notNull(),
  companyName: text("company_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  inn: text("inn"), // Tax ID
  address: text("address"),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertInquirySchema = createInsertSchema(inquiries).omit({
  id: true,
  createdAt: true,
});

export type InsertInquiry = z.infer<typeof insertInquirySchema>;
export type Inquiry = typeof inquiries.$inferSelect;

// Chat messages for AI assistant
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;

// Forum topics
export const forumTopics = pgTable("forum_topics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  authorId: varchar("author_id").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertForumTopicSchema = createInsertSchema(forumTopics).omit({
  id: true,
  createdAt: true,
  isDeleted: true,
  authorId: true, // Set by backend from req.user
});

export type InsertForumTopic = z.infer<typeof insertForumTopicSchema>;
export type ForumTopic = typeof forumTopics.$inferSelect;

// Forum posts (replies to topics)
export const forumPosts = pgTable("forum_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  topicId: varchar("topic_id").notNull(),
  authorId: varchar("author_id").notNull(),
  content: text("content").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertForumPostSchema = createInsertSchema(forumPosts).omit({
  id: true,
  createdAt: true,
  isDeleted: true,
  authorId: true, // Set by backend from req.user
  topicId: true, // Set by backend from route params
});

export type InsertForumPost = z.infer<typeof insertForumPostSchema>;
export type ForumPost = typeof forumPosts.$inferSelect;

// Reviews for machinery
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  machineryId: varchar("machinery_id").notNull(),
  userId: varchar("user_id").notNull(),
  rating: integer("rating").notNull(), // 1-5 rating
  comment: text("comment").notNull(),
  approved: boolean("approved").notNull().default(false), // Requires moderation
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  approved: true, // Set by admin during moderation
  userId: true, // Set by backend from req.user
  machineryId: true, // Set by backend from req.params
}).extend({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5, "Отзыв должен содержать минимум 5 символов"),
});

export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

// Push notification subscriptions
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"), // Optional - can be null for anonymous subscriptions
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions).omit({
  id: true,
  createdAt: true,
  userId: true, // Set by backend if user is authenticated
});

export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;

// Cart items - Shopping cart for registered users
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // References users table
  machineryId: varchar("machinery_id").notNull(), // References machinery table
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
  userId: true, // Set by backend from req.user
});

export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type CartItem = typeof cartItems.$inferSelect;

// Listings - classifieds board for used machinery (б/у станки)
export const listings = pgTable("listings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  price: integer("price"),
  currency: text("currency").default("RUB"),
  images: text("images").array().default(sql`'{}'`),
  contactName: text("contact_name").notNull(),
  contactPhone: text("contact_phone").notNull(),
  contactEmail: text("contact_email"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  userId: true,
  status: true,
}).extend({
  price: z.coerce.number().int().positive().optional(),
  currency: z.enum(currencies).default("RUB"),
  images: z.array(z.string()).max(5).default([]),
  contactEmail: z.string().email().optional().or(z.literal("")),
});

export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listings.$inferSelect;

// Note: Session table is managed by connect-pg-simple middleware
// and should NOT be included in Drizzle schema to avoid migration conflicts
