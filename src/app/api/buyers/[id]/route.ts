import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { updateBuyerSchema } from "@/lib/validations"
import { supabase } from "@/lib/supabase"
import { Prisma } from "@prisma/client"

// ------------------ GET Buyer ------------------
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    const buyer = await prisma.buyer.findUnique({
      where: { id },
      include: {
        owner: { select: { email: true } },
        history: {
          include: {
            changedByUser: { select: { email: true } },
          },
          orderBy: { changedAt: "desc" },
          take: 10,
        },
      },
    })

    if (!buyer) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 })
    }

    return NextResponse.json(buyer)
  } catch (error) {
    console.error("Error fetching buyer:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// ------------------ UPDATE Buyer ------------------
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    // Auth check
    const authHeader = request.headers.get("authorization")
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = updateBuyerSchema.parse(body)

    // Find existing buyer
    const existingBuyer = await prisma.buyer.findUnique({
      where: { id },
      include: { owner: true },
    })

    if (!existingBuyer) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 })
    }

    if (existingBuyer.owner.email !== user.email) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Concurrency check
    if (
      validatedData.updatedAt &&
      new Date(validatedData.updatedAt).getTime() !==
        new Date(existingBuyer.updatedAt).getTime()
    ) {
      return NextResponse.json(
        { error: "Record has been modified by another user" },
        { status: 409 }
      )
    }

    // Diff for history
    const diff: Record<string, { from: Prisma.InputJsonValue; to: Prisma.InputJsonValue }> = {}
    Object.keys(validatedData).forEach((key) => {
      if (key !== "id" && key !== "updatedAt") {
        const oldValue = existingBuyer[key as keyof typeof existingBuyer] as Prisma.InputJsonValue
        const newValue = validatedData[key as keyof typeof validatedData] as Prisma.InputJsonValue
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          diff[key] = { from: oldValue, to: newValue }
        }
      }
    })

    // Update buyer
    const { id: _, updatedAt, ...updateData } = validatedData
    const updatedBuyer = await prisma.buyer.update({
      where: { id },
      data: updateData,
      include: {
        owner: { select: { email: true } },
      },
    })

    // Add history if needed
    if (Object.keys(diff).length > 0) {
      await prisma.buyerHistory.create({
        data: {
          buyerId: id,
          changedBy: existingBuyer.ownerId,
          diff,
        },
      })
    }

    return NextResponse.json(updatedBuyer)
  } catch (error) {
    console.error("Error updating buyer:", error)
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: error },
        { status: 400 }
      )
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// ------------------ DELETE Buyer ------------------
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    // Auth check
    const authHeader = request.headers.get("authorization")
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.replace("Bearer ", "")
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const existingBuyer = await prisma.buyer.findUnique({
      where: { id },
      include: { owner: true },
    })

    if (!existingBuyer) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 })
    }

    if (existingBuyer.owner.email !== user.email) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await prisma.buyer.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting buyer:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
