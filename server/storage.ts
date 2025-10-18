import {
  type User,
  type InsertUser,
  type Machinery,
  type InsertMachinery,
  type News,
  type InsertNews,
  type Inquiry,
  type InsertInquiry,
  machinery as machineryTable,
  news as newsTable,
  users as usersTable,
  inquiries as inquiriesTable,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Machinery
  getAllMachinery(): Promise<Machinery[]>;
  getMachineryById(id: string): Promise<Machinery | undefined>;
  getMachineryByCategory(category: string): Promise<Machinery[]>;
  createMachinery(machinery: InsertMachinery): Promise<Machinery>;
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(usersTable).values(insertUser).returning();
    return user;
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

  async createMachinery(insertMachinery: InsertMachinery): Promise<Machinery> {
    const [machinery] = await db.insert(machineryTable).values(insertMachinery).returning();
    return machinery;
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
}

export const storage = new DatabaseStorage();
