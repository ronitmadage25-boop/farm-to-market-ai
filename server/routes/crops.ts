import { Router, Request, Response } from "express";
import { db } from "../db";
import { crops, users, insertCropSchema } from "../../shared/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isFarmer } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// ─── POST /api/crops ──────────────────────────────────────────────────────────
// Upload a new crop (Farmer only)

router.post("/", requireAuth, isFarmer, async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = insertCropSchema.parse(req.body);

    // Insert new crop with 'pending' status by default
    const [newCrop] = await db
      .insert(crops)
      .values({
        ...validatedData,
        farmerId: (req.user as Record<string, any>).id,
        status: "pending", // Waiting for admin approval
      })
      .returning();

    return res.status(201).json({
      message: "Crop uploaded successfully and is pending approval",
      crop: newCrop,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Validation Error",
        errors: (error as z.ZodError).errors,
      });
    }
    console.error("Crop upload error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// ─── GET /api/crops/me ────────────────────────────────────────────────────────
// Get crops uploaded by the logged-in farmer (Farmer only)

router.get("/me", requireAuth, isFarmer, async (req: Request, res: Response) => {
  try {
    const myCrops = await db
      .select()
      .from(crops)
      .where(eq(crops.farmerId, (req.user as Record<string, any>).id));

    return res.json({ crops: myCrops });
  } catch (error: any) {
    console.error("Get farmer crops error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// ─── GET /api/crops ─────────────────────────────────────────────────────────────
// Get all approved crops for the marketplace (accessible by any authenticated user)

router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const approvedCrops = await db
      .select({
        id: crops.id,
        farmerId: crops.farmerId,
        name: crops.name,
        description: crops.description,
        quantity: crops.quantity,
        price: crops.price,
        location: crops.location,
        image: crops.image,
        status: crops.status,
        createdAt: crops.createdAt,
        farmerName: users.name,
        farmerLocation: users.location,
      })
      .from(crops)
      .innerJoin(users, eq(crops.farmerId, users.id))
      .where(eq(crops.status, "approved"));

    return res.json({ crops: approvedCrops });
  } catch (error: any) {
    console.error("Get approved crops error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// ─── GET /api/crops/:id ───────────────────────────────────────────────────────
// Get single crop detail with farmer info

router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const cropId = parseInt(req.params.id as string);
    if (isNaN(cropId)) {
      return res.status(400).json({ message: "Invalid crop ID" });
    }

    const [cropDetail] = await db
      .select({
        id: crops.id,
        farmerId: crops.farmerId,
        name: crops.name,
        description: crops.description,
        quantity: crops.quantity,
        price: crops.price,
        location: crops.location,
        image: crops.image,
        status: crops.status,
        createdAt: crops.createdAt,
        farmerName: users.name,
        farmerLocation: users.location,
        farmerPhone: users.phone,
      })
      .from(crops)
      .innerJoin(users, eq(crops.farmerId, users.id))
      .where(eq(crops.id, cropId))
      .limit(1);

    if (!cropDetail) {
      return res.status(404).json({ message: "Crop not found" });
    }

    return res.json({ crop: cropDetail });
  } catch (error: any) {
    console.error("Get crop detail error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
