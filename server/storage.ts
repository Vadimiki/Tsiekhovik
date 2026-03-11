import {
  type User,
  type InsertUser,
  type Machinery,
  type InsertMachinery,
  type News,
  type InsertNews,
  type Inquiry,
  type InsertInquiry,
  type ForumTopic,
  type InsertForumTopic,
  type ForumPost,
  type InsertForumPost,
  type Review,
  type InsertReview,
  type PushSubscription,
  type InsertPushSubscription,
  type Category,
  type InsertCategory,
  type CartItem,
  type InsertCartItem,
  type Listing,
  type InsertListing,
  machinery as machineryTable,
  news as newsTable,
  users as usersTable,
  inquiries as inquiriesTable,
  forumTopics as forumTopicsTable,
  forumPosts as forumPostsTable,
  reviews as reviewsTable,
  pushSubscriptions as pushSubscriptionsTable,
  categoriesTable,
  cartItems as cartItemsTable,
  listings as listingsTable,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, asc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Categories
  getAllCategories(): Promise<Category[]>;
  getCategoryById(id: string): Promise<Category | undefined>;
  getCategoriesByParentId(parentId: string | null): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<boolean>;
  toggleCategoryVisibility(id: string): Promise<Category | undefined>;
  getMachineryCountByCategory(categoryId: string): Promise<number>;
  getCategoryChildrenCount(categoryId: string): Promise<number>;
  isDescendantOf(categoryId: string, potentialAncestorId: string): Promise<boolean>;

  // Machinery
  getAllMachinery(): Promise<Machinery[]>;
  getMachineryById(id: string): Promise<Machinery | undefined>;
  getMachineryByCategory(category: string): Promise<Machinery[]>;
  getMachineryByCategoryId(categoryId: string): Promise<Machinery[]>;
  createMachinery(machinery: InsertMachinery): Promise<Machinery>;
  createCategoryWithId(id: string, category: InsertCategory): Promise<Category>;
  createMachineryWithId(id: string, machinery: InsertMachinery): Promise<Machinery>;
  updateMachinery(id: string, machinery: Partial<InsertMachinery>): Promise<Machinery | undefined>;
  deleteMachinery(id: string): Promise<boolean>;

  // News
  getAllNews(): Promise<News[]>;
  getNewsById(id: string): Promise<News | undefined>;
  createNews(news: InsertNews): Promise<News>;
  updateNews(id: string, news: Partial<InsertNews>): Promise<News | undefined>;
  deleteNews(id: string): Promise<boolean>;

  // Inquiries
  getAllInquiries(): Promise<Inquiry[]>;
  createInquiry(inquiry: InsertInquiry): Promise<Inquiry>;

  // Forum Topics
  getAllForumTopics(): Promise<ForumTopic[]>;
  getForumTopicById(id: string): Promise<ForumTopic | undefined>;
  createForumTopic(topic: InsertForumTopic & { authorId: string }): Promise<ForumTopic>;
  softDeleteForumTopic(id: string): Promise<boolean>;

  // Forum Posts
  getForumPostsByTopicId(topicId: string): Promise<ForumPost[]>;
  createForumPost(post: InsertForumPost & { authorId: string; topicId: string }): Promise<ForumPost>;
  softDeleteForumPost(id: string): Promise<boolean>;
  
  // User Management
  blockUser(userId: string): Promise<boolean>;
  unblockUser(userId: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;

  // Reviews
  getReviewsByMachineryId(machineryId: string): Promise<Review[]>;
  createReview(review: InsertReview & { machineryId: string; userId: string }): Promise<Review>;
  approveReview(id: string): Promise<boolean>;
  deleteReview(id: string): Promise<boolean>;
  getAllReviews(): Promise<Review[]>;

  // Push Subscriptions
  createPushSubscription(subscription: InsertPushSubscription & { userId?: string }): Promise<PushSubscription>;
  getAllPushSubscriptions(): Promise<PushSubscription[]>;
  deletePushSubscription(endpoint: string): Promise<boolean>;

  // Cart
  getCartItemsByUserId(userId: string): Promise<(CartItem & { machinery: Machinery })[]>;
  addCartItem(machineryId: string, userId: string): Promise<CartItem>;
  removeCartItem(id: string, userId: string): Promise<boolean>;
  clearCart(userId: string): Promise<boolean>;

  // Listings (classifieds board)
  createListing(listing: InsertListing & { userId: string }): Promise<Listing>;
  getApprovedListings(): Promise<Listing[]>;
  getListingById(id: string): Promise<Listing | undefined>;
  getUserListings(userId: string): Promise<Listing[]>;
  getAllListings(): Promise<Listing[]>;
  approveListing(id: string): Promise<boolean>;
  rejectListing(id: string): Promise<boolean>;
  deleteListing(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(usersTable).values(insertUser).returning();
    return user;
  }

  // Categories
  async getAllCategories(): Promise<Category[]> {
    const result = await db.select().from(categoriesTable).orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name));
    return result;
  }

  async getCategoryById(id: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
    return category || undefined;
  }

  async getCategoriesByParentId(parentId: string | null): Promise<Category[]> {
    const result = await db
      .select()
      .from(categoriesTable)
      .where(parentId === null ? eq(categoriesTable.parentId, sql`NULL`) : eq(categoriesTable.parentId, parentId))
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name));
    return result;
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    // Generate slug from name if not provided
    const slug = insertCategory.slug || this.generateSlug(insertCategory.name);
    const [category] = await db.insert(categoriesTable).values({
      ...insertCategory,
      slug,
    }).returning();
    return category;
  }

  private generateSlug(name: string): string {
    // Transliteration map for Russian to Latin
    const translitMap: { [key: string]: string } = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
      'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
      'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
      'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
    };

    return name
      .toLowerCase()
      .split('')
      .map(char => translitMap[char] || char)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 100) + '-' + Date.now().toString(36).slice(-4);
  }

  async updateCategory(id: string, updates: Partial<InsertCategory>): Promise<Category | undefined> {
    const [category] = await db
      .update(categoriesTable)
      .set(updates)
      .where(eq(categoriesTable.id, id))
      .returning();
    return category || undefined;
  }

  async deleteCategory(id: string): Promise<boolean> {
    const result = await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async toggleCategoryVisibility(id: string): Promise<Category | undefined> {
    const category = await this.getCategoryById(id);
    if (!category) {
      return undefined;
    }
    
    const [updatedCategory] = await db
      .update(categoriesTable)
      .set({ isHidden: !category.isHidden })
      .where(eq(categoriesTable.id, id))
      .returning();
    
    return updatedCategory || undefined;
  }

  async getMachineryCountByCategory(categoryId: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(machineryTable)
      .where(eq(machineryTable.categoryId, categoryId));
    return Number(result[0]?.count || 0);
  }

  async getCategoryChildrenCount(categoryId: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(categoriesTable)
      .where(eq(categoriesTable.parentId, categoryId));
    return Number(result[0]?.count || 0);
  }

  async isDescendantOf(categoryId: string, potentialAncestorId: string): Promise<boolean> {
    if (categoryId === potentialAncestorId) {
      return true;
    }
    
    const category = await this.getCategoryById(categoryId);
    if (!category || !category.parentId) {
      return false;
    }
    
    return this.isDescendantOf(category.parentId, potentialAncestorId);
  }

  // Machinery
  async getAllMachinery(): Promise<Machinery[]> {
    const result = await db.select().from(machineryTable).orderBy(desc(machineryTable.createdAt));
    return result;
  }

  async getMachineryById(id: string): Promise<Machinery | undefined> {
    const [machinery] = await db.select().from(machineryTable).where(eq(machineryTable.id, id));
    return machinery || undefined;
  }

  async getMachineryByCategory(category: string): Promise<Machinery[]> {
    const result = await db
      .select()
      .from(machineryTable)
      .where(eq(machineryTable.category, category))
      .orderBy(desc(machineryTable.rating));
    return result;
  }

  async getMachineryByCategoryId(categoryId: string): Promise<Machinery[]> {
    const result = await db
      .select()
      .from(machineryTable)
      .where(eq(machineryTable.categoryId, categoryId))
      .orderBy(desc(machineryTable.rating));
    return result;
  }

  async createMachinery(insertMachinery: InsertMachinery): Promise<Machinery> {
    const [machinery] = await db.insert(machineryTable).values(insertMachinery).returning();
    return machinery;
  }

  async createCategoryWithId(id: string, category: InsertCategory): Promise<Category> {
    const values = { ...category, id } as any;
    const [result] = await db.insert(categoriesTable).values(values).returning();
    return result;
  }

  async createMachineryWithId(id: string, machinery: InsertMachinery): Promise<Machinery> {
    const values = { ...machinery, id } as any;
    const [result] = await db.insert(machineryTable).values(values).returning();
    return result;
  }

  async updateMachinery(
    id: string,
    updates: Partial<InsertMachinery>
  ): Promise<Machinery | undefined> {
    const [machinery] = await db
      .update(machineryTable)
      .set(updates)
      .where(eq(machineryTable.id, id))
      .returning();
    return machinery || undefined;
  }

  async deleteMachinery(id: string): Promise<boolean> {
    const result = await db.delete(machineryTable).where(eq(machineryTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // News
  async getAllNews(): Promise<News[]> {
    const result = await db.select().from(newsTable).orderBy(desc(newsTable.publishedAt));
    return result;
  }

  async getNewsById(id: string): Promise<News | undefined> {
    const [news] = await db.select().from(newsTable).where(eq(newsTable.id, id));
    return news || undefined;
  }

  async createNews(insertNews: InsertNews): Promise<News> {
    const [news] = await db.insert(newsTable).values(insertNews).returning();
    return news;
  }

  async updateNews(
    id: string,
    updates: Partial<InsertNews>
  ): Promise<News | undefined> {
    const [news] = await db
      .update(newsTable)
      .set(updates)
      .where(eq(newsTable.id, id))
      .returning();
    return news || undefined;
  }

  async deleteNews(id: string): Promise<boolean> {
    const result = await db.delete(newsTable).where(eq(newsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Inquiries
  async getAllInquiries(): Promise<Inquiry[]> {
    const result = await db.select().from(inquiriesTable).orderBy(desc(inquiriesTable.createdAt));
    return result;
  }

  async createInquiry(insertInquiry: InsertInquiry): Promise<Inquiry> {
    const [inquiry] = await db.insert(inquiriesTable).values(insertInquiry).returning();
    return inquiry;
  }

  // Forum Topics
  async getAllForumTopics(): Promise<ForumTopic[]> {
    const result = await db
      .select()
      .from(forumTopicsTable)
      .where(eq(forumTopicsTable.isDeleted, false))
      .orderBy(desc(forumTopicsTable.createdAt));
    return result;
  }

  async getForumTopicById(id: string): Promise<ForumTopic | undefined> {
    const [topic] = await db
      .select()
      .from(forumTopicsTable)
      .where(and(eq(forumTopicsTable.id, id), eq(forumTopicsTable.isDeleted, false)));
    return topic || undefined;
  }

  async createForumTopic(insertTopic: InsertForumTopic & { authorId: string }): Promise<ForumTopic> {
    const [topic] = await db.insert(forumTopicsTable).values(insertTopic).returning();
    return topic;
  }

  async softDeleteForumTopic(id: string): Promise<boolean> {
    const result = await db
      .update(forumTopicsTable)
      .set({ isDeleted: true })
      .where(eq(forumTopicsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Forum Posts
  async getForumPostsByTopicId(topicId: string): Promise<ForumPost[]> {
    const result = await db
      .select()
      .from(forumPostsTable)
      .where(and(eq(forumPostsTable.topicId, topicId), eq(forumPostsTable.isDeleted, false)))
      .orderBy(forumPostsTable.createdAt);
    return result;
  }

  async createForumPost(insertPost: InsertForumPost & { authorId: string; topicId: string }): Promise<ForumPost> {
    const [post] = await db.insert(forumPostsTable).values(insertPost).returning();
    return post;
  }

  async softDeleteForumPost(id: string): Promise<boolean> {
    const result = await db
      .update(forumPostsTable)
      .set({ isDeleted: true })
      .where(eq(forumPostsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // User Management
  async blockUser(userId: string): Promise<boolean> {
    const result = await db
      .update(usersTable)
      .set({ blocked: true })
      .where(eq(usersTable.id, userId));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async unblockUser(userId: string): Promise<boolean> {
    const result = await db
      .update(usersTable)
      .set({ blocked: false })
      .where(eq(usersTable.id, userId));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getAllUsers(): Promise<User[]> {
    const result = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
    return result;
  }

  // Reviews
  async getReviewsByMachineryId(machineryId: string): Promise<Review[]> {
    const result = await db
      .select()
      .from(reviewsTable)
      .where(and(eq(reviewsTable.machineryId, machineryId), eq(reviewsTable.approved, true)))
      .orderBy(desc(reviewsTable.createdAt));
    return result;
  }

  async createReview(insertReview: InsertReview & { machineryId: string; userId: string }): Promise<Review> {
    const [review] = await db.insert(reviewsTable).values(insertReview).returning();
    return review;
  }

  async approveReview(id: string): Promise<boolean> {
    const [review] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id));
    if (!review) return false;

    const result = await db
      .update(reviewsTable)
      .set({ approved: true })
      .where(eq(reviewsTable.id, id));

    if (result.rowCount && result.rowCount > 0) {
      const approvedReviews = await db
        .select()
        .from(reviewsTable)
        .where(and(eq(reviewsTable.machineryId, review.machineryId), eq(reviewsTable.approved, true)));

      if (approvedReviews.length > 0) {
        const avg = approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length;
        const newRating = Math.round(avg);
        await db
          .update(machineryTable)
          .set({ rating: newRating })
          .where(eq(machineryTable.id, review.machineryId));
      }
    }

    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteReview(id: string): Promise<boolean> {
    const [review] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id));
    const result = await db.delete(reviewsTable).where(eq(reviewsTable.id, id));

    if (review && result.rowCount && result.rowCount > 0) {
      const approvedReviews = await db
        .select()
        .from(reviewsTable)
        .where(and(eq(reviewsTable.machineryId, review.machineryId), eq(reviewsTable.approved, true)));

      const newRating = approvedReviews.length > 0
        ? Math.round(approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length)
        : 0;

      await db
        .update(machineryTable)
        .set({ rating: newRating })
        .where(eq(machineryTable.id, review.machineryId));
    }

    return result.rowCount !== null && result.rowCount > 0;
  }

  async getAllReviews(): Promise<Review[]> {
    const result = await db.select().from(reviewsTable).orderBy(desc(reviewsTable.createdAt));
    return result;
  }

  // Push Subscriptions
  async createPushSubscription(insertSubscription: InsertPushSubscription & { userId?: string }): Promise<PushSubscription> {
    try {
      const [subscription] = await db
        .insert(pushSubscriptionsTable)
        .values(insertSubscription)
        .onConflictDoUpdate({
          target: pushSubscriptionsTable.endpoint,
          set: {
            p256dh: insertSubscription.p256dh,
            auth: insertSubscription.auth,
            userId: insertSubscription.userId,
          },
        })
        .returning();
      return subscription;
    } catch (error) {
      console.error('Error creating push subscription:', error);
      throw error;
    }
  }

  async getAllPushSubscriptions(): Promise<PushSubscription[]> {
    const result = await db.select().from(pushSubscriptionsTable);
    return result;
  }

  async deletePushSubscription(endpoint: string): Promise<boolean> {
    const result = await db
      .delete(pushSubscriptionsTable)
      .where(eq(pushSubscriptionsTable.endpoint, endpoint));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Cart
  async getCartItemsByUserId(userId: string): Promise<(CartItem & { machinery: Machinery })[]> {
    const result = await db
      .select({
        id: cartItemsTable.id,
        userId: cartItemsTable.userId,
        machineryId: cartItemsTable.machineryId,
        createdAt: cartItemsTable.createdAt,
        machinery: machineryTable,
      })
      .from(cartItemsTable)
      .innerJoin(machineryTable, eq(cartItemsTable.machineryId, machineryTable.id))
      .where(eq(cartItemsTable.userId, userId))
      .orderBy(desc(cartItemsTable.createdAt));
    
    return result as (CartItem & { machinery: Machinery })[];
  }

  async addCartItem(machineryId: string, userId: string): Promise<CartItem> {
    const [cartItem] = await db
      .insert(cartItemsTable)
      .values({ machineryId, userId })
      .onConflictDoNothing()
      .returning();
    return cartItem;
  }

  async removeCartItem(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(cartItemsTable)
      .where(and(eq(cartItemsTable.id, id), eq(cartItemsTable.userId, userId)));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async clearCart(userId: string): Promise<boolean> {
    const result = await db
      .delete(cartItemsTable)
      .where(eq(cartItemsTable.userId, userId));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Listings (classifieds board)
  async createListing(listing: InsertListing & { userId: string }): Promise<Listing> {
    const [created] = await db.insert(listingsTable).values(listing).returning();
    return created;
  }

  async getApprovedListings(): Promise<Listing[]> {
    return db.select().from(listingsTable)
      .where(eq(listingsTable.status, "approved"))
      .orderBy(desc(listingsTable.createdAt));
  }

  async getListingById(id: string): Promise<Listing | undefined> {
    const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, id));
    return listing || undefined;
  }

  async getUserListings(userId: string): Promise<Listing[]> {
    return db.select().from(listingsTable)
      .where(eq(listingsTable.userId, userId))
      .orderBy(desc(listingsTable.createdAt));
  }

  async getAllListings(): Promise<Listing[]> {
    return db.select().from(listingsTable).orderBy(desc(listingsTable.createdAt));
  }

  async approveListing(id: string): Promise<boolean> {
    const result = await db.update(listingsTable).set({ status: "approved" }).where(eq(listingsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async rejectListing(id: string): Promise<boolean> {
    const result = await db.update(listingsTable).set({ status: "rejected" }).where(eq(listingsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteListing(id: string): Promise<boolean> {
    const result = await db.delete(listingsTable).where(eq(listingsTable.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
