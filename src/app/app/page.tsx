import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { getSystemSettings } from '@/lib/settings';
import AdminPopupModal from '@/components/AdminPopupModal';
import SgmAppHome from './SgmAppHome';

export const dynamic = 'force-dynamic';

export default async function MobileAppHomePage() {
  const auth = await getEffectiveMemberAuth();
  if (!auth) {
    redirect('/app/login');
  }

  const [user, products, categories, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        userCode: true,
        mobile: true,
        isActive: true,
        wallet: {
          select: {
            shoppingBalance: true,
            shopWalletBalance: true,
            mainBalance: true,
          },
        },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    }),
    getSystemSettings(),
  ]);

  if (!user) {
    redirect('/app/login');
  }

  const wallet = user.wallet || { shoppingBalance: 0, shopWalletBalance: 0, mainBalance: 0 };

  return (
    <>
      {settings?.popupEnabled && (
        <AdminPopupModal
          enabled={settings.popupEnabled}
          title={settings.popupTitle}
          content={settings.popupContent}
          imageUrl={settings.popupImageUrl}
          buttonText={settings.popupButtonText}
          buttonLink={settings.popupButtonLink}
          updatedAt={settings.updatedAt}
        />
      )}

      <SgmAppHome
        user={{
          name: user.name,
          userCode: user.userCode,
          mobile: user.mobile,
          isActive: user.isActive,
        }}
        wallet={{
          shoppingBalance: wallet.shoppingBalance || 0,
          shopWalletBalance: wallet.shopWalletBalance || 0,
          mainBalance: wallet.mainBalance || 0,
        }}
        products={products as any}
        categories={categories}
      />
    </>
  );
}
