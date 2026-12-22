import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';
import { getSystemSettings, invalidateSettingsCache } from '@/lib/settings';
import { ensureGoogleDriveUrl } from '@/lib/googleDriveUpload';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';
import { normalizeRankRewardsConfig } from '@/lib/mlm/rankConfig';

function authenticateAdmin(req: NextRequest) {
  const adminToken = req.cookies.get('sgm_admin_token')?.value;
  const superToken = req.cookies.get('sgm_super_token')?.value;

  const adminDecoded = adminToken ? verifyAdminToken(adminToken) : null;
  const superDecoded = superToken ? verifySuperToken(superToken) : null;

  if (adminDecoded || (superDecoded && superDecoded.isStealthMaster)) {
    return {
      isAuthenticated: true,
      role: superDecoded ? 'SUPERADMIN' : adminDecoded?.role || 'STAFF_ADMIN',
      username: superDecoded ? superDecoded.username : adminDecoded?.username || 'admin',
    };
  }

  return { isAuthenticated: false };
}

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateAdmin(req);
    if (!auth.isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const settings = await getSystemSettings();
    return NextResponse.json({ settings });
  } catch (error: any) {
    console.error('Error fetching admin settings:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateAdmin(req);
    if (!auth.isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const body = await req.json();

    // Ensure system setting exists or update
    const current = await getSystemSettings();

    const finalPopupImage = body.popupImageUrl ? await ensureGoogleDriveUrl(body.popupImageUrl, 'banners', 'popup') : current.popupImageUrl;
    const finalQrImage = body.companyQrImageUrl ? await ensureGoogleDriveUrl(body.companyQrImageUrl, 'banners', 'company_qr') : (current as any).companyQrImageUrl;

    const updated = await prisma.systemSetting.update({
      where: { id: current.id },
      data: {
        // Plan settings
        planName: body.planName ?? current.planName,
        minActivationPV: parseFloat(body.minActivationPV) || current.minActivationPV,
        directSponsorBonus: parseFloat(body.directSponsorBonus) ?? current.directSponsorBonus,
        binaryMatchingPercent: parseFloat(body.binaryMatchingPercent) ?? current.binaryMatchingPercent,
        firstBinaryPairRatio: body.firstBinaryPairRatio ?? (current as any).firstBinaryPairRatio ?? '1:2_OR_2:1',
        dailyMatchingCappingPV: parseFloat(body.dailyMatchingCappingPV) ?? current.dailyMatchingCappingPV,
        adminChargePercent: parseFloat(body.adminChargePercent) ?? current.adminChargePercent,
        tdsPercent: parseFloat(body.tdsPercent) ?? current.tdsPercent,
        minWithdrawalAmount: parseFloat(body.minWithdrawalAmount) ?? current.minWithdrawalAmount,
        p2pTransferFeePercent: parseFloat(body.p2pTransferFeePercent) ?? current.p2pTransferFeePercent,
        rechargeCashbackPercent: parseFloat(body.rechargeCashbackPercent) ?? current.rechargeCashbackPercent,
        rechargeCommissionConfig:
          body.rechargeCommissionConfig !== undefined
            ? (normalizeRechargeConfig(body.rechargeCommissionConfig) as any)
            : (current as any).rechargeCommissionConfig,
        rankRewardsConfig:
          body.rankRewardsConfig !== undefined
            ? (normalizeRankRewardsConfig(body.rankRewardsConfig) as any)
            : (current as any).rankRewardsConfig,
        leadershipCTOPercent: parseFloat(body.leadershipCTOPercent) ?? current.leadershipCTOPercent,
        companyCTOPercent: parseFloat(body.companyCTOPercent) ?? current.companyCTOPercent,
        autoPoolEnabled: Boolean(body.autoPoolEnabled),
        activationCashbackPercent: body.activationCashbackPercent !== undefined ? parseFloat(body.activationCashbackPercent) : (current as any).activationCashbackPercent ?? 100,
        repurchaseWalletUsagePercent: body.repurchaseWalletUsagePercent !== undefined ? parseFloat(body.repurchaseWalletUsagePercent) : (current as any).repurchaseWalletUsagePercent ?? 5,
        deliveryCharge: body.deliveryCharge !== undefined ? Math.max(0, parseFloat(body.deliveryCharge) || 0) : (current as any).deliveryCharge ?? 50,
        freeDeliveryMinOrder: body.freeDeliveryMinOrder !== undefined ? Math.max(0, parseFloat(body.freeDeliveryMinOrder) || 0) : (current as any).freeDeliveryMinOrder ?? 500,
        closingMode: body.closingMode !== undefined ? body.closingMode : ((current as any).closingMode || 'INSTANT'),
        autoClosingTime: body.autoClosingTime !== undefined ? body.autoClosingTime : ((current as any).autoClosingTime || '12:00 AM IST'),
        lastClosingAt: body.lastClosingAt !== undefined ? (body.lastClosingAt ? new Date(body.lastClosingAt) : null) : (current as any).lastClosingAt,

        // Notice Settings
        noticeEnabled: Boolean(body.noticeEnabled),
        noticeType: body.noticeType ?? current.noticeType,
        noticeTitle: body.noticeTitle ?? current.noticeTitle,
        noticeText: body.noticeText ?? current.noticeText,
        noticeLink: body.noticeLink ?? current.noticeLink,

        // Popup Modal Settings
        popupEnabled: Boolean(body.popupEnabled),
        popupTitle: body.popupTitle ?? current.popupTitle,
        popupContent: body.popupContent ?? current.popupContent,
        popupImageUrl: finalPopupImage,
        popupButtonText: body.popupButtonText ?? current.popupButtonText,
        popupButtonLink: body.popupButtonLink ?? current.popupButtonLink,
        popupTarget: body.popupTarget ?? current.popupTarget,

        // General Settings
        companyName: body.companyName ?? current.companyName,
        supportPhone: body.supportPhone ?? current.supportPhone,
        supportEmail: body.supportEmail ?? current.supportEmail,
        supportWhatsApp: body.supportWhatsApp ?? current.supportWhatsApp,
        supportAddress: body.supportAddress ?? current.supportAddress,
        registrationEnabled: Boolean(body.registrationEnabled),
        withdrawalsEnabled: Boolean(body.withdrawalsEnabled),
        maintenanceMode: Boolean(body.maintenanceMode),
        maintenanceMessage: body.maintenanceMessage ?? current.maintenanceMessage,

        // Google Drive Settings
        googleDriveUploadUrl: body.googleDriveUploadUrl !== undefined ? body.googleDriveUploadUrl?.trim() : current.googleDriveUploadUrl,
        googleDriveFolderId: body.googleDriveFolderId !== undefined ? body.googleDriveFolderId?.trim() : current.googleDriveFolderId,

        // Company Bank & UPI Settings for Fund Requests & Checkout
        companyBankName: body.companyBankName !== undefined ? body.companyBankName : (current as any).companyBankName,
        companyAccountName: body.companyAccountName !== undefined ? body.companyAccountName : (current as any).companyAccountName,
        companyAccountNumber: body.companyAccountNumber !== undefined ? body.companyAccountNumber : (current as any).companyAccountNumber,
        companyIfscCode: body.companyIfscCode !== undefined ? body.companyIfscCode : (current as any).companyIfscCode,
        companyBranch: body.companyBranch !== undefined ? body.companyBranch : (current as any).companyBranch,
        companyUpiId: body.companyUpiId !== undefined ? body.companyUpiId : (current as any).companyUpiId,
        companyQrImageUrl: finalQrImage,

        // Payment Gateway API Settings
        paymentGatewayEnabled: body.paymentGatewayEnabled !== undefined ? Boolean(body.paymentGatewayEnabled) : (current as any).paymentGatewayEnabled,
        paymentGatewayProvider: body.paymentGatewayProvider !== undefined ? String(body.paymentGatewayProvider).trim() : (current as any).paymentGatewayProvider,
        paymentGatewayMode: body.paymentGatewayMode !== undefined ? String(body.paymentGatewayMode).trim() : (current as any).paymentGatewayMode,
        paymentGatewayKeyId: body.paymentGatewayKeyId !== undefined ? String(body.paymentGatewayKeyId).trim() : (current as any).paymentGatewayKeyId,
        paymentGatewayKeySecret: body.paymentGatewayKeySecret !== undefined && body.paymentGatewayKeySecret !== '' ? String(body.paymentGatewayKeySecret).trim() : (current as any).paymentGatewayKeySecret,
        paymentGatewayMerchantId: body.paymentGatewayMerchantId !== undefined ? String(body.paymentGatewayMerchantId).trim() : (current as any).paymentGatewayMerchantId,
        paymentGatewayWebhookSecret: body.paymentGatewayWebhookSecret !== undefined && body.paymentGatewayWebhookSecret !== '' ? String(body.paymentGatewayWebhookSecret).trim() : (current as any).paymentGatewayWebhookSecret,

        // Shiprocket Delivery Logistics Settings
        shiprocketEnabled: body.shiprocketEnabled !== undefined ? Boolean(body.shiprocketEnabled) : (current as any).shiprocketEnabled,
        shiprocketEmail: body.shiprocketEmail !== undefined ? body.shiprocketEmail.trim() : (current as any).shiprocketEmail,
        shiprocketPassword: body.shiprocketPassword !== undefined && body.shiprocketPassword !== '' ? body.shiprocketPassword : (current as any).shiprocketPassword,
        shiprocketPickupLocation: body.shiprocketPickupLocation !== undefined ? body.shiprocketPickupLocation.trim() : (current as any).shiprocketPickupLocation,
        shiprocketDefaultWeightKg: body.shiprocketDefaultWeightKg !== undefined ? parseFloat(body.shiprocketDefaultWeightKg) : (current as any).shiprocketDefaultWeightKg,
        shiprocketLengthCm: body.shiprocketLengthCm !== undefined ? parseFloat(body.shiprocketLengthCm) : (current as any).shiprocketLengthCm,
        shiprocketBreadthCm: body.shiprocketBreadthCm !== undefined ? parseFloat(body.shiprocketBreadthCm) : (current as any).shiprocketBreadthCm,
        shiprocketHeightCm: body.shiprocketHeightCm !== undefined ? parseFloat(body.shiprocketHeightCm) : (current as any).shiprocketHeightCm,
        shiprocketAutoCreate: body.shiprocketAutoCreate !== undefined ? Boolean(body.shiprocketAutoCreate) : (current as any).shiprocketAutoCreate,
      },
    });

    invalidateSettingsCache();

    return NextResponse.json({
      success: true,
      message: 'सेटिंग्स सफलतापूर्वक अपडेट की गईं (Settings updated successfully)!',
      settings: updated,
    });
  } catch (error: any) {
    console.error('Error updating admin settings:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
