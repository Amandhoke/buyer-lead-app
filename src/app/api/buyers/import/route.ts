import { NextRequest, NextResponse } from 'next/server'
import { parse } from 'papaparse'
import { prisma } from '@/lib/prisma'
import { csvBuyerSchema, mapCsvEnums } from '@/lib/validations'
import { supabase } from '@/lib/supabase'
import type { City, PropertyType, BHK, Purpose, Timeline, Source, Status } from '@prisma/client'

interface CsvError {
  row: number
  field?: string
  message: string
  data: Record<string, string>
}

export async function POST(request: NextRequest) {
  try {
    // Get user from auth header
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Ensure user exists in our database
    let dbUser = await prisma.user.findUnique({
      where: { email: user.email! },
    })

    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          email: user.email!,
        },
      })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json({ error: 'File must be a CSV' }, { status: 400 })
    }

    const text = await file.text()
    const results = parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
    })

    if (results.errors.length > 0) {
      return NextResponse.json({ 
        error: 'CSV parsing errors', 
        details: results.errors 
      }, { status: 400 })
    }

    const data = results.data as Record<string, string>[]

    if (data.length === 0) {
      return NextResponse.json({ error: 'CSV file is empty' }, { status: 400 })
    }

    if (data.length > 200) {
      return NextResponse.json({ 
        error: 'Too many rows. Maximum 200 rows allowed.' 
      }, { status: 400 })
    }

    // Validate and transform data
    const validRows: Array<{
      fullName: string
      email?: string
      phone: string
      city: City
      propertyType: PropertyType
      bhk?: BHK
      purpose: Purpose
      budgetMin?: number
      budgetMax?: number
      timeline: Timeline
      source: Source
      status: Status
      notes?: string
      tags: string[]
      ownerId: string
    }> = []
    const errors: CsvError[] = []

    data.forEach((row, index) => {
      try {
        // First validate the raw CSV data
        const csvValidation = csvBuyerSchema.safeParse(row)
        
        if (!csvValidation.success) {
          csvValidation.error.issues.forEach(issue => {
            errors.push({
              row: index + 1,
              field: issue.path[0]?.toString(),
              message: issue.message,
              data: row,
            })
          })
          return
        }

        // Transform enum values
        const transformedRow = {
          fullName: row.fullName,
          email: row.email || undefined,
          phone: row.phone,
          city: mapCsvEnums.city[row.city as keyof typeof mapCsvEnums.city] as City,
          propertyType: mapCsvEnums.propertyType[row.propertyType as keyof typeof mapCsvEnums.propertyType] as PropertyType,
          bhk: row.bhk ? mapCsvEnums.bhk[row.bhk as keyof typeof mapCsvEnums.bhk] as BHK : undefined,
          purpose: mapCsvEnums.purpose[row.purpose as keyof typeof mapCsvEnums.purpose] as Purpose,
          budgetMin: row.budgetMin ? parseInt(row.budgetMin, 10) : undefined,
          budgetMax: row.budgetMax ? parseInt(row.budgetMax, 10) : undefined,
          timeline: mapCsvEnums.timeline[row.timeline as keyof typeof mapCsvEnums.timeline] as Timeline,
          source: mapCsvEnums.source[row.source as keyof typeof mapCsvEnums.source] as Source,
          status: (mapCsvEnums.status[row.status as keyof typeof mapCsvEnums.status] || 'NEW') as Status,
          notes: row.notes || undefined,
          tags: row.tags ? row.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
          ownerId: dbUser.id,
        }

        // Additional validation for transformed data
        if (['APARTMENT', 'VILLA'].includes(transformedRow.propertyType) && !transformedRow.bhk) {
          errors.push({
            row: index + 1,
            field: 'bhk',
            message: 'BHK is required for Apartment and Villa property types',
            data: row,
          })
          return
        }

        if (transformedRow.budgetMin && transformedRow.budgetMax && 
            transformedRow.budgetMax < transformedRow.budgetMin) {
          errors.push({
            row: index + 1,
            field: 'budgetMax',
            message: 'Budget maximum must be greater than or equal to budget minimum',
            data: row,
          })
          return
        }

        validRows.push(transformedRow)
      } catch (error) {
        errors.push({
          row: index + 1,
          message: error instanceof Error ? error.message : 'Unknown error',
          data: row,
        })
      }
    })

    // If there are errors, return them without importing anything
    if (errors.length > 0) {
      return NextResponse.json({
        success: false,
        imported: 0,
        total: data.length,
        errors,
        validRows: validRows.length,
      }, { status: 400 })
    }

    // Import valid rows in a transaction
    let importedCount = 0
    
    try {
      for (const rowData of validRows) {
        const buyer = await prisma.buyer.create({
          data: rowData,
        })

        // Create history entry
        await prisma.buyerHistory.create({
          data: {
            buyerId: buyer.id,
            changedBy: dbUser.id,
            diff: {
              action: 'imported',
              data: rowData,
            },
          },
        })

        importedCount++
      }

      return NextResponse.json({
        success: true,
        imported: importedCount,
        total: data.length,
        errors: [],
        validRows: validRows.length,
      })
    } catch (error) {
      console.error('Error importing data:', error)
      return NextResponse.json({ 
        error: 'Failed to import data', 
        details: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 })
    }
  } catch (error) {
    console.error('Error processing CSV:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}