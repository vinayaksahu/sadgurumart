const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const password = 'Password@123';
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const userCode = 'DEMO_CUSTOMER';
  const email = 'demo_customer@sadgurumart.com';
  const mobile = '9876543210';
  const name = 'Demo Customer';

  // Check if user already exists
  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { userCode: userCode },
        { email: email }
      ]
    },
    include: { wallet: true }
  });

  if (user) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        userCode,
        name,
        email,
        mobile,
        passwordHash,
        isActive: true,
        addressLine: '123 Market Street, Civil Lines',
        city: 'Kawardha',
        state: 'Chhattisgarh',
        pincode: '491995'
      },
      include: { wallet: true }
    });
    console.log('Updated existing demo user:', user.userCode);

    if (!user.wallet) {
      await prisma.wallet.create({
        data: {
          userId: user.id,
          mainBalance: 0,
          p2pBalance: 0,
          shoppingBalance: 150,
          totalEarned: 0,
          totalWithdrawn: 0
        }
      });
      console.log('Created wallet for demo user');
    }
  } else {
    user = await prisma.user.create({
      data: {
        userCode,
        name,
        email,
        mobile,
        passwordHash,
        isActive: true,
        addressLine: '123 Market Street, Civil Lines',
        city: 'Kawardha',
        state: 'Chhattisgarh',
        pincode: '491995'
      }
    });

    await prisma.wallet.create({
      data: {
        userId: user.id,
        mainBalance: 0,
        p2pBalance: 0,
        shoppingBalance: 150,
        totalEarned: 0,
        totalWithdrawn: 0
      }
    });
    console.log('Created new demo user and wallet:', user.userCode);
  }

  // Verify login test
  const verify = await bcrypt.compare(password, user.passwordHash);
  console.log('Login verification check with Password@123:', verify);
  console.log('\n--- DEMO USER CREDENTIALS ---');
  console.log('User ID / UserCode:', user.userCode);
  console.log('Or Mobile:', user.mobile);
  console.log('Or Email:', user.email);
  console.log('Password:', password);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
