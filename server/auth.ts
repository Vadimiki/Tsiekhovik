import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express } from "express";
import session from "express-session";
import { storage } from "./storage";
import type { User } from "@shared/schema";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function setupAuth(app: Express) {
  // Session configuration
  console.log(`[SESSION] Configuring session with NODE_ENV=${process.env.NODE_ENV}, secure=${process.env.NODE_ENV === "production"}`);
  app.use(
    session({
      name: "cehovik.sid",
      secret: process.env.SESSION_SECRET || "cehovik-machinery-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        path: "/",
        maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  // Passport Local Strategy
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: "Неверное имя пользователя или пароль" });
        }

        const isValid = await verifyPassword(password, user.password);
        if (!isValid) {
          return done(null, false, { message: "Неверное имя пользователя или пароль" });
        }

        // Check if user is blocked
        if (user.blocked) {
          return done(null, false, { message: "Пользователь заблокирован" });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    })
  );

  // Serialize user to session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || null);
    } catch (error) {
      done(error);
    }
  });
}

// Middleware to check if user is authenticated
export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Необходима авторизация" });
}

// Middleware to check if user has specific role
export function hasRole(...roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      console.log("hasRole: User not authenticated");
      return res.status(401).json({ error: "Необходима авторизация" });
    }

    const user = req.user as User;
    console.log(`hasRole check: User ${user.username} has role '${user.role}', required roles: [${roles.join(', ')}]`);
    
    if (!roles.includes(user.role)) {
      console.log(`hasRole: Access denied for user ${user.username} with role '${user.role}'`);
      return res.status(403).json({ error: "Недостаточно прав доступа" });
    }

    console.log(`hasRole: Access granted for user ${user.username}`);
    next();
  };
}
