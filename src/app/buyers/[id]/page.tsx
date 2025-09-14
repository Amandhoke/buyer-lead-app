import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import BuyerDetailView from '@/components/BuyerDetailView'

interface BuyerDetailPageProps {
  params: {
    id: string
  }
}

async function getBuyer(id: string) {
  const buyer = await prisma.buyer.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          email: true,
        },
      },
      history: {
        include: {
          changedByUser: {
            select: {
              email: true,
            },
          },
        },
        orderBy: {
          changedAt: 'desc',
        },
        take: 5,
      },
    },
  })

  if (!buyer) {
    notFound()
  }

  return buyer
}

export default async function BuyerDetailPage({ params }: BuyerDetailPageProps) {
  const buyer = await getBuyer(params.id)

  return <BuyerDetailView buyer={buyer} />
}