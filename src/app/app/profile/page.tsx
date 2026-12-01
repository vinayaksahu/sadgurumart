import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import AppProfileClient from './AppProfileClient';

export const dynamic = 'force-dynamic';

export default async function AppProfilePage() {
  const auth = await getEffectiveMemberAuth();
  if (!auth) {
    redirect('/app/login');
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: {
      name: true,
      userCode: true,
      email: true,
      mobile: true,
      addressLine: true,
      city: true,
      state: true,
      pincode: true,
    },
  });

  if (!user) {
    redirect('/app/login');
  }

  return (
    <AppProfileClient
      user={{
        name: user.name,
        userCode: user.userCode,
        email: user.email || '',
        mobile: user.mobile,
        addressLine: user.addressLine || '',
        city: user.city || '',
        state: user.state || '',
        pincode: user.pincode || '',
      }}
    />
  );
}
