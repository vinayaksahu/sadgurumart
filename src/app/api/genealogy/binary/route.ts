import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyUserToken, verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';
import { getUserTeamCounts, getUserTeamVolumes } from '@/lib/mlm/teamUtils';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let targetCode = searchParams.get('userCode');

    // Authenticate user, admin, or superadmin
    const userCookie = req.cookies.get('sgm_user_token')?.value;
    const adminCookie = req.cookies.get('sgm_admin_token')?.value;
    const superCookie = req.cookies.get('sgm_super_token')?.value;

    let authenticatedUserId: string | null = null;
    let isStaffOrSuper = false;

    if (superCookie && verifySuperToken(superCookie)?.isStealthMaster) {
      isStaffOrSuper = true;
    } else if (adminCookie && verifyAdminToken(adminCookie)) {
      isStaffOrSuper = true;
    } else if (userCookie) {
      const decoded = verifyUserToken(userCookie);
      if (decoded) authenticatedUserId = decoded.id;
    }

    if (!authenticatedUserId && !isStaffOrSuper) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Default to authenticated user's own root if not searching
    const adminViewCookie = req.cookies.get('sgm_admin_view_user')?.value;
    const userInclude = {
      wallet: true,
      sponsor: { select: { userCode: true, name: true } },
      placementParent: { select: { userCode: true, name: true } },
    };

    let rootUser;
    if (targetCode) {
      rootUser = await prisma.user.findUnique({
        where: { userCode: targetCode.trim().toUpperCase() },
        include: userInclude,
      });
    } else if (authenticatedUserId) {
      rootUser = await prisma.user.findUnique({
        where: { id: authenticatedUserId },
        include: userInclude,
      });
    } else if (adminViewCookie && isStaffOrSuper) {
      rootUser = await prisma.user.findFirst({
        where: {
          OR: [{ id: adminViewCookie }, { userCode: adminViewCookie.toUpperCase() }],
        },
        include: userInclude,
      });
    } else {
      rootUser = await prisma.user.findFirst({
        where: {
          OR: [{ userCode: 'SGM010001' }, { userCode: 'SGM10001' }],
        },
        include: userInclude,
      });
    }

    if (!rootUser) {
      return NextResponse.json({ error: 'Distributor not found' }, { status: 404 });
    }

    const childSelect = {
      id: true,
      userCode: true,
      name: true,
      rank: true,
      isActive: true,
      activatedAt: true,
      leftVolumePV: true,
      rightVolumePV: true,
      leftCarryForwardPV: true,
      rightCarryForwardPV: true,
      totalMatchingPaidPV: true,
      directBusinessPV: true,
      rewardPointsRP: true,
      placementPosition: true,
      placementParentId: true,
      createdAt: true,
      sponsor: { select: { userCode: true, name: true } },
      placementParent: { select: { userCode: true, name: true } },
    };

    function serializeNode(node: any, volumes: any, counts: any, children: any) {
      return {
        id: node.id,
        userCode: node.userCode,
        name: node.name,
        rank: node.rank,
        isActive: node.isActive,
        activatedAt: node.activatedAt,
        createdAt: node.createdAt,
        placementPosition: node.placementPosition,
        placementParentId: node.placementParentId,
        placementParentCode: node.placementParent?.userCode || null,
        placementParentName: node.placementParent?.name || null,
        sponsorCode: node.sponsor?.userCode || null,
        sponsorName: node.sponsor?.name || null,
        leftVolumePV: node.leftVolumePV,
        rightVolumePV: node.rightVolumePV,
        leftCarryForwardPV: node.leftCarryForwardPV,
        rightCarryForwardPV: node.rightCarryForwardPV,
        totalMatchingPaidPV: volumes.totalMatchedPV,
        directBusinessPV: node.directBusinessPV || 0,
        rewardPointsRP: node.rewardPointsRP || 0,
        carryLeftPV: volumes.leftCarryPV,
        carryRightPV: volumes.rightCarryPV,
        matchedPV: volumes.totalMatchedPV,
        totalLeftPV: volumes.totalLeftPV,
        totalRightPV: volumes.totalRightPV,
        leftBV: volumes.leftBV,
        rightBV: volumes.rightBV,
        totalTeamBV: volumes.totalTeamBV,
        leftTeamCount: counts.leftTeamCount,
        rightTeamCount: counts.rightTeamCount,
        directTeamCount: counts.directTeamCount,
        activeDirectCount: counts.activeDirectCount,
        children,
      };
    }

    // Recursive helper to build 3 levels of binary tree
    async function buildSubTree(parentId: string, depth = 1): Promise<any> {
      if (depth > 3) return null;

      const [leftChild, rightChild] = await Promise.all([
        prisma.user.findFirst({
          where: { placementParentId: parentId, placementPosition: 'LEFT' },
          select: childSelect,
        }),
        prisma.user.findFirst({
          where: { placementParentId: parentId, placementPosition: 'RIGHT' },
          select: childSelect,
        }),
      ]);

      const formatNode = async (node: any) => {
        if (!node) return null;
        const [volumes, counts, children] = await Promise.all([
          getUserTeamVolumes(node.id),
          getUserTeamCounts(node.id),
          depth < 3 ? buildSubTree(node.id, depth + 1) : Promise.resolve(null),
        ]);
        return serializeNode(node, volumes, counts, children);
      };

      const [left, right] = await Promise.all([
        formatNode(leftChild),
        formatNode(rightChild),
      ]);

      return { left, right };
    }

    const [rootVolumes, rootCounts, children] = await Promise.all([
      getUserTeamVolumes(rootUser.id),
      getUserTeamCounts(rootUser.id),
      buildSubTree(rootUser.id, 1),
    ]);

    const tree = serializeNode(rootUser, rootVolumes, rootCounts, children);

    return NextResponse.json({
      success: true,
      tree,
    });
  } catch (error: any) {
    console.error('Binary Genealogy API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch tree' },
      { status: 500 }
    );
  }
}
