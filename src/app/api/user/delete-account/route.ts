import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuthApi } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuthApi(req);

    // Case 1: Authenticated in-app request
    if (auth && auth.userId) {
      // Deactivate user and anonymize personal details to comply with Google Play data deletion
      await prisma.user.update({
        where: { id: auth.userId },
        data: {
          isActive: false,
          email: null,
          addressLine: null,
          city: null,
          state: null,
          pincode: null,
        },
      });

      const response = NextResponse.json({
        success: true,
        message: 'Your account and personal data have been scheduled for deletion.',
      });

      // Clear session cookies
      response.cookies.delete('token');
      response.cookies.delete('sgm_user_active');
      return response;
    }

    // Case 2: Public Web request (from https://sgmmart.in/delete-account)
    const body = await req.json().catch(() => ({}));
    const { userCode, mobile, reason } = body;

    if (!userCode || !mobile) {
      return NextResponse.json(
        { error: 'User ID / User Code and registered Mobile Number are required.' },
        { status: 400 }
      );
    }

    const cleanUserCode = String(userCode).trim().toUpperCase();
    const cleanMobile = String(mobile).trim();

    const targetUser = await prisma.user.findFirst({
      where: {
        userCode: cleanUserCode,
        mobile: cleanMobile,
      },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'No matching account found with the provided User ID and mobile number.' },
        { status: 404 }
      );
    }

    // Mark account deactivated and anonymize personal profile
    await prisma.user.update({
      where: { id: targetUser.id },
      data: {
        isActive: false,
        email: null,
        addressLine: null,
        city: null,
        state: null,
        pincode: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Account ${cleanUserCode} has been verified and data deletion initiated successfully.`,
    });
  } catch (error: any) {
    console.error('Account deletion error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error while processing deletion request.' },
      { status: 500 }
    );
  }
}
